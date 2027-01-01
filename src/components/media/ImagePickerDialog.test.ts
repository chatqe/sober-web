import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createApp, defineComponent, h, nextTick, type App } from 'vue'
import ImagePickerDialog from './ImagePickerDialog.vue'

const api = vi.hoisted(() => ({
  mine: vi.fn(), library: vi.fn(), warn: vi.fn(), upload: vi.fn(), config: vi.fn(), matches: vi.fn(),
}))
vi.mock('@/api/modules', () => ({ fileApi: { listMyFiles: api.mine, listFiles: api.library } }))
vi.mock('@/api/modules/upload', () => ({ getUploadConfig: api.config, uploadMedia: api.upload }))
vi.mock('@/stores/modules/auth', () => ({ useAuthStore: () => ({
  snapshot: (scope: string) => ({ scope, generation: 1 }), matches: api.matches,
}) }))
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
  app.component('ElInput', defineComponent({
    props: ['modelValue'],
    setup: (props, { emit }) => () => h('input', {
      value: props.modelValue, onInput: (e: Event) => emit('update:modelValue', (e.target as HTMLInputElement).value),
    }),
  }))
  for (const name of ['ElImage', 'ElIcon', 'ElEmpty', 'ElSelect', 'ElOption']) {
    app.component(name, () => null)
  }
  app.mount(host)
}

