import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createApp, defineComponent, h, nextTick, reactive, type App } from 'vue'
import MomentGallery from './MomentGallery.vue'
import type { MomentItem, MomentMediaVO } from '@/api/modules/moment'

const api = vi.hoisted(() => ({ read: vi.fn(), create: vi.fn(), revoke: vi.fn() }))
vi.mock('@/api/modules/moment', () => ({ getMomentImage: api.read }))

let app: App
let host: HTMLElement
function photo(i: number): MomentMediaVO {
  return { id: String(i), fileId: String(i + 100), mediaType: 1, sortOrder: i, url: '/' + i, thumbnailUrl: '/small/' + i }
}
function mount(mediaList: MomentMediaVO[]) {
  const moment = reactive({ id: '12', mediaList, hasImages: true } as MomentItem)
  app = createApp(MomentGallery, { moment })
  app.component('ElImageViewer', defineComponent({
    props: ['urlList', 'initialIndex'],
    setup: props => () => h('output', props.urlList[props.initialIndex]),
  }))
  app.mount(host)
  return moment
}

beforeEach(() => {
  host = document.createElement('div')
  vi.resetAllMocks()
  api.create.mockReturnValue('blob:private')
  vi.stubGlobal('URL', { createObjectURL: api.create, revokeObjectURL: api.revoke })
})
afterEach(() => { app.unmount(); vi.unstubAllGlobals() })

it.each([[1, 'single'], [2, 'pair'], [4, 'pair'], [9, 'triple']] as const)('根据 %i 张图片调整网格并懒加载', (n, layout) => {
  mount(Array.from({ length: n }, (_, i) => photo(n - i)))
  const tiles = host.querySelectorAll('.' + layout + ' img')
  expect(tiles.length).toBe(n)
  expect(tiles[0]!.getAttribute('src')).toBe('/small/1')
  expect(tiles[0]!.getAttribute('loading')).toBe('lazy')
  expect(api.read).not.toHaveBeenCalled()
})

it('缩略图失败回退原图，预览使用排序后的当前原图，坏图可重试', async () => {
  mount([photo(2), photo(1)])
  const target = host.querySelectorAll('img')[1]!
  target.dispatchEvent(new Event('error'))
  await nextTick()
  expect(target.getAttribute('src')).toBe('/2')
  host.querySelectorAll('button')[1]!.click()
  await nextTick()
  expect(host.querySelector('output')!.textContent).toBe('/2')
  target.dispatchEvent(new Event('error'))
  await nextTick()
  expect(host.textContent).toContain('点击重试')
  host.querySelectorAll('button')[1]!.click()
  await nextTick()
  expect(host.querySelectorAll('img')[1]!.getAttribute('src')).toBe('/2')
})

it('非公开图片忽略外部地址，卡片替换后释放临时地址并关闭预览', async () => {
  api.read.mockResolvedValue(new Blob(['image']))
  const item = mount([{ ...photo(1), protectedImage: true }])
  expect(host.querySelector('img')).toBeNull()
  await vi.waitFor(() => expect(host.querySelector('img')?.getAttribute('src')).toBe('blob:private'))
  expect(api.read).toHaveBeenCalledWith('12', '101', expect.any(AbortSignal))
  host.querySelector('button')!.click()
  await nextTick()
  expect(host.querySelector('output')!.textContent).toBe('blob:private')
  item.id = '13'
  item.mediaList = []
  await nextTick()
  expect(host.querySelector('output')).toBeNull()
  expect(api.revoke).toHaveBeenCalledWith('blob:private')
  expect(host.textContent).toContain('图片暂不可用')
})

it('忽略已离开卡片的迟到图片，避免跨账号显示', async () => {
  let done!: (value: Blob) => void
  api.read.mockImplementation(() => new Promise<Blob>(resolve => { done = resolve }))
  const item = mount([{ ...photo(1), protectedImage: true }])
  await vi.waitFor(() => expect(api.read).toHaveBeenCalledOnce())
  item.mediaList = [photo(2)]
  await nextTick()
  expect(api.read.mock.calls[0]![2].aborted).toBe(true)
  done(new Blob(['private']))
  await nextTick()
  expect(api.create).not.toHaveBeenCalled()
  expect(host.querySelector('img')!.getAttribute('src')).toBe('/small/2')
})
