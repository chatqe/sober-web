import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createApp, defineComponent, h, nextTick, reactive, type App } from 'vue'
import Timeline from './index.vue'

const api = vi.hoisted(() => ({ timeline: vi.fn(), mine: vi.fn(), owner: vi.fn() }))
const auth = reactive({ webIsBoss: true })
const user = reactive({ currentUser: { id: '1' } })
vi.mock('@/stores', () => ({ useUserStore: () => user, useAuthStore: () => auth, useUiStore: () => ({}) }))
vi.mock('@/api/modules/moment', () => ({ getTimeline: api.timeline, getMyTimeline: api.mine }))
vi.mock('@/api/modules/portal', () => ({ getPortalOwner: api.owner }))
vi.mock('element-plus', () => ({ ElMessage: {} }))
vi.mock('@/components/base/ProPage.vue', () => ({ default: () => null }))
vi.mock('./MomentCard.vue', () => ({
  default: defineComponent({
    props: ['moment'],
    setup(props) { return () => h('div', props.moment.contentSummary) },
  }),
}))

let app: App
let host: HTMLElement
const page = (text: string) => ({ list: [{ id: '1', contentSummary: text }], total: 1 })
beforeEach(() => {
  vi.resetAllMocks()
  auth.webIsBoss = true
  user.currentUser.id = '1'
  host = document.createElement('div')
  app = createApp(Timeline)
  app.provide('$constant', {})
  for (const name of ['ElIcon', 'ElButton', 'ElDialog', 'ElAvatar', 'ElInput', 'ElRadioGroup', 'ElRadio']) {
    app.component(name, () => null)
  }
})
afterEach(() => { app.unmount() })

it('退出后只加载一次公开动态，较晚返回的个人列表不能覆盖公开内容', async () => {
  let finish!: (value: unknown) => void
  api.timeline.mockResolvedValue(page('公开内容'))
  api.mine.mockImplementation(() => new Promise(resolve => { finish = resolve }))
  app.mount(host)
  await vi.waitFor(() => expect(host.textContent).toContain('公开内容'))
  host.querySelector<HTMLElement>('.tab-item:last-child')!.click()
  expect(api.mine).toHaveBeenCalledOnce()
  auth.webIsBoss = false
  user.currentUser.id = ''
  await vi.waitFor(() => expect(host.querySelectorAll('.tab-item')).toHaveLength(1))
  expect(api.timeline).toHaveBeenCalledTimes(2)
  finish(page('私密内容'))
  await nextTick()
  await nextTick()
  expect(host.textContent).toContain('公开内容')
  expect(host.textContent).not.toContain('私密内容')
})

it('加载失败可以重试，切到我的动态后不显示上一页', async () => {
  api.timeline.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(page('公开内容'))
  api.mine.mockResolvedValue(page('个人内容'))
  app.mount(host)
  await vi.waitFor(() => expect(host.textContent).toContain('重试'))
  host.querySelector<HTMLButtonElement>('.state-retry')!.click()
  await vi.waitFor(() => expect(host.textContent).toContain('公开内容'))
  host.querySelector<HTMLElement>('.tab-item:last-child')!.click()
  await vi.waitFor(() => expect(host.textContent).toContain('个人内容'))
  expect(host.textContent).not.toContain('公开内容')
  expect(api.mine).toHaveBeenCalledWith({ pageNum: 1, pageSize: 10 })
})
