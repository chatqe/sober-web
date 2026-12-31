import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createApp, defineComponent, h, nextTick, type App } from 'vue'
import Edit from './Edit.vue'

const api = vi.hoisted(() => ({
  upload: vi.fn(), insert: vi.fn(), options: vi.fn(), matches: vi.fn(), error: vi.fn()
}))
vi.mock('vue-router', () => ({ useRoute: () => ({ query: {} }), useRouter: () => ({}) }))
vi.mock('@/stores', () => ({ useAuthStore: () => ({ snapshot: () => ({}), matches: api.matches }) }))
vi.mock('@/api/index.js', () => ({
  uploadApi: { uploadMedia: api.upload }, categoryApi: { getSortAndLabel: api.options },
  articleApi: {}, tagApi: {}
}))
vi.mock('element-plus', () => ({ ElMessage: { error: api.error }, ElMessageBox: {} }))
vi.mock('@/components/media/ImagePickerDialog.vue', () => ({ default: () => null }))
vi.mock('./markdownEditor', () => ({
  default: defineComponent({
    props: ['onUploadImg', 'modelValue'],
    emits: ['update:modelValue'],
    setup(props, { emit }) {
      return () => h('button', {
        class: 'test-editor',
        onClick: () => props.onUploadImg([new File([], 'a.png'), new File([], 'b.png')], api.insert),
        onInput: () => emit('update:modelValue', '正文')
      }, props.modelValue)
    }
  })
}))

let app: App
let host: HTMLElement
beforeEach(async () => {
  vi.resetAllMocks()
  api.matches.mockReturnValue(true)
  host = document.createElement('div')
  app = createApp(Edit)
  const passthrough = defineComponent({
    setup(_, { slots }) {
      return () => h('div', [slots.default?.(), slots.actions?.()])
    }
  })
  app.component('ProFormCard', passthrough)
  app.component('ElButton', defineComponent({
    setup(_, { slots }) { return () => h('button', slots.default?.()) }
  }))
  for (const name of ['ElForm', 'ElFormItem', 'ElTooltip']) app.component(name, passthrough)
  for (const name of ['ElInput', 'ElTag', 'ElSwitch', 'ElIcon', 'ElPopover', 'ElImage', 'ElImageViewer', 'ElDialog']) {
    app.component(name, () => null)
  }
  app.directive('loading', {})
})

afterEach(() => { app.unmount() })

async function editor() {
  app.mount(host)
  await vi.waitFor(() => expect(host.querySelector('.test-editor')).toBeTruthy())
  return host.querySelector<HTMLButtonElement>('.test-editor')!
}

it('分类选项晚到不会清空已输入的正文', async () => {
  let resolve!: (result: unknown) => void
  api.options.mockReturnValue(new Promise(done => { resolve = done }))
  const input = await editor()
  input.dispatchEvent(new Event('input'))
  resolve({ sorts: [], labels: [] })
  await nextTick()
  await nextTick()
  expect(input.textContent).toBe('正文')
})

it('多图按选择顺序插入，期间禁用保存', async () => {
  api.upload.mockResolvedValueOnce({ url: '/a.png' }).mockResolvedValueOnce({ url: '/b.png' })
  const input = await editor()
  input.click()
  await nextTick()
  expect(host.querySelectorAll('button:disabled')).toHaveLength(2)
  await vi.waitFor(() => expect(api.insert).toHaveBeenCalledWith(['/a.png', '/b.png']))
  expect(api.upload.mock.calls.map(([file, scope, scene]) => [file.name, scope, scene])).toEqual([
    ['a.png', 'admin', 'article-content'], ['b.png', 'admin', 'article-content']
  ])
  expect(host.querySelectorAll('button:disabled')).toHaveLength(0)
})

it('单张失败仍保留其他图片', async () => {
  api.upload.mockRejectedValueOnce(new Error('失败')).mockResolvedValueOnce({ url: '/b.png' })
  const input = await editor()
  input.click()
  await vi.waitFor(() => expect(api.insert).toHaveBeenCalledWith(['/b.png']))
  expect(api.error).toHaveBeenCalledTimes(1)
})

it('切换用户后停止批量上传，不回填旧地址', async () => {
  api.upload.mockResolvedValue({ url: '/a.png' })
  const input = await editor()
  input.click()
  api.matches.mockReturnValue(false)
  await nextTick()
  await nextTick()
  expect(api.upload).toHaveBeenCalledTimes(1)
  expect(api.insert).not.toHaveBeenCalled()
})
