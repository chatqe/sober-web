import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp, nextTick, ref } from 'vue'
import { useArticleLike } from './useArticleLike'
import { useArticleReader } from './useArticleReader'
import { useArticleOverview } from './useArticleOverview'
import { useTagSubscription } from './useTagSubscription'
import { useGroupedLinks } from './useGroupedLinks'
import { useCommentLikes } from './useCommentLikes'
import { getArticleList } from '@/api/modules/article'
import { listResourcePath } from '@/api/modules/resource'
import { listCollect } from '@/api/modules/webInfo'
import { webApi } from '@/api/modules/web'
import type { Comment } from '@/types'

const { get, post, http, confirm } = vi.hoisted(() => ({
  get: vi.fn(), post: vi.fn(), http: vi.fn(), confirm: vi.fn()
}))
vi.mock('@/utils/request', () => ({ default: { get, post } }))
vi.mock('@/api/client/responseHandler', () => ({ handleResponse: http }))
vi.mock('@/utils/image/coverVariantCache', () => ({ prefetchCoverVariants: vi.fn() }))
vi.mock('@/api/modules/upload', () => ({}))
vi.mock('@/api/modules/tag', () => ({ listPublicTag: async () => [{ id: '9007199254741111' }] }))
vi.mock('@/api/modules/category', () => ({ listCategories: async () => [] }))
vi.mock('element-plus', () => ({
  ElMessageBox: { confirm }, ElMessage: { success: vi.fn(), warning: vi.fn() }
}))

const id = '9007199254741111'
const cleanup: Array<() => void> = []
function mounted<T>(setup: () => T) {
  let value!: T
  const app = createApp({ setup() { value = setup(); return () => null } })
  app.mount(document.createElement('div'))
  cleanup.push(() => app.unmount())
  return value
}
beforeEach(() => {
  vi.resetAllMocks()
  confirm.mockResolvedValue('confirm')
  localStorage.clear()
})
afterEach(() => { cleanup.splice(0).forEach(stop => stop()) })

describe('公开文章和分组列表', () => {
  it('保留搜索和翻页字段，移除界面总数', async () => {
    http.mockResolvedValue({ total: 0, list: [] })
    await getArticleList({ pageNum: 2, pageSize: 10, searchKey: '青肆', total: 17 })
    expect(http.mock.calls[0][0].url).toBe('/article/listPage')
    expect(http.mock.calls[0][0].data).toEqual({ pageNum: 2, pageSize: 10, searchKey: '青肆' })
  })

  it('密码错误后保留弹窗，成功后不在本地存储密码', async () => {
    http.mockRejectedValueOnce(new Error('密码错误提示'))
      .mockRejectedValueOnce(new Error('密码错误提示')).mockResolvedValueOnce({ id })
    const reader = mounted(() => useArticleReader(ref(id)))
    await vi.waitFor(() => expect(reader.showPasswordDialog.value).toBe(true))
    expect(reader.tips.value).toBe('提示')
    reader.password.value = 'wrong'
    await reader.submitPassword()
    expect(reader.showPasswordDialog.value).toBe(true)
    expect(reader.tips.value).toContain('重试')
    reader.password.value = 'correct'
    const pending = reader.submitPassword()
    reader.submitPassword()
    await pending
    expect(http).toHaveBeenCalledTimes(3)
    expect(http.mock.calls[2][0]).toMatchObject({ url: '/article/unlock', data: { id, password: 'correct' } })
    expect(http.mock.calls[2][1]).toMatchObject({ authScope: 'anonymous', silent: true })
    expect(reader.article.value?.id).toBe(id)
    expect(reader.showPasswordDialog.value).toBe(false)
    expect(reader.password.value).toBe('')
    expect(localStorage.length).toBe(0)
  })

  it('跳转后丢弃旧文章迟到的响应', async () => {
    let resolve!: (value: unknown) => void
    http.mockImplementationOnce(() => new Promise(done => { resolve = done }))
      .mockResolvedValueOnce({ id: '2' })
    const key = ref(id)
    const reader = mounted(() => useArticleReader(key))
    key.value = '2'
    await vi.waitFor(() => expect(reader.article.value?.id).toBe('2'))
    resolve({ id })
    await new Promise(done => setTimeout(done, 0))
    expect(reader.article.value?.id).toBe('2')
  })

  it('超过 500 篇的统计不依赖当前页，切换标签重置页码', async () => {
    http.mockResolvedValueOnce([{ groupKey: id, articleCount: 530 }])
      .mockResolvedValue({ list: [], total: 530 })
    const tag = ref<string | null>(null)
    const overview = mounted(() => useArticleOverview('tags', tag))
    await vi.waitFor(() => expect(overview.pageTotal.value).toBe(530))
    expect(overview.counts.value[id]).toBe(530)
    overview.pageNum.value = 65
    await nextTick()
    expect(http.mock.calls.at(-1)?.[0].data).toMatchObject({ pageNum: 65, pageSize: 8 })
    tag.value = id
    await nextTick()
    expect(http.mock.calls.at(-1)?.[0].data).toMatchObject({ pageNum: 1, tagId: id })
    expect(http.mock.calls.filter(([req]) => req.url === '/article/groups')).toHaveLength(1)
  })

  it.each([listCollect, webApi.listFriend])('挂载加载任意分组、失败可重试 %#', async fetch => {
    const data = { 自定义: [{ id, url: 'https://example.org' }], 空组: [] }
    http.mockRejectedValueOnce(new Error('retry')).mockResolvedValueOnce(data)
    const links = mounted(() => useGroupedLinks(fetch))
    await vi.waitFor(() => expect(links.failed.value).toBe(true))
    await links.load()
    expect(links.groups.value).toEqual({ 自定义: data.自定义 })
    expect(links.failed.value).toBe(false)
  })

  it('禁用筛选的 false 不能丢失', async () => {
    post.mockResolvedValue({ data: {} })
    await listResourcePath({ status: false, current: 3 })
    expect(post.mock.calls[0][2].params).toMatchObject({ status: false, pageNum: 3 })
  })
})

