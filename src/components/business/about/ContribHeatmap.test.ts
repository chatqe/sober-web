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

function workerCalendar(year: number) {
  const date = (day: string) => year + '-01-' + day
  return {
    login: 'demo', year, total: 12, syncedAt: date('09') + 'T01:04:00Z',
    weeks: [{ date: date('05'), counts: [3, 6, 0, 1, 2, null, null] }],
    repositories: [
      { alias: 'frontend', days: { [date('05')]: { feat: 2, fix: 1 }, [date('06')]: { feat: 1 }, [date('09')]: { fix: 2 } } },
      { alias: 'backend', days: { [date('06')]: { fix: 2, feat: 3 }, [date('08')]: { docs: 1 } } },
    ],
  }
}

it('切换仓库和类型在本地重算统计，悬停展示单日明细，切年重置筛选', async () => {
  http.mockImplementation(({ params }) => Promise.resolve(workerCalendar(params.year)))
  const host = mount()
  const stats = () => Array.from(host.querySelectorAll('.stats strong'), el => el.textContent)
  const press = async (group: string, label: string) => {
    const match = Array.from(host.querySelectorAll<HTMLButtonElement>(group + ' button'))
      .find(btn => btn.textContent?.includes(label))
    expect(match).toBeTruthy()
    match!.click()
    await nextTick()
  }
  await vi.waitFor(() => expect(stats()).toEqual(['12', '4', '2']))
  expect(host.textContent).toContain('09:04')
  expect(host.querySelector('a')?.getAttribute('href')).toBe('https://github.com/demo')
  const day = host.querySelector<HTMLButtonElement>('[data-date$="-01-06"]')!
  day.dispatchEvent(new MouseEvent('mouseenter'))
  await nextTick()
  expect(host.querySelector('.day-detail')?.textContent).toContain('前端 1 · 后端 5')
  await press('.repo-picker', '前端')
  expect(stats()).toEqual(['6', '3', '2'])
  expect(host.querySelector('.day-detail')?.textContent).not.toContain('后端')
  await press('.types', '修复')
  expect(stats()).toEqual(['3', '2', '1'])
  expect(day.classList.contains('lv0')).toBe(true)
  await press('.types', '全部类型')
  expect(stats()).toEqual(['6', '3', '2'])
  await press('.repo-picker', '后端')
  expect(stats()).toEqual(['6', '2', '1'])
  expect(http).toHaveBeenCalledTimes(1)
  host.querySelector<HTMLButtonElement>('[aria-label="上一年"]')!.click()
  await vi.waitFor(() => expect(stats()).toEqual(['12', '4', '2']))
  expect(http).toHaveBeenCalledTimes(2)
})

function withGit(year: number, contributed = 2) {
  const data = workerCalendar(year)
  const [front, back] = data.repositories
  return {
    ...data,
    repositories: [
      { ...front, gitDays: { [year + '-01-05']: { feat: contributed } } },
      { ...back, gitDays: { [year + '-01-06']: { fix: 1 } } },
    ],
  }
}

it('Git 补录是合计的子集，仓库、类型和单日明细都按所选范围区分来源', async () => {
  http.mockImplementation(({ params }) => Promise.resolve(withGit(params.year)))
  const host = mount()
  const info = () => host.querySelector('.sync-info')?.textContent
  await vi.waitFor(() => expect(host.querySelector('.stats strong')?.textContent).toBe('12'))
  expect(info()).toContain('GitHub 同步 9 次')
  expect(info()).toContain('Git 历史补录 3 次')
  host.querySelector<HTMLButtonElement>('[data-date$="-01-05"]')!.click()
  await nextTick()
  expect(host.querySelector('.day-detail')?.textContent).toContain('Git 补录 2')
  host.querySelectorAll<HTMLButtonElement>('.repo-picker button')[1].click()
  await nextTick()
  expect(info()).toContain('Git 历史补录 2 次')
  host.querySelector<HTMLButtonElement>('.types [title^="修复"]')!.click()
  await nextTick()
  expect(info()).toContain('GitHub 同步 3 次')
  expect(info()).toContain('Git 历史补录 0 次')
  expect(http).toHaveBeenCalledTimes(1)
})

it('拒绝大于当天同类提交数或出现在其他日期的补录', async () => {
  http.mockImplementationOnce(({ params }) => Promise.resolve(withGit(params.year, 3)))
    .mockImplementationOnce(({ params }) => {
      const data = withGit(params.year)
      data.repositories[0].gitDays = { [params.year + '-01-12']: { feat: 1 } }
      return Promise.resolve(data)
    })
  const host = mount()
  await vi.waitFor(() => expect(host.textContent).toContain('暂时无法'))
  host.querySelector<HTMLButtonElement>('.state-retry')!.click()
  await vi.waitFor(() => expect(host.textContent).toContain('暂时无法'))
  expect(http).toHaveBeenCalledTimes(2)
  expect(host.querySelector('.contrib-chart')).toBeNull()
})

