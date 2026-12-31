import { afterEach, expect, it, vi } from 'vitest'
import { createApp, nextTick, type App } from 'vue'
import ContribHeatmap from './ContribHeatmap.vue'

const http = vi.hoisted(() => vi.fn())
vi.mock('@/api/client/responseHandler', () => ({ handleResponse: http }))
const firstWeek = (year: number) => ({
  login: 'demo', year, total: 22, weeks: [
    { date: `${year}-01-05`, counts: [0, 1, 5, 16, null, null, null] }
  ]
})
let app: App
function mount() {
  const host = document.createElement('div')
  app = createApp(ContribHeatmap)
  app.mount(host)
  return host
}
afterEach(() => {
  app.unmount()
  vi.restoreAllMocks()
  http.mockReset()
})

it('匿名请求日历，快速切年后只接受最近响应，点击日期显示详情', async () => {
  let finish!: (value: unknown) => void
  http.mockImplementationOnce(() => new Promise(resolve => { finish = resolve }))
    .mockImplementation(({ params }) => Promise.resolve(firstWeek(params.year)))
  const host = mount()
  const year = http.mock.calls[0][0].params.year
  expect(http).toHaveBeenCalledWith(expect.objectContaining({
    url: '/about/github/contributions', method: 'GET', params: { year }
  }), { authScope: 'anonymous' })
  host.querySelector<HTMLButtonElement>('[aria-label="上一年"]')!.click()
  await vi.waitFor(() => expect(host.textContent).toContain('22 contributions in ' + (year - 1)))
  finish(firstWeek(year))
  await nextTick()
  await nextTick()
  expect(host.textContent).toContain('22 contributions in ' + (year - 1))
  expect(host.querySelectorAll('.contrib-chart .unknown')).toHaveLength(3)
  expect(host.querySelectorAll('.contrib-legend i')).toHaveLength(5)
  host.querySelector<HTMLElement>('.contrib-chart .lv1')!.click()
  await nextTick()
  expect(host.textContent).toContain('1 次贡献')
})

it('区分不可用与零贡献，失败时仍能重试和切年', async () => {
  http.mockResolvedValueOnce(null).mockRejectedValueOnce(new Error('offline'))
    .mockImplementation(({ params }) => Promise.resolve({ ...firstWeek(params.year), total: 0 }))
  const host = mount()
  await vi.waitFor(() => expect(host.textContent).toContain('暂时无法'))
  expect(host.textContent).not.toContain('0 contributions')
  host.querySelector<HTMLButtonElement>('.state-retry')!.click()
  await vi.waitFor(() => expect(host.textContent).toContain('暂时无法'))
  host.querySelector<HTMLButtonElement>('[aria-label="上一年"]')!.click()
  await vi.waitFor(() => expect(host.textContent).toContain('0 contributions'))
})

it('异常日期和负计数回退到重试提示，不渲染失真的格子', async () => {
  http.mockImplementationOnce(({ params }) => Promise.resolve({
    ...firstWeek(params.year), weeks: [{ date: 'bad-date', counts: [0, 0, 0, 0, 0, 0, 0] }],
  })).mockImplementationOnce(({ params }) => Promise.resolve({
    ...firstWeek(params.year), weeks: [{ date: '2025-01-06', counts: [0, 0, -1, 0, 0, 0, 0] }],
  }))
  const host = mount()
  await vi.waitFor(() => expect(host.textContent).toContain('暂时无法'))
  host.querySelector<HTMLButtonElement>('.state-retry')!.click()
  await vi.waitFor(() => expect(host.textContent).toContain('暂时无法'))
  expect(http).toHaveBeenCalledTimes(2)
  expect(host.querySelector('.contrib-chart')).toBeNull()
})

it('窄屏下让最后一个已知日期留在右侧，左边保留以往记录', async () => {
  vi.spyOn(HTMLElement.prototype, 'offsetLeft', 'get').mockReturnValue(390)
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(10)
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(280)
  http.mockImplementation(({ params }) => Promise.resolve(firstWeek(params.year)))
  const host = mount()
  await vi.waitFor(() => expect(host.querySelector('.contrib-scroll')?.scrollLeft).toBe(120))
})
