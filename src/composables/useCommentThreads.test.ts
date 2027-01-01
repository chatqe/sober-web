import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick, reactive, ref } from 'vue'
import { useCommentThreads } from './useCommentThreads'
import { useCommentLikes } from './useCommentLikes'
import type { Comment } from '@/types'
import type { CommentPage } from '@/api/modules/comment'

const api = vi.hoisted(() => ({
  list: vi.fn(), total: vi.fn(), save: vi.fn(), likes: vi.fn(), like: vi.fn(), unlike: vi.fn(),
}))
vi.mock('@/api/modules/comment', () => ({ listComment: api.list, getCommentTotal: api.total, saveComment: api.save }))
vi.mock('@/api/modules/behavior', () => ({ getLikedComments: api.likes, likeBehavior: api.like, unlikeBehavior: api.unlike }))
vi.mock('element-plus', () => ({ ElMessage: { success: vi.fn(), warning: vi.fn() } }))

function page(ids: string[], total = ids.length, pageNum = 1, size = 5): CommentPage {
  return {
    total, pageNum, pageSize: size, pages: Math.ceil(total / size),
    list: ids.map(id => ({ id, likeCount: 0, commentContent: '测试' } as Comment)),
  }
}

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>(done => { resolve = done })
  return { promise, resolve }
}

const largeId = '9007199254741017'
let scope: ReturnType<typeof effectScope>
const countChanged = vi.fn()

beforeEach(() => {
  vi.resetAllMocks()
  scope = effectScope()
  api.total.mockResolvedValue(1)
})
afterEach(() => scope.stop())

function mount() {
  const props = reactive({ source: largeId, type: 'article' })
  const account = ref('50')
  const list = scope.run(() => useCommentThreads(props, () => account.value, countChanged))!
  return { ...list, props, account }
}

function rootPage(total = 12) {
  const root = page([largeId])
  root.list[0].childComments = page(['1', '2', '3', '4', '5'], total)
  return root
}

