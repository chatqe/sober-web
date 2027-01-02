import { afterEach, expect, it, vi } from 'vitest'
import { createApp, nextTick, reactive, type App } from 'vue'
import About from './index.vue'

const ui = reactive({ mobile: false })
const scroll = reactive({ scrollY: 0, innerHeight: 950 })
const projects = vi.fn()
vi.mock('@/stores', () => ({
  useUiStore: () => ui, useScrollStore: () => scroll, useWebInfoStore: () => ({}),
}))
vi.mock('vue-router', () => ({ useRouter: () => ({}) }))
vi.mock('@/api/modules/about', () => ({ createProjectPager: () => ({ load: projects }) }))
vi.mock('@/components/business/about/ContribHeatmap.vue', () => ({ __esModule: true, default: () => null }))
vi.mock('@/components/business/about/ProjectGroup.vue', () => ({ __esModule: true, default: () => null }))
vi.mock('@/components/business/about/GuestBook.vue', () => ({ __esModule: true, default: () => null }))

let app: App | undefined
let host: HTMLElement
let resize: () => void
const disconnect = vi.fn()
const toTop = vi.fn()
const active = () => host.querySelector('.toc-active')?.textContent?.trim()
const items = () => host.querySelectorAll<HTMLButtonElement>('.toc-list button')

async function move(y: number) {
  scroll.scrollY = y
  await nextTick()
}

async function mount(sponsor: boolean | 'pending' = true, reduced = false) {
  ui.mobile = false
  scroll.scrollY = 0
  scroll.innerHeight = 950
  projects.mockResolvedValue({ list: sponsor ? [{ url: '/qr.png' }] : [] })
  vi.stubGlobal('matchMedia', () => ({ matches: reduced }))
  vi.stubGlobal('scrollTo', toTop)
  vi.stubGlobal('ResizeObserver', class {
    constructor(callback: () => void) { resize = callback }
    observe() {}
    disconnect = disconnect
  })
  // 复现 1680×950 下的短列表。末节无法滚到离视口顶部 80px 的位置。
  vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(sponsor ? 2171 : 1760)
  host = document.createElement('div')
  document.body.append(host)
  app = createApp(About)
  app.component('ElIcon', { render: () => null })
  app.mount(host)
  await Promise.resolve()
  await nextTick()
  if (sponsor === true) {
    host.querySelector('.sponsorship-img')!.dispatchEvent(new Event('load'))
    await nextTick()
  }
  const tops = sponsor ? [640, 855, 1070, 1481] : [640, 855, 1070]
  const sections = host.querySelectorAll<HTMLElement>('.about-section')
  sections.forEach((el, i) => {
    el.getBoundingClientRect = () => new DOMRect(0, tops[i]! - scroll.scrollY, 640, 175)
    el.scrollIntoView = vi.fn()
  })
  return { sections, tops }
}