beforeEach(() => {
  vi.resetAllMocks()
  api.matches.mockReturnValue(true)
  api.config.mockResolvedValue({ storeType: 'cfbed', uploadUrl: 'upload', downloadUrl: 'cdn' })
  api.upload.mockResolvedValue({ registered: true, snapshot: { generation: 1 } })
  api.library.mockResolvedValue({ list: [], total: 0 })
  api.mine.mockResolvedValue({ list: [], total: 0 })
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
  expect(host.querySelector('input[type="file"]')).toBeNull()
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

const photo = (name: string, size = 3, type = 'image/jpeg') =>
  new File([new Uint8Array(size)], name, { type })

function choose(files: File[], multiple = true) {
  const input = host.querySelector<HTMLInputElement>(multiple ? 'input[multiple]' : 'input[type="file"]:not([multiple])')!
  Object.defineProperty(input, 'files', { configurable: true, value: files })
  input.dispatchEvent(new Event('change'))
}

function nameFile() {
  const input = host.querySelector<HTMLInputElement>('.name-input')!
  input.value = '  个人图片  '
  input.dispatchEvent(new Event('input'))
}

it('批量按选择顺序上传并保留原名，一批只刷新一次，失败单独重试', async () => {
  let finish!: (value: unknown) => void
  api.upload.mockImplementationOnce(() => new Promise(resolve => { finish = resolve }))
    .mockRejectedValueOnce(new Error('offline'))
  mount({ scene: 'article-cover', uploadPrefix: 'article-cover' })
  nameFile()
  const files = [photo('a.jpg'), photo('b.jpg'), photo('c.jpg')]
  choose(files)
  await vi.waitFor(() => expect(api.upload).toHaveBeenCalledTimes(1))
  expect(host.querySelector<HTMLButtonElement>('.batch-trigger')?.disabled).toBe(true)
  expect(host.textContent).toContain('正在处理 1 / 3')
  choose(files)
  finish({ registered: true, snapshot: { generation: 1 } })
  await vi.waitFor(() => expect(host.textContent).toContain('已入库 2 / 3'))
  expect(api.upload.mock.calls.map(([file]) => file.name)).toEqual(['a.jpg', 'b.jpg', 'c.jpg'])
  expect(api.upload.mock.calls.every(args => args[6].fileName === undefined)).toBe(true)
  expect(api.library).toHaveBeenCalledTimes(2)
  expect(host.textContent).toContain('b.jpg · 上传失败')
  host.querySelector<HTMLButtonElement>('.upload-problems button')!.click()
  await vi.waitFor(() => expect(host.textContent).toContain('已入库 3 / 3'))
  expect(api.upload).toHaveBeenCalledTimes(4)
  expect(api.upload.mock.lastCall?.[0]).toBe(files[1])
  expect(api.library).toHaveBeenCalledTimes(3)
  expect(confirm).not.toHaveBeenCalled()
})

it('单张头像遵循当前存储配置和目标分类，保留单张展示名', async () => {
  mount({ scene: 'avatar', uploadPrefix: 'avatar', scope: 'web', source: 'mine' })
  nameFile()
  const image = photo('cover.jpg')
  choose([image], false)
  await vi.waitFor(() => expect(api.upload).toHaveBeenCalledWith(
    image, 'web', 'avatar', 'cfbed', 'upload', 'cdn', { fileName: '个人图片' },
  ))
  expect(api.mine).toHaveBeenLastCalledWith(expect.objectContaining({ current: 1, scene: 'avatar' }))
})

it('未选类型不发请求，禁用上传', () => {
  mount({})
  expect(host.querySelector<HTMLButtonElement>('.batch-trigger')?.disabled).toBe(true)
  choose([photo('a.jpg')])
  expect(api.config).not.toHaveBeenCalled()
})

it('图库请求失败或响应异常可重试，不把故障当作空列表', async () => {
  api.library.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({})
    .mockResolvedValueOnce({ list: [row('3')], total: 1 })
  mount({ scene: 'article-cover' })
  await vi.waitFor(() => expect(host.textContent).toContain('图库加载失败'))
  host.querySelector<HTMLButtonElement>('.state-retry')!.click()
  await nextTick()
  await vi.waitFor(() => expect(host.textContent).toContain('图库加载失败'))
  host.querySelector<HTMLButtonElement>('.state-retry')!.click()
  await vi.waitFor(() => expect(cards()).toHaveLength(1))
})

it('逐张校验格式和双重大小上限，未登记的文件不能当作入库成功', async () => {
  api.config.mockResolvedValue({ storeType: 'qiniu', fsizeLimit: 1024 })
  api.upload.mockResolvedValue({ registered: false, snapshot: { generation: 1 } })
  mount({ scene: 'avatar', uploadPrefix: 'avatar', maxSize: 1 })
  choose([photo('empty.png', 0), photo('clip.mp4', 3, 'video/mp4'), photo('big.jpg', 1048577),
    photo('limit.jpg', 1025), photo('valid.jpg')])
  await vi.waitFor(() => expect(host.textContent).toContain('已入库 0 / 5'))
  expect(api.upload).toHaveBeenCalledOnce()
  expect(host.textContent).toContain('文件为空')
  expect(host.textContent).toContain('不支持的图片格式')
  expect(host.textContent).toContain('未登记到图库')
  expect(host.querySelectorAll('.upload-problems li')).toHaveLength(5)
  expect(api.library).toHaveBeenCalledOnce()
})

it('切换账号后停止后续文件，不回填图库', async () => {
  api.upload.mockImplementationOnce(async () => {
    api.matches.mockReturnValue(false)
    return { registered: true, snapshot: { generation: 1 } }
  })
  mount({ scene: 'site-logo', uploadPrefix: 'site-logo' })
  choose([photo('a.jpg'), photo('b.jpg')])
  await vi.waitFor(() => expect(host.textContent).toContain('后续上传已停止'))
  expect(api.upload).toHaveBeenCalledOnce()
  expect(api.library).toHaveBeenCalledOnce()
})

it('关闭后迟到的配置响应不会启动上传，重新打开可正常使用', async () => {
  let finish!: (value: unknown) => void
  api.config.mockImplementationOnce(() => new Promise(resolve => { finish = resolve }))
  mount({ scene: 'avatar', uploadPrefix: 'avatar' })
  choose([photo('a.jpg'), photo('b.jpg')])
  expect(api.config).toHaveBeenCalledOnce()
  app.unmount()
  mount({ scene: 'avatar', uploadPrefix: 'avatar' })
  finish({ storeType: 'cfbed' })
  await nextTick()
  expect(api.upload).not.toHaveBeenCalled()
  choose([photo('c.jpg')])
  await vi.waitFor(() => expect(host.textContent).toContain('已入库 1 / 1'))
  expect(api.upload).toHaveBeenCalledOnce()
})