describe('文章点赞', () => {
  it('登录后恢复状态，取消及重新点赞只更新一次计数', async () => {
    http.mockResolvedValueOnce(true)
    const article = ref({ id, likeCount: 12 })
    const state = mounted(() => useArticleLike(article, ref('7')))
    await vi.waitFor(() => expect(state.liked.value).toBe(true))
    expect(http.mock.calls[0][0].params).toEqual({ bizId: id, bizType: 1, action: 1 })
    await Promise.all([state.toggleLike(), state.toggleLike()])
    expect(http.mock.calls[1][0]).toMatchObject({ method: 'DELETE', data: { bizId: id, bizType: 1 } })
    expect(article.value.likeCount).toBe(11)
    await state.toggleLike()
    expect(http.mock.calls[2][0]).toMatchObject({ method: 'POST', data: { bizId: id, bizType: 1 } })
    expect(article.value.likeCount).toBe(12)
    expect(http).toHaveBeenCalledTimes(3)
  })

  it('游客在本页只点赞一次，切换文章后重置', async () => {
    post.mockResolvedValue({ data: '点赞成功' })
    const article = ref({ id, likeCount: 0 })
    const state = mounted(() => useArticleLike(article, ref(undefined)))
    await state.toggleLike()
    await state.toggleLike()
    expect(post).toHaveBeenCalledTimes(1)
    expect(post.mock.calls[0][1]).toEqual({ articleId: id, userId: null, operation: 1 })
    expect(article.value.likeCount).toBe(1)
    article.value = { id: '3', likeCount: 4 }
    expect(state.liked.value).toBe(false)
  })

  it('切换文章后忽略旧点赞响应', async () => {
    http.mockResolvedValue(false)
    const article = ref({ id, likeCount: 1 })
    const state = mounted(() => useArticleLike(article, ref('7')))
    await vi.waitFor(() => expect(state.pending.value).toBe(false))
    const pending = state.toggleLike()
    article.value = { id: '3', likeCount: 4 }
    await pending
    expect(state.liked.value).toBe(false)
    expect(article.value.likeCount).toBe(4)
  })
})

describe('订阅与评论点赞', () => {
  it('以标签类型查询，取消使用 DELETE，重新订阅使用 POST，退出后清空', async () => {
    http.mockResolvedValueOnce(true)
    const user = ref<string | undefined>('1')
    const state = mounted(() => useTagSubscription(ref(id), user))
    await vi.waitFor(() => expect(state.subscribed.value).toBe(true))
    expect(http.mock.calls[0][0].params).toEqual({ bizId: id, bizType: 8, action: 3 })
    await state.toggle('随笔')
    expect(http.mock.calls[1][0]).toMatchObject({ method: 'DELETE', data: { bizType: 8, bizId: id } })
    expect(state.subscribed.value).toBe(false)
    await state.toggle('随笔')
    expect(http.mock.calls[2][0].method).toBe('POST')
    expect(state.subscribed.value).toBe(true)
    user.value = undefined
    expect(state.subscribed.value).toBe(false)
  })

  it('取消确认不提交，写入失败后重新同步', async () => {
    http.mockResolvedValueOnce(false).mockRejectedValueOnce(new Error('timeout')).mockResolvedValueOnce(false)
    const state = mounted(() => useTagSubscription(ref(id), ref('1')))
    await vi.waitFor(() => expect(state.pending.value).toBe(false))
    confirm.mockRejectedValueOnce('cancel')
    await state.toggle('随笔')
    expect(http).toHaveBeenCalledTimes(1)
    await state.toggle('随笔')
    expect(http).toHaveBeenCalledTimes(3)
    expect(state.subscribed.value).toBe(false)
  })

  it('评论和回复批量读取点赞，连续点击只提交一次', async () => {
    const child = { id, likeCount: 1 } as Comment
    const parent = { id: '2', likeCount: 0, childComments: { list: [child] } } as unknown as Comment
    http.mockResolvedValueOnce([id])
    const likes = mounted(() => useCommentLikes(ref([parent]), ref('1')))
    await vi.waitFor(() => expect(likes.liked.has(id)).toBe(true))
    expect(http.mock.calls[0][0].data).toEqual(['2', id])
    await Promise.all([likes.toggleLike(child), likes.toggleLike(child)])
    expect(http).toHaveBeenCalledTimes(2)
    expect(http.mock.calls[1][0]).toMatchObject({ method: 'DELETE', data: { bizId: id, bizType: 3 } })
    expect(child.likeCount).toBe(0)
    expect(likes.liked.has(id)).toBe(false)
  })
})
