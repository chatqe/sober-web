import { afterEach, expect, it, vi } from 'vitest'
import { createApp, type App } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import Letter from './index.vue'

let app: App
let host: HTMLElement
async function mount(hash = '') {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/letter', component: Letter }],
  })
  await router.push('/letter?from=blog' + hash)
  host = document.createElement('div')
  document.body.append(host)
  app = createApp(Letter).use(router)
  app.mount(host)
  return router
}

afterEach(() => { app.unmount(); host.remove() })

it('翻面后仅地址面可交互，返回保留原始查询参数并恢复焦点', async () => {
  const router = await mount()
  host.querySelector<HTMLButtonElement>('#flip')!.click()
  await waitForFocus('flip2back')
  expect(host.querySelector('#open')).toBeNull()
  expect(host.textContent).toContain('To Ming')
  expect(router.currentRoute.value.hash).toBe('#contact')
  host.querySelector<HTMLButtonElement>('#flip2back')!.click()
  await waitForFocus('open')
  expect(router.currentRoute.value.fullPath).toBe('/letter?from=blog')
})

it('打开和收起信纸不会渲染空音频或发起外链，Escape 可以返回信封', async () => {
  await mount()
  host.querySelector<HTMLButtonElement>('#open')!.click()
  await waitForFocus('letter')
  expect(host.querySelector('.signature')?.textContent).toBe('Hao')
  expect(host.querySelectorAll('[lang="ja"] p')).toHaveLength(2)
  expect(host.querySelector('audio, canvas, a[href^="javascript:"]')).toBeNull()
  document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  await waitForFocus('open')
})

it.each([['#content', 'letter'], ['#contact', 'flip2back']])('原有锚点 %s 可以直接访问对应内容', async (hash, id) => {
  await mount(hash)
  expect(host.querySelector('#' + id)).not.toBeNull()
  expect(host.querySelector('#open')).toBeNull()
})

async function waitForFocus(id: string) {
  await vi.waitFor(() => expect(document.activeElement?.id).toBe(id))
}