describe('评论翻页与回复', () => {
  it('不同文章的请求乱序时，旧内容和旧总数都不会覆盖新页面', async () => {
    const oldList = deferred<CommentPage>()
    const oldCount = deferred<number>()
    api.list.mockReturnValueOnce(oldList.promise).mockResolvedValueOnce(page(['new']))
    api.total.mockReturnValueOnce(oldCount.promise).mockResolvedValueOnce(9)
    const state = mount()
    state.props.source = '100'
    await nextTick()
    await vi.waitFor(() => expect(state.comments.value[0]?.id).toBe('new'))
    oldList.resolve(page(['old']))
    oldCount.resolve(99)
    await nextTick()
    expect(state.count.value).toBe(9)
    expect(countChanged).toHaveBeenCalledExactlyOnceWith(9)
    expect(state.comments.value[0].id).toBe('new')
  })

  it('翻页失败可重试相同页，删除最后一条时退回有效页', async () => {
    api.list.mockResolvedValueOnce(page(['1'], 11, 1, 10))
      .mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(page([], 10, 2, 10))
      .mockResolvedValueOnce(page(['1'], 10, 1, 10))
    const state = mount()
    await nextTick()
    state.order.value = 'hot'
    await state.loadPage(2)
    expect(state.loadFailed.value).toBe(true)
    await state.refresh()
    expect(api.list.mock.calls.map(([params]) => params.current)).toEqual([1, 2, 2, 1])
    expect(api.list.mock.calls.at(-1)![0].order).toBe('hot')
    expect(state.page.current).toBe(1)
    expect(state.loadFailed.value).toBe(false)
  })

  it('按 pageNum 翻页，重复点击只读取一次，同 ID 的回复不会重复出现', async () => {
    const pending = deferred<CommentPage>()
    api.list.mockResolvedValueOnce(rootPage(9)).mockReturnValueOnce(pending.promise)
    const state = mount()
    await nextTick()
    const root = state.comments.value[0]
    const result = state.readReplies(root)
    await state.readReplies(root)
    expect(api.list).toHaveBeenCalledTimes(2)
    expect(api.list.mock.calls[1][0]).toMatchObject({ rootId: largeId, current: 2, size: 5 })
    pending.resolve(page(['5', '6', '7', '8', '9'], 9, 2))
    await result
    expect(root.childComments?.list.map(item => item.id)).toEqual(['1','2','3','4','5','6','7','8','9'])
  })

  it('长楼层先展示新回复，可补齐中间页，刷新失败只重读，绝不重复发布', async () => {
    api.list.mockResolvedValueOnce(rootPage()).mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(page(['11', '12', '13'], 13, 3))
      .mockResolvedValueOnce(page(['6', '7', '8', '9', '10'], 13, 2))
    const state = mount()
    await nextTick()
    const root = state.comments.value[0]
    const parent = root.childComments!.list[2]
    expect(await state.publish(' 好的 ', true, { parent, root })).toBe(true)
    expect(state.failedReplies.get(root.id)).toBe('latest')
    expect(api.save.mock.calls[0][0]).toMatchObject({ content: '好的', parentId: '3', notifyReply: true })
    await state.readReplies(root, 'latest')
    expect(state.recent.get(root.id)?.at(-1)?.id).toBe('13')
    await state.readReplies(root)
    expect(root.childComments?.list.map(item => item.id)).toEqual(Array.from({ length: 13 }, (_, i) => String(i + 1)))
    expect(state.recent.size).toBe(0)
    expect(api.save).toHaveBeenCalledOnce()
  })

  it('发送中不重复提交，账号切换后原请求无法清空新草稿或刷新新账号', async () => {
    const pending = deferred<void>()
    api.list.mockResolvedValue(page([]))
    api.save.mockReturnValue(pending.promise)
    const state = mount()
    const result = state.publish('第一条', false)
    expect(await state.publish('第一条', false)).toBe(false)
    state.account.value = '52'
    await nextTick()
    pending.resolve()
    expect(await result).toBe(false)
    expect(api.list).toHaveBeenCalledTimes(2)
    expect(api.save).toHaveBeenCalledOnce()
    expect(state.sending.value).toBe(false)
  })
})

describe('跨卡片点赞状态', () => {
  it('合并同一账号的查询，旧会话中返回的点赞状态不进入新账号', async () => {
    const previous = deferred<string[]>()
    api.likes.mockReturnValueOnce(previous.promise).mockResolvedValueOnce(['2'])
    const user = ref('1')
    const [one, two] = scope.run(() => [
      useCommentLikes(ref([{ id: largeId }]), user),
      useCommentLikes(ref([{ id: '2' }]), user),
    ])!
    await nextTick()
    expect(api.likes).toHaveBeenCalledExactlyOnceWith([largeId, '2'])
    user.value = '3'
    await vi.waitFor(() => expect(two.liked.has('2')).toBe(true))
    previous.resolve([largeId])
    await nextTick()
    expect(one.liked.size).toBe(0)
    expect(two.liked.has('2')).toBe(true)
  })

  it('状态读取失败先重试，切换账号时未完成的点赞不会写回数量', async () => {
    api.likes.mockRejectedValueOnce(new Error('offline')).mockResolvedValue([])
    const pending = deferred<void>()
    api.like.mockReturnValueOnce(pending.promise)
    const user = ref('1')
    const item = { id: largeId, likeCnt: 2 }
    const likes = scope.run(() => useCommentLikes(ref([item]), user))!
    await vi.waitFor(() => expect(likes.failed.value).toBe(true))
    await likes.toggleLike(item)
    expect(api.like).not.toHaveBeenCalled()
    const result = likes.toggleLike(item)
    user.value = '3'
    pending.resolve()
    await result
    expect(item.likeCnt).toBe(2)
    expect(likes.pending.size).toBe(0)
  })
})