function noCommits(year: number) {
  return {
    ...workerCalendar(year), total: 0, repositories: [{ alias: '', days: {} }],
    weeks: [{ date: year + '-01-05', counts: [0, 0, 0, 0, 0, null, null] }],
  }
}

it('合并展示不暴露仓库选择器，零数据保留日历，未同步日期不可点击', async () => {
  http.mockImplementation(({ params }) => Promise.resolve(noCommits(params.year)))
  const host = mount()
  await vi.waitFor(() => expect(host.textContent).toContain('默认分支未匹配到 @demo 的提交'))
  const details = host.querySelector<HTMLDetailsElement>('.zero-summary details')!
  expect(details.open).toBe(false)
  details.querySelector('summary')!.click()
  expect(details.open).toBe(true)
  expect(details.textContent).toContain('未关联邮箱')
  expect(host.querySelector('.repo-picker')).toBeNull()
  expect(host.querySelector('.distribution')).toBeNull()
  expect(host.querySelectorAll('.contrib-chart button:disabled')).toHaveLength(2)
  expect(host.querySelectorAll('.contrib-chart button[tabindex="0"]')).toHaveLength(1)
})

it('首次进入在当年为零时展示最近有提交的同一账号年份，用户仍可明确选回当年', async () => {
  http.mockImplementationOnce(({ params }) => Promise.resolve(noCommits(params.year)))
    .mockResolvedValueOnce(null)
    .mockImplementationOnce(({ params }) => Promise.resolve(workerCalendar(params.year)))
    .mockImplementation(({ params }) => Promise.resolve(noCommits(params.year)))
  const host = mount()
  const current = http.mock.calls[0][0].params.year
  await vi.waitFor(() => expect(host.querySelector('.stats strong')?.textContent).toBe('12'))
  expect(host.querySelector('.year-picker span')?.textContent).toBe(String(current - 2))
  expect(host.querySelector('.year-note')?.textContent).toContain(current + ' 年默认分支未匹配到 @demo 的提交')
  host.querySelector<HTMLButtonElement>('.year-note button')!.click()
  await vi.waitFor(() => expect(host.querySelector('.stats strong')?.textContent).toBe('0'))
  expect(host.querySelector('.year-picker span')?.textContent).toBe(String(current))
  expect(host.querySelector('.year-note')).toBeNull()
  expect(http.mock.calls.map(([req]) => req.params.year)).toEqual([current, current - 1, current - 2, current])
})

it('历史年份账号不符或读取失败时保留当年的有效零值', async () => {
  http.mockImplementationOnce(({ params }) => Promise.resolve(noCommits(params.year)))
    .mockImplementationOnce(({ params }) => Promise.resolve({ ...workerCalendar(params.year), login: 'other' }))
    .mockRejectedValueOnce(new Error('offline'))
  const host = mount()
  await vi.waitFor(() => expect(host.querySelector('.stats strong')?.textContent).toBe('0'))
  expect(host.querySelector('.year-picker span')?.textContent).toBe(String(http.mock.calls[0][0].params.year))
  expect(host.querySelector('.identity a')?.textContent).toContain('@demo')
})

it('历史快照迟到时不覆盖用户主动选定的年份', async () => {
  let finish!: (value: unknown) => void
  http.mockImplementationOnce(({ params }) => Promise.resolve(noCommits(params.year)))
    .mockImplementationOnce(() => new Promise(resolve => { finish = resolve }))
    .mockImplementation(({ params }) => Promise.resolve(noCommits(params.year)))
  const host = mount()
  await vi.waitFor(() => expect(http).toHaveBeenCalledTimes(2))
  host.querySelector<HTMLButtonElement>('[aria-label="上一年"]')!.click()
  await vi.waitFor(() => expect(http).toHaveBeenCalledTimes(3))
  finish(workerCalendar(http.mock.calls[1][0].params.year))
  await nextTick()
  await vi.waitFor(() => expect(host.querySelector('.stats strong')?.textContent).toBe('0'))
  expect(host.querySelector('.year-note')).toBeNull()
})

it('仓库合计与日历不一致时拒绝数据，重试后恢复', async () => {
  http.mockImplementationOnce(({ params }) => Promise.resolve({
    ...workerCalendar(params.year), repositories: [{ alias: 'frontend', days: {} }],
  })).mockImplementation(({ params }) => Promise.resolve(workerCalendar(params.year)))
  const host = mount()
  await vi.waitFor(() => expect(host.textContent).toContain('暂时无法'))
  host.querySelector<HTMLButtonElement>('.state-retry')!.click()
  await vi.waitFor(() => expect(host.textContent).toContain('代码提交'))
})
