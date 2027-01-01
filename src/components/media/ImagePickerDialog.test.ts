import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createApp, defineComponent, h, nextTick, type App } from 'vue'
import ImagePickerDialog from './ImagePickerDialog.vue'

const api = vi.hoisted(() => ({ mine: vi.fn(), library: vi.fn(), warn: vi.fn() }))
vi.mock('@/api/modules', () => ({ fileApi: { listMyFiles: api.mine, listFiles: api.library } }))
vi.mock('@/api/index.js', () => ({ uploadApi: {} }))
vi.mock('element-plus', () => ({ ElMessage: { warning: api.warn } }))

let app: App
let host: HTMLElement
const confirm = vi.fn()
const many = vi.fn()
const row = (id: string) => ({ id, storagePath: '/' + id + '.jpg', mimeType: 'image/jpeg', status: 1 })
const cards = () => host.querySelectorAll<HTMLButtonElement>('.pic-card')
const footer = () => host.querySelector<HTMLButtonElement>('.picker-footer button:last-child')!
function mount(props: Record<string, unknown>) {
  app = createApp(ImagePickerDialog, { ...props, modelValue: true, onConfirm: confirm, onConfirmMany: many })
  app.provide('$constant', {})
  app.directive('loading', {})
  app.component('ElDialog', defineComponent({ setup: (_, { slots }) =>
    () => h('section', [slots.default?.(), slots.footer?.()]) }))
  app.component('ElButton', defineComponent({ setup: (_, { slots }) =>
    () => h('button', slots.default?.()) }))
  app.component('ElPagination', defineComponent({
    setup: (_, { emit }) => () => h('button', {
      onClick: () => { emit('update:currentPage', 2); emit('currentChange', 2) },
    }, '下一页'),
  }))
  for (const name of ['ElImage', 'ElIcon', 'ElEmpty', 'ElSelect', 'ElOption', 'ElUpload', 'ElTooltip', 'ElInput']) {
    app.component(name, () => null)
  }
  app.mount(host)
}

beforeEach(() => {
  vi.resetAllMocks()
  host = document.createElement('div')
})
afterEach(() => { app.unmount() })

it('默认保留封面和头像的单选回调与原始 URL', async () => {
  api.library.mockResolvedValue({ list: [row('1'), row('2')], total: 2 })
  mount({})
  await vi.waitFor(() => expect(cards()).toHaveLength(2))
  cards()[0]!.click()
  cards()[1]!.click()
  await nextTick()
  footer().click()
  expect(confirm).toHaveBeenCalledWith(row('2'), '/2.jpg')
  expect(many).not.toHaveBeenCalled()
  expect(api.mine).not.toHaveBeenCalled()
})

it('我的图库多选保留跨页顺序，禁用已有项并限制剩余数量', async () => {
  api.mine.mockResolvedValueOnce({ list: [row('1'), row('2'), { ...row('5'), status: 0 }], total: 30 })
    .mockResolvedValueOnce({ list: [row('3'), row('4')], total: 30 })
  mount({ source: 'mine', scope: 'web', multipleLimit: 2, excludedIds: ['1'] })
  await vi.waitFor(() => expect(cards()).toHaveLength(2))
  expect(cards()[0]!.disabled).toBe(true)
  cards()[1]!.click()
  host.querySelector<HTMLButtonElement>('.pager button')!.click()
  await vi.waitFor(() => expect(cards()[0]!.textContent).toContain('/3.jpg'))
  cards()[1]!.click()
  cards()[0]!.click()
  await nextTick()
  expect(api.warn).toHaveBeenCalledOnce()
  footer().click()
  expect(many).toHaveBeenCalledWith([row('2'), row('4')])
  expect(confirm).not.toHaveBeenCalled()
  expect(api.library).not.toHaveBeenCalled()
})
