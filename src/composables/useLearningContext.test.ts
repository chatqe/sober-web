import { describe, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'
import type { LearningContextVO, LearningEssayDetailVO } from '@/api/modules/learning'
import {
  useLearningResource, useLearningContext, useLearningDraft, useLearningEditor,
  useLearningAccountForm, formatBeijingTime, formatStudyTime, LEARNING_SYNC_COOLDOWN_MS,
} from './useLearningContext'

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no })
  return { promise, resolve, reject }
}

const context: LearningContextVO = {
  account: { id: '9007199254740993', name: '晨读', active: true, credentialConfigured: true, lastSyncStatus: 'SUCCESS' },
  snapshot: { id: '9007199254740995', accountId: '9007199254740993', accountName: '晨读', studyDate: '2026-11-13', words: [], wordCount: 0 },
}
const draft: LearningEssayDetailVO = {
  id: '9007199254740997', accountId: '9007199254740993', accountName: '晨读',
  snapshotId: '9007199254740995', studyDate: '2026-11-13', status: 'DRAFT', prompt: 'Use these words.', words: [],
}

describe('learning latest-request state', () => {
  it('exposes pending state and clears stale content on failure, then retries', async () => {
    const state = useLearningResource<string>()
    await state.run(async () => 'old')
    const pending = deferred<string>()
    const request = state.run(() => pending.promise)
    expect(state.loading.value).toBe(true)
    expect(state.data.value).toBeNull()
    pending.reject(new Error('offline'))
    await request
    expect(state.loading.value).toBe(false)
    expect(state.data.value).toBeNull()
    expect(state.error.value).not.toBe('')
    await state.run(async () => 'retried')
    expect(state.data.value).toBe('retried')
    expect(state.error.value).toBe('')
  })

  it('ignores old success and does not stop the newer loading state', async () => {
    const state = useLearningResource<string>()
    const old = deferred<string>(), latest = deferred<string>()
    const a = state.run(() => old.promise), b = state.run(() => latest.promise)
    old.resolve('wrong account')
    await a
    expect(state.data.value).toBeNull()
    expect(state.loading.value).toBe(true)
    latest.resolve('current account')
    await b
    expect(state.data.value).toBe('current account')
  })

  it('ignores late failures after a newer success', async () => {
    const state = useLearningResource<string>()
    const old = deferred<string>()
    const a = state.run(() => old.promise)
    await state.run(async () => 'new')
    old.reject(new Error('old failure'))
    await a
    expect(state.data.value).toBe('new')
    expect(state.error.value).toBe('')
  })

  it('clearing state invalidates a detail request', async () => {
    const state = useLearningResource<string>()
    const pending = deferred<string>()
    const request = state.run(() => pending.promise)
    state.clear()
    pending.resolve('closed dialog')
    await request
    expect(state.data.value).toBeNull()
    expect(state.loading.value).toBe(false)
  })

  it('disposal ignores in-flight responses', async () => {
    const scope = effectScope()
    const state = scope.run(() => useLearningResource<string>())!
    const pending = deferred<string>()
    const request = state.run(() => pending.promise)
    scope.stop()
    pending.resolve('unmounted')
    await request
    expect(state.data.value).toBeNull()
  })
})

