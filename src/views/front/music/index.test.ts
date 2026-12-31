import { afterEach, expect, it, vi } from 'vitest'
import { createApp, nextTick, type App } from 'vue'
import Music from './index.vue'

const http = vi.hoisted(() => vi.fn())
vi.mock('@/api/client/responseHandler', () => ({ handleResponse: http }))
const row = { type: 'funny', status: true, title: '测试歌单', id: '9007199254740993', url: 'https://music.163.com/playlist?id=123' }
let app: App
const mount = () => {
  const host = document.createElement('div')
  app = createApp(Music)
  app.mount(host)
  return host
}
afterEach(() => {
  app.unmount()
  vi.restoreAllMocks()
  http.mockReset()
})

it('点击才加载外部播放器，切换歌单时停止上一个，QQ 音乐仅跳转', async () => {
  const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
  http.mockResolvedValue({ list: [
    row, { ...row, id: '2', url: 'https://y.qq.com/n/ryqq/playlist/234' },
    { ...row, id: '3', url: '/silent.wav' }, { ...row, id: '4', status: false },
    { ...row, id: '5', type: 'favorites' }, { ...row, id: '6', url: 'javascript:bad' },
  ], total: 6 })
  const host = mount()
  expect(host.textContent).toContain('正在加载')
  await vi.waitFor(() => expect(host.querySelectorAll('.entry-list button')).toHaveLength(3))
  expect(http).toHaveBeenCalledTimes(1)
  expect(http).toHaveBeenCalledWith(expect.objectContaining({
    url: '/weblinks/listWeblinks', method: 'POST', params: { resourceType: 'funny', status: true, pageNum: 1, pageSize: 10 }
  }), { authScope: 'anonymous' })
  expect(host.querySelector('iframe')).toBeNull()
  host.querySelector<HTMLButtonElement>('.player-actions button')!.click()
  await nextTick()
  expect(host.querySelector('iframe')?.src).toContain('auto=0')
  const buttons = host.querySelectorAll<HTMLButtonElement>('.entry-list button')
  buttons[1].click()
  await nextTick()
  expect(host.querySelector('iframe')).toBeNull()
  expect(host.querySelector('a')?.href).toBe('https://y.qq.com/n/ryqq/playlist/234')
  buttons[2].click()
  await nextTick()
  const audio = host.querySelector('audio')!
  expect(audio.preload).toBe('none')
  expect(audio.autoplay).toBe(false)
  audio.dispatchEvent(new Event('error'))
  await nextTick()
  expect(host.textContent).toContain('音频暂时无法播放')
  buttons[0].click()
  await nextTick()
  expect(pause).toHaveBeenCalledOnce()
  expect(host.querySelector('audio,iframe')).toBeNull()
})

it('加载错误可重试，翻页时按页获取并显示空态', async () => {
  http.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({ list: [row], total: 11 })
    .mockResolvedValueOnce({ list: [], total: 11 })
  const host = mount()
  await vi.waitFor(() => expect(host.textContent).toContain('重试'))
  host.querySelector<HTMLButtonElement>('.state-retry')!.click()
  await vi.waitFor(() => expect(host.textContent).toContain('下一页'))
  host.querySelector<HTMLButtonElement>('nav button:last-child')!.click()
  await vi.waitFor(() => expect(host.textContent).toContain('本页暂无'))
  expect(http.mock.lastCall?.[0].params.pageNum).toBe(2)
})
