import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createApp, reactive, type App } from 'vue'
import { useMessageBoard, useMessageComposer, useMessageReplies } from './useMessageBoard'

const api = vi.hoisted(() => ({
  list: vi.fn(), save: vi.fn(), getReplies: vi.fn(), open: vi.fn(), success: vi.fn(), warning: vi.fn(),
}))
vi.mock('@/api/modules/message', () => ({ messageApi: api }))
vi.mock('element-plus', () => ({ ElMessage: { success: api.success, warning: api.warning } }))
vi.mock('@/stores', () => ({
  useAuthStore: () => ({
    web, snapshot: () => web.generation, matches: (value: number) => value === web.generation,
  }),
  useUiStore: () => ({ openAuthModal: api.open }),
}))

const web = reactive({ status: 'anonymous', session: { user: { id: '7', email: '' } }, generation: 1 })
const page = (pageNum = 1) => ({ list: [{ id: String(pageNum), replyCount: 4 }], pageNum, total: 21 })
let app: App

function mountBoard() {
  let board!: ReturnType<typeof useMessageBoard>
  let composer!: ReturnType<typeof useMessageComposer>
  let replies!: ReturnType<typeof useMessageReplies>
  app = createApp({
    setup() {
      board = useMessageBoard()
      replies = useMessageReplies(board.comments)
      composer = useMessageComposer()
      return () => null
    },
  })
  app.mount(document.createElement('div'))
  return { ...board, ...composer, ...replies }
}

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>(done => { resolve = done })
  return { promise, resolve }
}

beforeEach(() => {
  vi.resetAllMocks()
  web.status = 'verified'
  web.generation = 1
  web.session.user = { id: '7', email: 'test@example.invalid' }
  api.list.mockResolvedValue(page())
})
afterEach(() => app.unmount())

it('分页读取后台总数，失败时保留已加载页，重试原页', async () => {
  const board = mountBoard()
  await Promise.resolve()
  expect(board.pagination.total).toBe(21)
  api.list.mockRejectedValueOnce(new Error()).mockResolvedValueOnce(page(2))
  await board.loadPage(2)
  expect(board.failedPage.value).toBe(2)
  expect(board.comments.value[0].id).toBe('1')
  expect(board.pagination.current).toBe(1)
  await board.loadPage(board.failedPage.value)
  expect(board.failedPage.value).toBeUndefined()
  expect(board.pagination.current).toBe(2)
  expect(api.list).toHaveBeenLastCalledWith({ pageNum: 2, pageSize: 10, sortBy: 'latest' })
})

it('初次加载失败或响应缺少总数都不能显示为空列表', async () => {
  api.list.mockResolvedValueOnce({ list: [] }).mockResolvedValueOnce({ list: [], total: 0 })
  const board = mountBoard()
  await Promise.resolve()
  expect(board.failedPage.value).toBe(1)
  expect(board.loaded.value).toBe(false)
  await board.loadPage()
  expect(board.loaded.value).toBe(true)
  expect(board.comments.value).toEqual([])
  expect(board.failedPage.value).toBeUndefined()
})

it('快速翻页只接受最后一次响应，末页消失时回退到有效页', async () => {
  const delayed = deferred<ReturnType<typeof page>>()
  api.list.mockReturnValueOnce(delayed.promise).mockResolvedValueOnce(page(3))
  const board = mountBoard()
  await board.loadPage(3)
  delayed.resolve(page(1))
  await delayed.promise
  expect(board.pagination.current).toBe(3)
  api.list.mockResolvedValueOnce({ list: [], total: 11 }).mockResolvedValueOnce({ ...page(2), total: 11 })
  await board.loadPage(3)
  expect(board.pagination.current).toBe(2)
  expect(board.pagination.total).toBe(11)
})

it('游客仅打开登录框，已登录但未绑定邮箱时提供绑定指引，保留草稿', async () => {
  web.status = 'anonymous'
  const board = mountBoard()
  board.draft.value = '草稿'
  expect(await board.submit()).toBe(false)
  expect(api.open).toHaveBeenCalledOnce()
  web.session.user.email = ''
  web.status = 'verified'
  expect(board.needsEmail.value).toBe(true)
  expect(await board.submit()).toBe(false)
  expect(api.warning).toHaveBeenCalledWith(expect.stringContaining('绑定邮箱'))
  expect(board.draft.value).toBe('草稿')
  expect(api.save).not.toHaveBeenCalled()
})

it('只发送正文，连续点击只写一次，成功清空草稿', async () => {
  const pending = deferred<void>()
  api.save.mockReturnValueOnce(pending.promise)
  const board = mountBoard()
  board.draft.value = '  你好\n[微笑]  '
  const first = board.submit()
  expect(await board.submit()).toBe(false)
  expect(api.save).toHaveBeenCalledOnce()
  expect(api.save).toHaveBeenCalledWith({ content: '你好\n[微笑]' })
  pending.resolve()
  expect(await first).toBe(true)
  expect(board.draft.value).toBe('')
  expect(board.saving.value).toBe(false)
})

it('空白和超长文本不发请求，失败可重试，账号切换后的旧响应不清空新草稿', async () => {
  const pending = deferred<void>()
  api.save.mockRejectedValueOnce(new Error()).mockReturnValueOnce(pending.promise)
  const board = mountBoard()
  for (const value of ['   ', '字'.repeat(1001)]) {
    board.draft.value = value
    expect(await board.submit()).toBe(false)
  }
  expect(api.save).not.toHaveBeenCalled()
  board.draft.value = '旧稿'
  expect(await board.submit()).toBe(false)
  expect(board.draft.value).toBe('旧稿')
  const retry = board.submit()
  web.generation++
  web.session.user.id = '8'
  expect(board.draft.value).toBe('')
  board.draft.value = '新稿'
  pending.resolve()
  expect(await retry).toBe(false)
  expect(board.draft.value).toBe('新稿')
  expect(api.success).not.toHaveBeenCalled()
})

it('回复失败可重试，重复展开复用已读内容，计数以响应为准', async () => {
  const board = mountBoard()
  await Promise.resolve()
  const item = board.comments.value[0]
  api.getReplies.mockRejectedValueOnce(new Error()).mockResolvedValueOnce([{ id: '99' }])
  board.toggleReplies(item)
  await Promise.resolve()
  const thread = board.threads.value[item.id]
  expect(thread.failed).toBe(true)
  await board.loadReplies(item)
  expect(thread.replies).toHaveLength(1)
  expect(item.replyCount).toBe(1)
  board.toggleReplies(item)
  board.toggleReplies(item)
  expect(api.getReplies).toHaveBeenCalledTimes(2)
  expect(thread.open).toBe(true)
})

it('切页后忽略旧回复，不会混入当前页', async () => {
  const board = mountBoard()
  await Promise.resolve()
  const pending = deferred<{ id: string }[]>()
  api.getReplies.mockReturnValueOnce(pending.promise)
  board.toggleReplies(board.comments.value[0])
  api.list.mockResolvedValueOnce(page(2))
  await board.loadPage(2)
  pending.resolve([{ id: '123' }])
  await pending.promise
  expect(board.threads.value).toEqual({})
  expect(board.comments.value[0].replyCount).toBe(4)
})
