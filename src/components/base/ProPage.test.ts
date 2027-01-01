import { createApp, h, nextTick, reactive, type App } from 'vue'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import ProPage from './ProPage.vue'

let app: App
let host: HTMLElement
const change = vi.fn()
const state = reactive({ current: 1, size: 10, total: 41, buttonSize: 3 })
const pages = () => Array.from(host.querySelectorAll('button'), button => button.textContent?.trim())
const click = (name: string) => host.querySelector<HTMLButtonElement>(`[aria-label="${name}"]`)!.click()

beforeEach(() => {
  Object.assign(state, { current: 1, size: 10, total: 41, buttonSize: 3 })
  host = document.createElement('div')
  app = createApp(() => h(ProPage, { ...state, onToPage: change }))
  app.mount(host)
})
afterEach(() => app.unmount())

it('首尾和中间页显示真实页码，上一页和下一页只跳到有效位置', async () => {
  expect(pages()).toEqual(['1', '2', '3', '👉'])
  click('第 1 页')
  expect(change).not.toHaveBeenCalled()
  click('下一页')
  expect(change).toHaveBeenLastCalledWith(2)
  state.current = 3
  await nextTick()
  expect(pages()).toEqual(['👈', '2', '3', '4', '👉'])
  expect(host.querySelector('[aria-current="page"]')?.textContent?.trim()).toBe('3')
  click('第 4 页')
  expect(change).toHaveBeenLastCalledWith(4)
  state.current = 5
  await nextTick()
  expect(pages()).toEqual(['👈', '3', '4', '5'])
  click('上一页')
  expect(change).toHaveBeenLastCalledWith(4)
})

it('按钮数和每页大小变化时重新计算范围，不显示负数或多余的空白页', async () => {
  state.current = 2
  state.buttonSize = 6
  await nextTick()
  expect(pages()).toEqual(['👈', '1', '2', '3', '4', '5', '👉'])
  state.size = 30
  await nextTick()
  expect(pages()).toEqual(['👈', '1', '2'])
  state.total = 28
  await nextTick()
  expect(host.querySelector('nav')).toBeNull()
})
