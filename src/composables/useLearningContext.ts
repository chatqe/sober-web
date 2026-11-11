import { computed, getCurrentScope, onScopeDispose, ref, shallowRef, type Ref, type ShallowRef } from 'vue'
import type { LearningAccountVO, LearningContextVO, LearningEssayDetailVO, LearningSnapshotVO } from '@/api/modules/learning'

interface LearningResource<T> {
  data: ShallowRef<T | null>
  loading: Ref<boolean>
  error: Ref<string>
  run: (task: () => Promise<T>, options?: { preserve?: boolean; message?: string }) => Promise<T | undefined>
  clear: () => void
}

export function useLearningResource<T>(): LearningResource<T> {
  const data = shallowRef<T | null>(null)
  const loading = ref(false)
  const error = ref('')
  let revision = 0
  function clear() {
    revision++
    data.value = null
    loading.value = false
    error.value = ''
  }
  if (getCurrentScope()) onScopeDispose(clear)
  async function run(task: () => Promise<T>, options: { preserve?: boolean; message?: string } = {}) {
    const request = ++revision
    loading.value = true
    error.value = ''
    if (!options.preserve) data.value = null
    try {
      const value = await task()
      if (request !== revision) return undefined
      data.value = value
      return value
    } catch {
      if (request === revision) error.value = options.message || '加载失败，请重试。'
      return undefined
    } finally {
      if (request === revision) loading.value = false
    }
  }
  return { data, loading, error, run, clear }
}

/** 后端在发起同步时按账号原子加锁 60 秒（learning_account.sync_not_before），前端按同一时长本地短路。 */
export const LEARNING_SYNC_COOLDOWN_MS = 60_000

export function useLearningContext(fetchContext: () => Promise<LearningContextVO>, syncAccount?: (id: string) => Promise<LearningSnapshotVO>) {
  const state = useLearningResource<LearningContextVO>()
  const operation = ref<'refresh' | 'sync'>('refresh')
  const account = computed(() => state.data.value?.account ?? null)
  const snapshot = computed(() => state.data.value?.snapshot ?? null)
  const syncFailed = computed(() => operation.value === 'sync' && !!state.error.value)
  // 冷却锚点取两者较晚者：本地发起同步的时刻 + 60 秒（与服务端加锁时刻同一），以及 lastSyncAt + 60 秒。
  // lastSyncAt 是同步结束时间，必然晚于服务端加锁时刻，所以刷新页面后据此估算只会偏保守，不会提前放行。
  const attemptDeadline = ref(0)
  const nowTick = ref(Date.now())
  const scope = getCurrentScope()
  let ticker: ReturnType<typeof setInterval> | undefined
  function deadline(): number {
    const lastSyncAt = account.value?.lastSyncAt
    const synced = lastSyncAt ? Date.parse(lastSyncAt) : Number.NaN
    return Number.isNaN(synced) ? attemptDeadline.value : Math.max(attemptDeadline.value, synced + LEARNING_SYNC_COOLDOWN_MS)
  }
  // 钳制在 60 秒内：浏览器时钟与后端北京时间不一致时，最坏也只是多锁一会儿，且后端仍是唯一的强制点。
  function remainingMs(at: number): number {
    return Math.min(LEARNING_SYNC_COOLDOWN_MS, Math.max(0, deadline() - at))
  }
  const syncCooldownSeconds = computed(() => Math.ceil(remainingMs(nowTick.value) / 1000))
  const syncBlocked = computed(() => syncCooldownSeconds.value > 0)
  function stopTicker() {
    if (ticker !== undefined) { clearInterval(ticker); ticker = undefined }
  }
  function startTicker() {
    nowTick.value = Date.now()
    // 秒级定时器只在组件作用域内创建，倒计时归零即自停；无作用域时（含单测）只按 Date.now() 判定冷却。
    if (!scope || ticker !== undefined || remainingMs(nowTick.value) === 0) return
    ticker = setInterval(() => {
      nowTick.value = Date.now()
      if (remainingMs(nowTick.value) === 0) stopTicker()
    }, 1000)
  }
  if (scope) onScopeDispose(stopTicker)
  function load() {
    operation.value = 'refresh'
    return state.run(fetchContext).then(value => {
      if (value) startTicker()
      return value
    })
  }
  async function sync() {
    const original = account.value
    if (!original?.id || !syncAccount || state.loading.value) return
    const at = Date.now()
    if (remainingMs(at) > 0) return
    attemptDeadline.value = at + LEARNING_SYNC_COOLDOWN_MS
    startTicker()
    operation.value = 'sync'
    return state.run(async () => {
      const next = await syncAccount(original.id!)
      return {
        account: { ...original, lastSyncAt: next.syncedAt, lastSyncStatus: 'SUCCESS', lastSyncMessage: undefined },
        snapshot: next,
      }
    }, { preserve: true, message: '同步失败。保留上次成功取得的词表，请检查账号后重试。' }).then(value => {
      startTicker()
      return value
    })
  }
  return { ...state, account, snapshot, operation, syncFailed, syncCooldownSeconds, syncBlocked, load, sync }
}

