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

export function useLearningContext(fetchContext: () => Promise<LearningContextVO>, syncAccount?: (id: string) => Promise<LearningSnapshotVO>) {
  const state = useLearningResource<LearningContextVO>()
  const operation = ref<'refresh' | 'sync'>('refresh')
  const account = computed(() => state.data.value?.account ?? null)
  const snapshot = computed(() => state.data.value?.snapshot ?? null)
  const syncFailed = computed(() => operation.value === 'sync' && !!state.error.value)
  function load() {
    operation.value = 'refresh'
    return state.run(fetchContext)
  }
  async function sync() {
    const original = account.value
    if (!original?.id || !syncAccount || state.loading.value) return
    operation.value = 'sync'
    return state.run(async () => {
      const next = await syncAccount(original.id!)
      return {
        account: { ...original, lastSyncAt: next.syncedAt, lastSyncStatus: 'SUCCESS', lastSyncMessage: undefined },
        snapshot: next,
      }
    }, { preserve: true, message: '同步失败。保留上次成功取得的词表，请检查账号后重试。' })
  }
  return { ...state, account, snapshot, operation, syncFailed, load, sync }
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
