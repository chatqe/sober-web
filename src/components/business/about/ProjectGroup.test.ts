import { afterEach, expect, it, vi } from 'vitest'
import { createApp, type App } from 'vue'
import ProjectGroup from './ProjectGroup.vue'
import { aboutLink } from '@/utils/aboutResources'
import { createProjectPager, getAboutProjects } from '@/api/modules/about'

const http = vi.hoisted(() => vi.fn())
vi.mock('@/api/client/responseHandler', () => ({ handleResponse: http }))
const row = {
  id: '9007199254740993', title: '项目', type: 'about', status: true,
  classify: 'Programs', introduction: '真实简介', url: 'https://example.com/project',
}
let app: App | undefined
let container: HTMLElement | undefined
function mount() {
  const host = document.createElement('div')
  container = host
  document.body.append(host)
  app = createApp(ProjectGroup, {
    title: 'Programs',
    fallback: { id: 'home', title: '本站博客', url: '/', introduction: '站内文章' },
  })
  app.mount(host)
  return host
}
afterEach(() => {
  app?.unmount()
  app = undefined
  container?.remove()
  container = undefined
  http.mockReset()
})

it('按分区匿名获取已启用资源，过滤无效地址、未发布记录和无关资源，保留旧收藏夹', async () => {
  http.mockResolvedValue({ list: [
    row, { ...row, id: '2', type: 'favorites', url: '/timeline' },
    { ...row, id: '3', classify: 'Learnings' }, { ...row, id: '4', status: false },
    { ...row, id: '5', type: 'funny' }, { ...row, id: '6', url: 'javascript:bad' },
  ], total: 6 })
  const host = mount()
  await vi.waitFor(() => expect(host.querySelectorAll('a')).toHaveLength(2))
  expect(http).toHaveBeenCalledWith(expect.objectContaining({
    url: '/weblinks/listWeblinks', method: 'POST',
    params: { classify: 'Programs', status: true, pageNum: 1, pageSize: 50 },
  }), { authScope: 'anonymous' })
  expect(host.textContent).toContain('真实简介')
  expect(host.querySelector('a')?.target).toBe('_blank')
  expect(host.querySelectorAll('a')[1].getAttribute('href')).toBe('/timeline')
  expect(host.textContent).not.toContain('本站博客')
})

it('失败只显示重试，确认列表为空后才显示站内入口', async () => {
  http.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({ list: [], total: 0 })
  const host = mount()
  await vi.waitFor(() => expect(host.textContent).toContain('加载失败'))
  expect(host.querySelector('a')).toBeNull()
  const retry = host.querySelector<HTMLButtonElement>('.state-retry')!
  retry.focus()
  retry.click()
  await vi.waitFor(() => expect(host.textContent).toContain('本站博客'))
  expect(host.querySelector('a')?.getAttribute('href')).toBe('/')
  expect(document.activeElement).toBe(host.querySelector('a'))
  expect(host.textContent).toContain('站内入口')
})

it('追加页失败保留已加载卡片，重试不跳页', async () => {
  http.mockResolvedValueOnce({ list: [row], total: 51 }).mockResolvedValueOnce(null)
    .mockResolvedValueOnce({ list: [{ ...row, id: '51' }], total: 51 })
  const host = mount()
  await vi.waitFor(() => expect(host.textContent).toContain('加载更多'))
  const more = host.querySelector<HTMLButtonElement>('.project-more')!
  more.focus()
  more.click()
  await vi.waitFor(() => expect(host.textContent).toContain('加载失败'))
  expect(host.querySelectorAll('a')).toHaveLength(1)
  expect(document.activeElement).toBe(host.querySelector('.state-retry'))
  host.querySelector<HTMLButtonElement>('.state-retry')!.click()
  await vi.waitFor(() => expect(host.querySelectorAll('a')).toHaveLength(2))
  expect(document.activeElement).toBe(host.querySelectorAll('a')[1])
  expect(http.mock.calls.map(([req]) => req.params.pageNum)).toEqual([1, 2, 2])
})

it('首页没有可展示的记录时继续读，使用服务端实际页数，首次加载不移动焦点', async () => {
  http.mockResolvedValueOnce({ list: [{ ...row, type: 'funny' }], pageNum: 1, pageSize: 1, pages: 2, total: 2 })
    .mockResolvedValueOnce({ list: [{ ...row, type: 'favorites' }], pageNum: 2, pageSize: 1, pages: 2, total: 2 })
  const host = mount()
  await vi.waitFor(() => expect(host.textContent).toContain('真实简介'))
  expect(http.mock.calls.map(([req]) => req.params.pageNum)).toEqual([1, 2])
  expect(host.querySelector('button')).toBeNull()
  expect(document.activeElement).toBe(document.body)
})

it('同页和跨页按字符串 ID 去重，连按只读一次，焦点落在首张新增卡片', async () => {
  const next = { ...row, id: '9007199254740992', title: '新增' }
  http.mockResolvedValueOnce({ list: [row, row], total: 53 })
    .mockResolvedValueOnce({ list: [row, next, { ...row, id: '3', title: '第三张' }], total: 53 })
  const host = mount()
  await vi.waitFor(() => expect(host.textContent).toContain('加载更多'))
  const more = host.querySelector<HTMLButtonElement>('.project-more')!
  more.focus()
  more.click()
  more.click()
  await vi.waitFor(() => expect(host.textContent).toContain('第三张'))
  expect(http.mock.calls.map(([req]) => req.params.pageNum)).toEqual([1, 2])
  expect([...host.querySelectorAll('.project-card-title')].map(el => el.textContent)).toEqual(['项目', '新增', '第三张'])
  expect(document.activeElement).toBe(host.querySelectorAll('a')[1])
})