describe('learning context and manual sync', () => {
  it('handles null account/snapshot without manufacturing data', async () => {
    const state = useLearningContext(async () => ({ account: null, snapshot: null }))
    await state.load()
    expect(state.account.value).toBeNull()
    expect(state.snapshot.value).toBeNull()
    expect(state.error.value).toBe('')
  })

  it('retains last valid snapshot on sync failure, but clears it on context refresh failure', async () => {
    let offline = false
    const state = useLearningContext(async () => {
      if (offline) throw new Error('offline')
      return context
    }, async () => { throw new Error('sync failed') })
    await state.load()
    await state.sync()
    expect(state.snapshot.value?.id).toBe('9007199254740995')
    expect(state.syncFailed.value).toBe(true)
    offline = true
    await state.load()
    expect(state.snapshot.value).toBeNull()
    expect(state.account.value).toBeNull()
  })

  it('does not let a late sync overwrite a newer account context', async () => {
    const pending = deferred<NonNullable<LearningContextVO['snapshot']>>()
    let current = context
    const state = useLearningContext(async () => current, () => pending.promise)
    await state.load()
    const sync = state.sync()
    current = { account: { id: 'second', name: '新账号' }, snapshot: null }
    await state.load()
    pending.resolve({ id: 'old-sync', accountId: '9007199254740993' })
    await sync
    expect(state.account.value?.id).toBe('second')
    expect(state.snapshot.value).toBeNull()
  })

  it('syncs string IDs and updates the successful snapshot and safe metadata', async () => {
    const state = useLearningContext(async () => context, async id => ({
      id: 'next', accountId: id, syncedAt: '2026-11-13T02:00:00Z', words: [],
    }))
    await state.load()
    await state.sync()
    expect(state.snapshot.value?.accountId).toBe('9007199254740993')
    expect(state.account.value?.lastSyncStatus).toBe('SUCCESS')
    expect(state.account.value?.lastSyncAt).toBe('2026-11-13T02:00:00Z')
    expect(state.syncFailed.value).toBe(false)
  })
})

describe('learning sync cooldown', () => {
  const snapshotOf = (id: string) => Promise.resolve({ id: 'next', accountId: id } as unknown as NonNullable<LearningContextVO['snapshot']>)

  it('冷却期内直接短路，不再向后端发起同步请求', async () => {
    let clock = 1_000_000
    vi.spyOn(Date, 'now').mockImplementation(() => clock)
    let calls = 0
    const state = useLearningContext(async () => context, async id => { calls++; return snapshotOf(id) })
    try {
      await state.load()
      await state.sync()
      expect(calls).toBe(1)
      expect(state.syncCooldownSeconds.value).toBe(60)
      await state.sync()
      expect(calls).toBe(1)
      expect(state.syncBlocked.value).toBe(true)
      clock += LEARNING_SYNC_COOLDOWN_MS
      await state.sync()
      expect(calls).toBe(2)
    } finally { vi.restoreAllMocks() }
  })

  it('同步失败同样进入冷却，因为后端的 60 秒锁已在发起时消耗', async () => {
    let clock = 1_000_000
    vi.spyOn(Date, 'now').mockImplementation(() => clock)
    let calls = 0
    const state = useLearningContext(async () => context, async () => { calls++; throw new Error('sync failed') })
    try {
      await state.load()
      await state.sync()
      expect(calls).toBe(1)
      expect(state.syncFailed.value).toBe(true)
      await state.sync()
      expect(calls).toBe(1)
      clock += LEARNING_SYNC_COOLDOWN_MS
      await state.sync()
      expect(calls).toBe(2)
    } finally { vi.restoreAllMocks() }
  })

  it('组件作用域内逐秒倒计时，归零后自动停止定时器并允许再次同步', async () => {
    vi.useFakeTimers()
    let clock = 1_000_000
    vi.spyOn(Date, 'now').mockImplementation(() => clock)
    const scope = effectScope()
    let calls = 0
    const state = scope.run(() => useLearningContext(async () => context, async id => { calls++; return snapshotOf(id) }))!
    try {
      await state.load()
      await state.sync()
      expect(state.syncCooldownSeconds.value).toBe(60)
      clock += 20_000
      await vi.advanceTimersByTimeAsync(20_000)
      expect(state.syncCooldownSeconds.value).toBe(40)
      clock += 39_500
      await vi.advanceTimersByTimeAsync(39_500)
      expect(state.syncCooldownSeconds.value).toBe(1)
      clock += 1_000
      await vi.advanceTimersByTimeAsync(1_000)
      expect(state.syncCooldownSeconds.value).toBe(0)
      expect(state.syncBlocked.value).toBe(false)
      await state.sync()
      expect(calls).toBe(2)
    } finally { scope.stop(); vi.restoreAllMocks(); vi.useRealTimers() }
  })

  it('刷新后按后端 lastSyncAt 继续锁定，时钟异常最多只锁 60 秒', async () => {
    let clock = 1_000_000_000
    vi.spyOn(Date, 'now').mockImplementation(() => clock)
    let calls = 0
    const withStamp = (secondsAgo: number) => {
      const lastSyncAt = new Date(clock - secondsAgo * 1000).toISOString()
      return useLearningContext(
        async () => ({ ...context, account: { ...context.account!, lastSyncAt } }),
        async id => { calls++; return snapshotOf(id) })
    }
    try {
      const recent = withStamp(20)
      await recent.load()
      expect(recent.syncCooldownSeconds.value).toBe(40)
      await recent.sync()
      expect(calls).toBe(0)
      const future = withStamp(-3600)
      await future.load()
      expect(future.syncCooldownSeconds.value).toBe(60)
      const stale = withStamp(86_400)
      await stale.load()
      expect(stale.syncBlocked.value).toBe(false)
    } finally { vi.restoreAllMocks() }
  })
})

