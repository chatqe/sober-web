import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createApp, defineComponent, h, nextTick, watch, type App } from 'vue'
import ReviewPanel from './ReviewPanel.vue'

const api = vi.hoisted(() => ({
  reports: vi.fn(), messages: vi.fn(), push: vi.fn(), refresh: vi.fn(), route: { fullPath: '' },
}))
vi.mock('vue-router', () => ({ useRoute: () => api.route, useRouter: () => ({ push: api.push }) }))
vi.mock('@/stores', () => ({ useUiStore: () => ({ refreshContent: api.refresh }) }))
vi.mock('@/api/modules/comment', () => ({ bossCommentList: api.reports }))
vi.mock('@/api/modules/message', () => ({ messageApi: { adminList: api.messages } }))

let app: App
let host: HTMLElement
const count = (index: number) => host.querySelectorAll('.review-list strong')[index]?.textContent
const click = (selector: string) => host.querySelector<HTMLButtonElement>(selector)!.click()
beforeEach(() => {
  vi.resetAllMocks()
  api.route.fullPath = '/admin/main'
  api.reports.mockResolvedValue({ total: 9 })
  api.messages.mockResolvedValue({ total: 0 })
  app = createApp(ReviewPanel)
  app.component('ElDialog', defineComponent({
    props: { modelValue: Boolean }, emits: ['open', 'close'],
    setup(props, { emit, slots }) {
      watch(() => props.modelValue, shown => emit(shown ? 'open' : 'close'))
      return () => props.modelValue ? h('section', [slots.default?.(), slots.footer?.()]) : null
    },
  }))
  app.component('ElIcon', () => null)
  app.component('ElButton', defineComponent({ setup: (_, { slots }) => () => h('button', slots.default?.()) }))
  host = document.createElement('div')
  app.mount(host)
})
afterEach(() => app.unmount())

it('仅打开面板才取数，项目数量与跳转筛选一致，关闭后再次打开重新拉取', async () => {
  expect(api.reports).not.toHaveBeenCalled()
  expect(api.messages).not.toHaveBeenCalled()
  click('.review-trigger')
  await vi.waitFor(() => expect(count(0)).toBe('9 条'))
  expect(count(1)).toBe('0 条')
  expect(api.reports).toHaveBeenCalledWith({ current: 1, size: 1, reportedOnly: true })
  expect(api.messages).toHaveBeenCalledWith({ pageNum: 1, pageSize: 1, status: 2 })
  click('.review-list button')
  await nextTick()
  expect(api.push).toHaveBeenCalledWith('/admin/comment/list?reportedOnly=1')
  expect(host.querySelector('.review-list')).toBeNull()
  api.reports.mockResolvedValue({ total: 2 })
  click('.review-trigger')
  await vi.waitFor(() => expect(count(0)).toBe('2 条'))
  click('.review-list button:last-child')
  expect(api.push).toHaveBeenCalledWith('/admin/message/list?status=2')
})

it('单项读取异常保持另一项真实计数，刷新后恢复，当前页面重复点击可重新筛选', async () => {
  api.messages.mockRejectedValueOnce(new Error('offline')).mockResolvedValue({ total: 3 })
  api.route.fullPath = '/admin/message/list?status=2'
  click('.review-trigger')
  await vi.waitFor(() => expect(count(1)).toBe('读取失败'))
  expect(count(0)).toBe('9 条')
  click('section > button')
  await vi.waitFor(() => expect(count(1)).toBe('3 条'))
  click('.review-list button:last-child')
  expect(api.refresh).toHaveBeenCalledOnce()
  expect(api.push).not.toHaveBeenCalled()
})

it('重新打开时忽略上次迟到的响应', async () => {
  let finish!: (value: unknown) => void
  api.reports.mockImplementationOnce(() => new Promise(resolve => { finish = resolve }))
  click('.review-trigger')
  await nextTick()
  click('.review-list button')
  await nextTick()
  click('.review-trigger')
  await vi.waitFor(() => expect(count(0)).toBe('9 条'))
  finish({ total: 199 })
  await nextTick()
  await nextTick()
  expect(host.textContent).not.toContain('199 条')
})