it('跳过重复页后请求失败，只重试出错的页，尾页无新增时保留最后一张卡片的焦点', async () => {
  http.mockResolvedValueOnce({ list: [row], total: 101 })
    .mockResolvedValueOnce({ list: [row], total: 101 })
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce({ list: [row], total: 101 })
  const host = mount()
  await vi.waitFor(() => expect(host.textContent).toContain('加载更多'))
  const more = host.querySelector<HTMLButtonElement>('.project-more')!
  more.focus()
  more.click()
  await vi.waitFor(() => expect(host.textContent).toContain('加载失败'))
  host.querySelector<HTMLButtonElement>('.state-retry')!.click()
  await vi.waitFor(() => expect(document.activeElement).toBe(host.querySelector('a')))
  expect(host.querySelectorAll('a')).toHaveLength(1)
  expect(host.querySelector('button')).toBeNull()
  expect(http.mock.calls.map(([req]) => req.params.pageNum)).toEqual([1, 2, 3, 3])
})

it('连续无效页自动读取有上限，手动继续时从下一页开始，耗尽后才使用站内入口', async () => {
  http.mockImplementation(({ params: { pageNum } }) => Promise.resolve({
    list: [{ ...row, url: '//example.com' }], pageNum, pages: 4, total: 151,
  }))
  const host = mount()
  await vi.waitFor(() => expect(host.textContent).toContain('加载更多'))
  expect(http).toHaveBeenCalledTimes(3)
  expect(host.textContent).toContain('还有更多记录')
  expect(host.querySelector('a')).toBeNull()
  host.querySelector<HTMLButtonElement>('.project-more')!.click()
  await vi.waitFor(() => expect(host.textContent).toContain('本站博客'))
  expect(http.mock.calls.map(([req]) => req.params.pageNum)).toEqual([1, 2, 3, 4])
})

it('加载过程中已经移走焦点时保留访客的选择', async () => {
  let finish!: (page: unknown) => void
  http.mockResolvedValueOnce({ list: [row], total: 51 })
    .mockReturnValueOnce(new Promise(resolve => { finish = resolve }))
  const host = mount()
  await vi.waitFor(() => expect(host.textContent).toContain('加载更多'))
  const more = host.querySelector<HTMLButtonElement>('.project-more')!
  more.focus()
  more.click()
  await vi.waitFor(() => expect(host.textContent).toContain('正在加载'))
  const first = host.querySelector('a')!
  first.focus()
  finish({ list: [{ ...row, id: '2' }], total: 51 })
  await vi.waitFor(() => expect(host.querySelectorAll('a')).toHaveLength(2))
  expect(document.activeElement).toBe(first)
})

it('页码不符不当成空列表或重复展示，重试仍请求原页', async () => {
  http.mockResolvedValueOnce({ list: [], pageNum: 2, total: 0 })
    .mockResolvedValueOnce({ list: [row], pageNum: 1, total: 1 })
  const host = mount()
  await vi.waitFor(() => expect(host.textContent).toContain('加载失败'))
  expect(host.querySelector('a')).toBeNull()
  host.querySelector<HTMLButtonElement>('.state-retry')!.click()
  await vi.waitFor(() => expect(host.textContent).toContain('真实简介'))
  expect(http.mock.calls.map(([req]) => req.params.pageNum)).toEqual([1, 1])
})

it('缺少分页信息、非法页大小和总页数都不应当作空列表', async () => {
  for (const page of [{}, { total: 1, pageSize: 0 }, { pages: -1 }, { total: '0' }]) {
    http.mockResolvedValueOnce({ list: [], ...page })
    await expect(getAboutProjects('Learnings')).rejects.toThrow('响应格式错误')
  }
})

it('损坏的单条记录不影响同页其他链接，使用实际页大小推算总页数', async () => {
  http.mockResolvedValueOnce({ list: [
    null, { ...row, title: 1 }, { ...row, classify: [] }, { ...row, url: {} },
    { ...row, id: ' ' }, { ...row, id: Number.MAX_SAFE_INTEGER + 1 }, { ...row, introduction: 3 },
  ], total: 8, pageSize: 7 })
  const { list, hasMore } = await getAboutProjects('Programs')
  expect(list).toEqual([{ id: row.id, title: row.title, url: row.url, introduction: undefined }])
  expect(hasMore).toBe(true)
})

it('赞赏码只从对应的公开分区取图，首页过滤后继续查找', async () => {
  http.mockResolvedValueOnce({ list: [row], pages: 2 })
    .mockResolvedValueOnce({ list: [{ ...row, id: '3', classify: 'sponsorship', url: '/qr.png' }], pages: 2 })
  const { list } = await createProjectPager('sponsorship').load()
  expect(list.map(x => x.url)).toEqual(['/qr.png'])
  expect(http.mock.calls.map(([req]) => [req.params.classify, req.params.pageNum]))
    .toEqual([['sponsorship', 1], ['sponsorship', 2]])
})
it('站内链接和外链使用同一套地址校验', () => {
  expect(aboutLink(' /article?id=2 ')).toBe('/article?id=2')
  expect(aboutLink('https://example.com')).toBe('https://example.com/')
  for (const input of ['//example.com', '/\\example.com', 'mailto:x', 'https://a:b@example.com', 'javascript:bad', '']) {
    expect(aboutLink(input)).toBe('')
  }
})
