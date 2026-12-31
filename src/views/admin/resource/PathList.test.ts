import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createApp, defineComponent, h, nextTick, type App } from 'vue'
import PathList from './PathList.vue'

const api = vi.hoisted(() => ({
  list: vi.fn(), save: vi.fn(), update: vi.fn(), warning: vi.fn(), success: vi.fn(),
}))
vi.mock('@/api/modules/resource', () => ({
  listResourcePath: api.list, saveResourcePath: api.save, updateResourcePath: api.update,
}))
vi.mock('element-plus', () => ({ ElMessage: { warning: api.warning, success: api.success }, ElMessageBox: {} }))

const row = {
  id: '9007199254740997', title: '我的歌单', type: 'funny', status: true,
  url: 'https://y.qq.com/n/ryqq/playlist/9007199254740999',
}

let app: App
let host: HTMLElement
const button = (label: string) => Array.from(host.querySelectorAll('button')).find(b => b.textContent === label)!
const field = (label: string) => host.querySelector<HTMLInputElement>(`[data-field="${label}"] input`)!
async function fill(label: string, value: string) {
  field(label).value = value
  field(label).dispatchEvent(new Event('input'))
  await nextTick()
}

beforeEach(() => {
  vi.resetAllMocks()
  api.list.mockImplementation(async () => ({ list: [{ ...row }], total: 1 }))
  host = document.body.appendChild(document.createElement('div'))
  app = createApp(PathList)
  const group = defineComponent({
    inheritAttrs: false,
    setup(_, { slots }) { return () => h('div', [slots.actions?.(), slots.default?.()]) },
  })
  app.component('ProTable', group)
  app.component('ElForm', group)
  app.component('ElDialog', defineComponent({
    props: ['modelValue'], inheritAttrs: false,
    setup(props, { slots }) {
      return () => props.modelValue ? h('section', [slots.default?.(), slots.footer?.()]) : null
    },
  }))
  app.component('ElFormItem', defineComponent({
    props: ['label'],
    setup(props, { slots }) { return () => h('div', { 'data-field': props.label }, slots.default?.()) },
  }))
  app.component('ElButton', defineComponent({
    setup(_, { slots }) { return () => h('button', slots.default?.()) },
  }))
  const input = defineComponent({
    inheritAttrs: false, props: ['modelValue'], emits: ['update:modelValue', 'change'],
    setup(props, { emit }) {
      function change(value: string | boolean) {
        emit('update:modelValue', value)
        emit('change', value)
      }
      return () => typeof props.modelValue === 'boolean'
        ? h('input', { type: 'checkbox', checked: props.modelValue, onChange: () => change(!props.modelValue) })
        : h('input', { value: props.modelValue, onInput: (e: Event) => change((e.target as HTMLInputElement).value) })
    },
  })
  for (const name of ['ElInput', 'ElSwitch', 'ElSelect']) app.component(name, input)
  // 只渲染首行的操作和状态插槽。
  let first: typeof row
  app.component('ElTable', defineComponent({
    props: ['data'], inheritAttrs: false,
    setup(props, { slots }) {
      return () => {
        first = props.data[0]
        return first ? h('div', { class: 'row' }, slots.default?.()) : null
      }
    },
  }))
  app.component('ElTableColumn', defineComponent({
    props: ['label'], inheritAttrs: false,
    setup(props, { slots }) {
      return () => ['操作', '状态'].includes(props.label) ? slots.default?.({ row: first }) : null
    },
  }))
  app.component('TableActions', defineComponent({
    props: ['items'],
    setup(props) { return () => h('button', { onClick: props.items[0].onClick }, '编辑') },
  }))
  for (const name of ['ElTag', 'ElOption', 'ElIcon', 'TableThumb', 'UploadPicture']) app.component(name, () => null)
})
afterEach(() => { app.unmount(); host.remove() })

it('新增音乐默认不公开，校验平台并去掉分享参数，重复点击只提交一次', async () => {
  app.mount(host)
  button('新增资源路径').click()
  await nextTick()
  await fill('类型', 'funny')
  expect(field('公开').checked).toBe(false)
  await fill('标题', '  通勤  ')
  await fill('歌单 ID', row.url)
  button('提交').click()
  expect(api.warning).toHaveBeenCalledWith(expect.stringContaining('网易云音乐'))
  expect(api.save).not.toHaveBeenCalled()
  await fill('歌单 ID', 'https://music.163.com/#/playlist?id=555&userid=777')
  button('提交').click()
  button('提交').click()
  expect(api.save).toHaveBeenCalledTimes(1)
  expect(api.save).toHaveBeenCalledWith(expect.objectContaining({
    title: '通勤', status: false, type: 'funny', url: 'https://music.163.com/playlist?id=555',
  }))
  await vi.waitFor(() => expect(host.querySelector('section')).toBeNull())
  expect(api.list).toHaveBeenCalledTimes(2)
})

it('编辑回显平台和完整长 ID，切换来源清空旧值，提交失败保留草稿和公开状态', async () => {
  api.update.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(undefined)
  app.mount(host)
  await vi.waitFor(() => expect(button('编辑')).toBeTruthy())
  button('编辑').click()
  await nextTick()
  expect(field('来源').value).toBe('qq')
  expect(field('歌单 ID').value).toBe('9007199254740999')
  expect(field('公开').checked).toBe(true)
  await fill('来源', 'spotify')
  expect(field('歌单 ID').value).toBe('')
  await fill('歌单 ID', '0123456789abcdefghijAB')
  field('公开').click()
  button('提交').click()
  await nextTick()
  expect(api.success).not.toHaveBeenCalled()
  expect(field('歌单 ID').value).toBe('0123456789abcdefghijAB')
  expect(field('公开').checked).toBe(false)
  button('提交').click()
  await vi.waitFor(() => expect(host.querySelector('section')).toBeNull())
  expect(api.update).toHaveBeenCalledTimes(2)
  expect(api.update).toHaveBeenLastCalledWith(expect.objectContaining({
    id: row.id, status: false, url: 'https://open.spotify.com/playlist/0123456789abcdefghijAB',
  }))
  expect(api.save).not.toHaveBeenCalled()
})

it('列表读取失败可重试，行开关更新失败还原公开状态', async () => {
  api.list.mockRejectedValueOnce(new Error('offline'))
  api.update.mockRejectedValueOnce(new Error('offline'))
  app.mount(host)
  await vi.waitFor(() => expect(button('重试')).toBeTruthy())
  button('重试').click()
  const toggle = () => host.querySelector<HTMLInputElement>('.row input')!
  await vi.waitFor(() => expect(toggle()?.checked).toBe(true))
  toggle().click()
  expect(api.update).toHaveBeenCalledWith(expect.objectContaining({ id: row.id, status: false }))
  await vi.waitFor(() => expect(toggle().checked).toBe(true))
  expect(api.success).not.toHaveBeenCalled()
})