describe('draft prompt', () => {
  it('keeps original association and prompt when copying fails, without generating again', async () => {
    let created = 0
    const state = useLearningDraft(async snapshotId => {
      created++
      return { ...draft, snapshotId }
    }, async () => { throw new Error('clipboard denied') })
    await state.create('9007199254740995')
    await state.copy()
    expect(state.draft.value?.snapshotId).toBe('9007199254740995')
    expect(state.draft.value?.prompt).toBe('Use these words.')
    expect(state.copyMessage.value).not.toBe('')
    expect(state.copying.value).toBe(false)
    expect(created).toBe(1)
  })

  it('rejects a duplicate create while pending and retains a draft on later failure', async () => {
    const pending = deferred<LearningEssayDetailVO>()
    let fail = false
    const state = useLearningDraft(() => fail ? Promise.reject(new Error('offline')) : pending.promise)
    const request = state.create('snapshot')
    await state.create('another')
    pending.resolve(draft)
    await request
    fail = true
    await state.create('another')
    expect(state.draft.value?.id).toBe('9007199254740997')
    expect(state.error.value).not.toBe('')
  })
})

describe('essay editor', () => {
  it('copies the original prompt without regenerating the draft', async () => {
    let copied = ''
    const editor = useLearningEditor(
      { getEssay: async () => draft, saveEssay: async () => draft },
      async text => { copied = text },
    )
    await editor.open('9007199254740997')
    await editor.copy()
    expect(copied).toBe('Use these words.')
    expect(editor.copyMessage.value).toContain('已复制')
  })

  it('loads only the newest detail and preserves original words/account', async () => {
    const old = deferred<LearningEssayDetailVO>()
    const editor = useLearningEditor({ getEssay: id => id === 'old' ? old.promise : Promise.resolve(draft), saveEssay: async () => draft })
    const first = editor.open('old')
    await editor.open('new')
    old.resolve({ id: 'old', title: 'wrong' })
    await first
    expect(editor.detail.value?.id).toBe('9007199254740997')
    expect(editor.detail.value?.accountName).toBe('晨读')
    expect(editor.title.value).toBe('')
  })

  it('validates whitespace and lengths before saving, preserving pasted text on API failure', async () => {
    const editor = useLearningEditor({ getEssay: async () => draft, saveEssay: async () => { throw new Error('offline') } })
    await editor.open('9007199254740997')
    editor.title.value = '  '
    editor.content.value = 'text'
    expect(await editor.save()).toBe(false)
    expect(editor.error.value).not.toBe('')
    editor.title.value = 'a'.repeat(201)
    expect(await editor.save()).toBe(false)
    editor.title.value = 'My essay'
    editor.content.value = 'a'.repeat(100001)
    expect(await editor.save()).toBe(false)
    editor.content.value = '  My pasted text\n<script>literal</script>  '
    expect(await editor.save()).toBe(false)
    expect(editor.content.value).toBe('  My pasted text\n<script>literal</script>  ')
    expect(editor.title.value).toBe('My essay')
    expect(editor.saving.value).toBe(false)
  })

  it('saves trimmed fields to the original string ID at the exact limits', async () => {
    const editor = useLearningEditor({ getEssay: async () => draft, saveEssay: async (id, data) => ({ ...draft, ...data, id, status: 'SAVED' }) })
    await editor.open('9007199254740997')
    editor.title.value = 't'.repeat(200)
    editor.content.value = 'c'.repeat(100000)
    expect(await editor.save()).toBe(true)
    expect(editor.detail.value?.id).toBe('9007199254740997')
    expect(editor.detail.value?.content).toHaveLength(100000)
  })

  it('keeps pasted text when a save failure arrives after the editor is closed', async () => {
    const pending = deferred<LearningEssayDetailVO>()
    const editor = useLearningEditor({ getEssay: async () => draft, saveEssay: () => pending.promise })
    await editor.open('9007199254740997')
    editor.title.value = 'My essay'
    editor.content.value = 'My pasted text'
    const request = editor.save()
    editor.close()
    pending.reject(new Error('offline'))
    expect(await request).toBe(false)
    expect(editor.error.value).toBe('')
    expect(editor.saving.value).toBe(false)
  })

  it('a response to a closed editor never restores its content', async () => {
    const pending = deferred<LearningEssayDetailVO>()
    const editor = useLearningEditor({ getEssay: () => pending.promise, saveEssay: async () => draft })
    const request = editor.open('old')
    editor.close()
    pending.resolve({ ...draft, title: 'do not reopen' })
    await request
    expect(editor.detail.value).toBeNull()
    expect(editor.title.value).toBe('')
  })
})