export function useLearningClipboard(write: (text: string) => Promise<void> = text => navigator.clipboard.writeText(text)) {
  const copying = ref(false)
  const copyMessage = ref('')
  let revision = 0
  function clearCopy() {
    revision++
    copying.value = false
    copyMessage.value = ''
  }
  if (getCurrentScope()) onScopeDispose(clearCopy)
  async function copy(text?: string) {
    if (!text || copying.value) return
    const request = ++revision
    copying.value = true
    copyMessage.value = ''
    try {
      await write(text)
      if (request === revision) copyMessage.value = '提示词已复制，请手动粘贴到 DeepSeek。'
    } catch {
      if (request === revision) copyMessage.value = '复制失败，请选中下方提示词手动复制。'
    } finally {
      if (request === revision) copying.value = false
    }
  }
  return { copying, copyMessage, copy, clearCopy }
}

export function useLearningDraft(createDraft: (snapshotId: string) => Promise<LearningEssayDetailVO>, write?: (text: string) => Promise<void>) {
  const state = useLearningResource<LearningEssayDetailVO>()
  const clipboard = useLearningClipboard(write)
  async function create(snapshotId?: string) {
    if (!snapshotId || state.loading.value) return
    clipboard.clearCopy()
    return state.run(() => createDraft(snapshotId), { preserve: true, message: '草稿创建失败，请重试。已有提示词仍可使用。' })
  }
  return { draft: state.data, loading: state.loading, error: state.error, create,
    copying: clipboard.copying, copyMessage: clipboard.copyMessage, copy: () => clipboard.copy(state.data.value?.prompt) }
}

type EditorApi = Pick<typeof import('@/api/modules/learning').learningAdminApi, 'getEssay' | 'saveEssay'>

export function useLearningEditor(api: EditorApi, write?: (text: string) => Promise<void>) {
  const state = useLearningResource<LearningEssayDetailVO>()
  const title = ref('')
  const content = ref('')
  const saving = ref(false)
  let session = 0
  function close() {
    session++
    state.clear()
    title.value = ''
    content.value = ''
    saving.value = false
  }
  if (getCurrentScope()) onScopeDispose(close)
  const clipboard = useLearningClipboard(write)
  const prompt = computed(() => state.data.value?.prompt)
  async function open(id: string) {
    close()
    const current = session
    const detail = await state.run(() => api.getEssay(id))
    if (detail && current === session) {
      title.value = detail.title ?? ''
      content.value = detail.content ?? ''
    }
  }
  async function save() {
    const id = state.data.value?.id
    if (!id || saving.value || state.loading.value) return false
    const nextTitle = title.value.trim(), nextContent = content.value.trim()
    if (!nextTitle || title.value.length > 200 || !nextContent || content.value.length > 100000) {
      state.error.value = '标题和正文均不能为空；标题最多 200 字，正文最多 100000 字。'
      return false
    }
    const current = session
    saving.value = true
    state.error.value = ''
    try {
      const saved = await api.saveEssay(id, { title: nextTitle, content: nextContent })
      if (current !== session) return false
      state.data.value = saved
      return true
    } catch {
      if (current === session) state.error.value = '保存失败，输入内容已保留，请重试。'
      return false
    } finally {
      if (current === session) saving.value = false
    }
  }
  return { detail: state.data, loading: state.loading, error: state.error, title, content, saving, open, close, save,
    copying: clipboard.copying, copyMessage: clipboard.copyMessage, copy: () => clipboard.copy(prompt.value) }
}

type AccountApi = Pick<typeof import('@/api/modules/learning').learningAdminApi, 'createAccount' | 'updateAccount'>

export function useLearningAccountForm(api: AccountApi) {
  const id = ref<string>()
  const name = ref('')
  const token = ref('')
  const saving = ref(false)
  const error = ref('')
  const result = shallowRef<LearningAccountVO | null>(null)
  let session = 0
  function close() {
    session++
    id.value = undefined
    name.value = ''
    token.value = ''
    saving.value = false
    error.value = ''
  }
  if (getCurrentScope()) onScopeDispose(close)
  function open(account?: LearningAccountVO) {
    close()
    id.value = account?.id
    name.value = account?.name ?? ''
    result.value = null
  }
  async function save() {
    if (saving.value) return false
    const nextName = name.value.trim()
    const nextToken = token.value.trim()
    if (!nextName || name.value.length > 80 || (!id.value && !nextToken)) {
      error.value = '请输入不超过 80 字的名称；新增账号必须填写 Token。'
      return false
    }
    if (nextToken && token.value.length > 4096) {
      error.value = 'Token 不能超过 4096 字符。'
      return false
    }
    const current = session
    saving.value = true
    error.value = ''
    try {
      const saved = id.value
        ? await api.updateAccount(id.value, { name: nextName, ...(nextToken ? { token: nextToken } : {}) })
        : await api.createAccount({ name: nextName, token: nextToken })
      if (current !== session) return false
      result.value = saved
      token.value = ''
      return true
    } catch {
      if (current === session) error.value = '保存失败，请检查输入后重试。'
      return false
    } finally {
      if (current === session) saving.value = false
    }
  }
  return { id, name, token, saving, error, result, open, close, save }
}

export function formatBeijingTime(value?: string | null): string {
  if (!value) return '—'
  if (/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(\.\d+)?$/.test(value)) return value.slice(0, 19).replace('T', ' ')
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }).format(date)
}

export function formatStudyTime(milliseconds?: number | null): string {
  if (milliseconds == null || !Number.isFinite(milliseconds) || milliseconds < 0) return '—'
  const seconds = Math.floor(milliseconds / 1000)
  return `${Math.floor(seconds / 60)} 分 ${seconds % 60} 秒`
}

export function syncStatusLabel(status?: LearningAccountVO['lastSyncStatus']): string {
  return status === 'SUCCESS' ? '同步成功' : status === 'FAILED' ? '同步失败' : '尚未同步'
}