afterEach(() => {
  app?.unmount()
  host.remove()
  projects.mockReset()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('赞赏图就绪前按钮、章节和目录均不可用，加载成功才一起显示，不抢焦点', async () => {
  const { sections } = await mount('pending')
  const image = host.querySelector<HTMLImageElement>('.sponsorship-img')!
  expect(host.querySelector('.sponsor-btn')).toBeNull()
  expect(sections[2]!.style.display).toBe('none')
  expect(items()).toHaveLength(3)
  sections[1]!.focus()
  image.dispatchEvent(new Event('load'))
  await nextTick()
  expect(sections[2]!.style.display).not.toBe('none')
  expect(items()).toHaveLength(4)
  expect(items()[2]!.textContent?.trim()).toBe('Sponsorship')
  expect(document.activeElement).toBe(sections[1])
  host.querySelector<HTMLButtonElement>('.sponsor-btn')!.click()
  expect(document.activeElement).toBe(sections[2])
})

it('当前赞赏图损坏时隐藏整个入口，不自动改用旧地址，也不移动其他章节的焦点', async () => {
  projects.mockResolvedValueOnce({ list: [{ url: '/broken.png' }, { url: '/old.png' }] })
  const { sections } = await mount('pending')
  sections[3]!.focus()
  const image = host.querySelector('img')!
  expect(image.getAttribute('src')).toBe('/broken.png')
  image.dispatchEvent(new Event('error'))
  await nextTick()
  expect(host.querySelector('.sponsor-btn, .sponsorship-section, img')).toBeNull()
  expect(items()).toHaveLength(3)
  expect(document.activeElement).toBe(sections[3])
  expect(projects).toHaveBeenCalledOnce()
})

it('赞赏资源请求失败时，其他目录和跳转仍可用', async () => {
  projects.mockRejectedValueOnce(new Error('offline'))
  const { sections } = await mount(false)
  expect(host.querySelector('.sponsor-btn, .sponsorship-section')).toBeNull()
  expect(items()).toHaveLength(3)
  items()[2]!.click()
  expect(document.activeElement).toBe(sections[2])
})

it('多个章节同屏时以页头下的标题为准，向上滚动及回顶同步更新', async () => {
  await mount()
  expect(active()).toBe('Programs')
  await move(560)
  expect(active()).toBe('Programs')
  await move(773)
  expect(active()).toBe('Programs')
  await move(774) // 浏览器按像素取整，标题距离预定位置尚差 1px
  expect(active()).toBe('Learnings')
  await move(990)
  expect(active()).toBe('Sponsorship')
  await move(1221)
  expect(active()).toBe('Guest Book')
  await move(810)
  expect(active()).toBe('Learnings')
  await move(0)
  expect(active()).toBe('Programs')
})

it('目录可通过原生按钮操作，跳转后焦点和唯一的当前位置都指向所选章节', async () => {
  const { sections } = await mount()
  expect(items()).toHaveLength(4)
  items()[1]!.click()
  await move(775)
  expect(sections[1]!.scrollIntoView).toHaveBeenCalledWith({ block: 'start', behavior: 'smooth' })
  expect(document.activeElement).toBe(sections[1])
  expect(host.querySelectorAll('[aria-current="location"]')).toHaveLength(1)
  expect(items()[1]!.getAttribute('aria-current')).toBe('location')
  await move(990)
  host.querySelector<HTMLButtonElement>('[title="打开当前节"]')!.click()
  expect(document.activeElement).toBe(sections[2])
  expect(sections[2]!.scrollIntoView).toHaveBeenCalledOnce()
})

it('未配置赞赏时，多个目标共用页底仍区分主动跳转与手动滚动', async () => {
  const { sections } = await mount(false)
  expect(items()).toHaveLength(3)
  scroll.innerHeight = 1080
  await nextTick()
  items()[1]!.click()
  await move(510)
  await move(680)
  expect(active()).toBe('Learnings')
  items()[2]!.click()
  await nextTick()
  expect(active()).toBe('Guest Book')
  expect(document.activeElement).toBe(sections[2])
  items()[1]!.click()
  await nextTick()
  expect(active()).toBe('Learnings')
  await move(650)
  await move(680)
  expect(active()).toBe('Guest Book')
})

it('列表高度变化、赞赏图片失效及移动端切换后重新定位，卸载释放观察器', async () => {
  const { tops, sections } = await mount()
  await move(990)
  expect(active()).toBe('Sponsorship')
  sections[2]!.focus()
  tops[3] = tops[2]!
  host.querySelector('img')!.dispatchEvent(new Event('error'))
  await nextTick()
  expect(items()).toHaveLength(3)
  expect(active()).toBe('Guest Book')
  expect(sections[2]!.isConnected).toBe(false)
  expect(document.activeElement).toBe(sections[3])
  tops[3] = 1400
  resize()
  await nextTick()
  expect(active()).toBe('Learnings')
  ui.mobile = true
  await move(560)
  expect(host.querySelector('.about-toc')).toBeNull()
  ui.mobile = false
  await nextTick()
  expect(active()).toBe('Programs')
  app!.unmount()
  app = undefined
  expect(disconnect).toHaveBeenCalled()
})

it('减弱动效时赞赏和回顶立即定位，回顶把键盘焦点交还页头', async () => {
  const { sections } = await mount(true, true)
  host.querySelector<HTMLButtonElement>('.sponsor-btn')!.click()
  expect(sections[2]!.scrollIntoView).toHaveBeenCalledWith({ block: 'start', behavior: 'instant' })
  host.querySelector<HTMLButtonElement>('[title="回到顶部"]')!.click()
  expect(toTop).toHaveBeenCalledWith({ top: 0, behavior: 'instant' })
  expect(document.activeElement).toBe(host.querySelector('.back-btn'))
})