describe('account credential form', () => {
  const api = {
    createAccount: async (data: { name: string; token: string }) => ({ id: 'new', name: data.name, credentialConfigured: !!data.token }),
    updateAccount: async (id: string, data: { name: string; token?: string }) => ({ id, name: data.name, credentialConfigured: data.token === undefined }),
  }
  it('requires a name and create token; edit blank token preserves the stored credential', async () => {
    const form = useLearningAccountForm(api)
    form.open()
    expect(await form.save()).toBe(false)
    form.name.value = 'a'.repeat(81)
    form.token.value = 'transient'
    expect(await form.save()).toBe(false)
    form.name.value = '晨读'
    form.token.value = '   '
    expect(await form.save()).toBe(false)
    form.token.value = 't'.repeat(4097)
    expect(await form.save()).toBe(false)
    expect(form.error.value).toContain('4096')
    form.token.value = 'valid-test-token'
    expect(await form.save()).toBe(true)
    form.open(context.account!)
    form.name.value = ' Changed '
    expect(await form.save()).toBe(true)
    expect(form.result.value?.id).toBe('9007199254740993')
    expect(form.result.value?.name).toBe('Changed')
    expect(form.result.value?.credentialConfigured).toBe(true)
    expect(form.token.value).toBe('')
  })

  it('clears transient secrets on close and successful creation', async () => {
    const form = useLearningAccountForm(api)
    form.open()
    form.token.value = 'transient'
    form.close()
    expect(form.token.value).toBe('')
    form.open()
    form.name.value = '晨读'
    form.token.value = 'transient'
    expect(await form.save()).toBe(true)
    expect(form.token.value).toBe('')
    expect(form.result.value?.credentialConfigured).toBe(true)
  })
})

describe('learning time display', () => {
  it('formats timezone-bearing timestamps in Beijing and keeps local backend timestamps stable', () => {
    expect(formatBeijingTime('2026-11-12T18:30:00Z')).toBe('2026-11-13 02:30:00')
    expect(formatBeijingTime('2026-11-13 10:30:00')).toBe('2026-11-13 10:30:00')
    expect(formatBeijingTime(undefined)).toBe('—')
    expect(formatBeijingTime('invalid')).toBe('—')
  })
  it('handles missing or negative duration and displays milliseconds as minutes/seconds', () => {
    expect(formatStudyTime(undefined)).toBe('—')
    expect(formatStudyTime(-1)).toBe('—')
    expect(formatStudyTime(125000)).toBe('2 分 5 秒')
    expect(formatStudyTime(0)).toBe('0 分 0 秒')
  })
})
