import { afterEach, expect, it, vi } from 'vitest'
import { createApp, type App } from 'vue'
import ProjectGroup from './ProjectGroup.vue'
import { aboutLink } from '@/utils/aboutResources'
import { getAboutProjects } from '@/api/modules/about'

const http = vi.hoisted(() => vi.fn())
vi.mock('@/api/client/responseHandler', () => ({ handleResponse: http }))
const row = {
  id: '9007199254740993', title: '项目', type: 'about', status: true,
  classify: 'Programs', introduction: '真实简介', url: 'https://example.com/project',
}
let app: App | undefined
function mount() {
  const host = document.createElement('div')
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
  host.querySelector<HTMLButtonElement>('.state-retry')!.click()
  await vi.waitFor(() => expect(host.textContent).toContain('本站博客'))
  expect(host.querySelector('a')?.getAttribute('href')).toBe('/')
  expect(host.textContent).toContain('站内入口')
})

it('追加页失败保留已加载卡片，重试不跳页', async () => {
  http.mockResolvedValueOnce({ list: [row], total: 51 }).mockResolvedValueOnce(null)
    .mockResolvedValueOnce({ list: [{ ...row, id: '51' }], total: 51 })
  const host = mount()
  await vi.waitFor(() => expect(host.textContent).toContain('加载更多'))
  host.querySelector<HTMLButtonElement>('.project-more')!.click()
  await vi.waitFor(() => expect(host.textContent).toContain('加载失败'))
  expect(host.querySelectorAll('a')).toHaveLength(1)
  host.querySelector<HTMLButtonElement>('.state-retry')!.click()
  await vi.waitFor(() => expect(host.querySelectorAll('a')).toHaveLength(2))
  expect(http.mock.calls.map(([req]) => req.params.pageNum)).toEqual([1, 2, 2])
})

it('赞赏码只从对应的公开分区取图', async () => {
  http.mockResolvedValue({ list: [row, { ...row, id: '3', classify: 'sponsorship', url: '/qr.png' }], total: 2 })
  const { list } = await getAboutProjects('sponsorship')
  expect(list.map(x => x.url)).toEqual(['/qr.png'])
})
it('站内链接和外链使用同一套地址校验', () => {
  expect(aboutLink(' /article?id=2 ')).toBe('/article?id=2')
  expect(aboutLink('https://example.com')).toBe('https://example.com/')
  for (const input of ['//example.com', '/\\example.com', 'mailto:x', 'https://a:b@example.com', 'javascript:bad', '']) {
    expect(aboutLink(input)).toBe('')
  }
})
