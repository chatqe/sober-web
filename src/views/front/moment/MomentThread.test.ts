import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createApp, defineComponent, h, nextTick, reactive, type App } from 'vue'
import MomentThread from './MomentThread.vue'
import type { MomentComment, MomentItem } from '@/api/modules/moment'

const api = vi.hoisted(() => ({
  likes: vi.fn(), like: vi.fn(), report: vi.fn(), get: vi.fn(), post: vi.fn(), success: vi.fn(), confirm: vi.fn(), login: vi.fn(), count: vi.fn(),
}))
const user = reactive({ currentUser: { id: '9007199254740999' } })
vi.mock('@/stores', () => ({ useUserStore: () => user }))
vi.mock('@/api/modules/behavior', () => ({ getLikedComments: api.likes, likeBehavior: api.like, unlikeBehavior: vi.fn() }))
vi.mock('@/api/modules/comment', () => ({ reportComment: api.report, deleteOwnComment: vi.fn() }))
vi.mock('@/api/modules/moment', () => ({ getComments: api.get, postComment: api.post }))
vi.mock('element-plus', () => ({ ElMessage: { success: api.success, warning: vi.fn() }, ElMessageBox: { confirm: api.confirm } }))
vi.mock('@/components/business/comment/EmojiPicker.vue', () => ({
  __esModule: true,
  default: defineComponent({ emits: ['pick'], setup(_, { emit }) {
    return () => h('button', { id: 'emoji', onClick: () => emit('pick', '😊') }, '选择表情')
  } }),
}))
vi.mock('@/components/media/UploadPicture.vue', () => ({
  __esModule: true,
  default: defineComponent({ inheritAttrs: false, emits: ['addPicture'], setup(_, { emit }) {
    return () => h('button', { id: 'upload', onClick: () => emit('addPicture', '/images/demo.png') }, '选择图片')
  } }),
}))

const comment: MomentComment = { id: '9007199254741112', authorId: '21', username: '读者A', parentId: '0', content: '测试内容', createTime: '' }
let app: App
let host: HTMLElement
let thread: { open: (target?: MomentComment) => void }
const button = (selector: string) => host.querySelector<HTMLButtonElement>(selector)!
const editor = () => host.querySelector<HTMLTextAreaElement>('textarea')!
function setDraft(text: string) {
  editor().value = text
  editor().dispatchEvent(new Event('input'))
}

function mount(total = 1) {
  host = document.createElement('div')
  app = createApp(MomentThread, {
    moment: { id: '9007199254741023', commentsCount: total, commentPreview: [comment] } as MomentItem,
    onLogin: api.login, onCount: api.count,
  })
  const wrapper = defineComponent({ setup(_, { slots }) { return () => h('div', slots.default?.()) } })
  app.component('ElIcon', wrapper)
  app.component('ElDialog', wrapper)
  app.component('ElImage', () => null)
  thread = app.mount(host) as unknown as typeof thread
}

beforeEach(() => { vi.resetAllMocks(); api.likes.mockResolvedValue([]); user.currentUser.id = '9007199254740999' })
afterEach(() => { app.unmount() })

it('游客可读预览与回复，点击回复要求登录，不重复获取预览', async () => {
  user.currentUser.id = ''
  api.get.mockResolvedValue([comment, { ...comment, id: '2', parentId: comment.id, parentUsername: '读者A', content: '我是回复' }])
  mount(2)
  expect(api.get).not.toHaveBeenCalled()
  button('.more-comments').click()
  await vi.waitFor(() => expect(host.textContent).toContain('我是回复'))
  expect(host.textContent).toContain('回复 读者A')
  button('.reply-link').click()
  expect(api.login).toHaveBeenCalledOnce()
  expect(editor()).toBeNull()
  expect(api.post).not.toHaveBeenCalled()
})

it('Ctrl+Enter 与点击同时触发只发一次，失败保留草稿，重试成功后以服务端条数为准', async () => {
  let reject!: () => void
  api.post.mockImplementationOnce(() => new Promise((_, fail) => { reject = () => fail(new Error('offline')) }))
    .mockResolvedValueOnce(undefined)
  api.get.mockResolvedValue([comment, { ...comment, id: '2' }, { ...comment, id: '3' }])
  mount()
  button('.reply-link').click()
  await nextTick()
  setDraft(' 我也这么想 ')
  await nextTick()
  editor().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', ctrlKey: true }))
  button('.ct-send').click()
  expect(api.post).toHaveBeenCalledOnce()
  expect(api.post).toHaveBeenCalledWith('9007199254741023', '我也这么想', comment.id, false)
  await nextTick()
  expect(button('.ct-send').disabled).toBe(true)
  reject()
  await vi.waitFor(() => expect(button('.ct-send').disabled).toBe(false))
  expect(editor().value).toBe(' 我也这么想 ')
  expect(api.count).not.toHaveBeenCalled()
  button('.ct-send').click()
  await vi.waitFor(() => expect(editor()).toBeNull())
  expect(api.post).toHaveBeenCalledTimes(2)
  expect(api.success).toHaveBeenCalledOnce()
  expect(api.count).toHaveBeenLastCalledWith(3)
})

it('保存成功后刷新失败只重试读取，并忽略较早的展开响应', async () => {
  let finish!: (value: MomentComment[]) => void
  api.get.mockImplementationOnce(() => new Promise(resolve => { finish = resolve }))
    .mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce([{ ...comment, content: '新评论' }])
  api.post.mockResolvedValue(undefined)
  mount(2)
  button('.more-comments').click()
  thread.open()
  await nextTick()
  setDraft('新评论')
  await nextTick()
  button('.ct-send').click()
  await vi.waitFor(() => expect(host.textContent).toContain('重试'))
  expect(editor()).toBeNull()
  button('.state-retry').click()
  await vi.waitFor(() => expect(host.textContent).toContain('新评论'))
  finish([comment])
  await nextTick()
  await nextTick()
  expect(host.textContent).toContain('新评论')
  expect(api.post).toHaveBeenCalledOnce()
})

it('在光标位置插入表情和图片，关闭确认框保留，明确放弃才清空', async () => {
  mount()
  thread.open()
  await nextTick()
  setDraft('甲乙')
  editor().setSelectionRange(1, 1)
  button('[title="表情"]').click()
  await vi.waitFor(() => expect(button('#emoji')).toBeTruthy())
  button('#emoji').click()
  await nextTick()
  expect(editor().value).toBe('甲😊乙')
  button('[title="图片"]').click()
  await vi.waitFor(() => expect(button('#upload')).toBeTruthy())
  button('#upload').click()
  await nextTick()
  expect(editor().value).toBe('甲😊[图片,/images/demo.png]乙')
  api.confirm.mockRejectedValueOnce('close').mockRejectedValueOnce('cancel')
  document.dispatchEvent(new Event('pointerdown'))
  await nextTick()
  expect(editor().value).toContain('甲😊')
  document.dispatchEvent(new Event('pointerdown'))
  await vi.waitFor(() => expect(editor()).toBeNull())
  expect(api.post).not.toHaveBeenCalled()
})

it('用户变化时清理上一会话评论草稿', async () => {
  mount()
  thread.open()
  await nextTick()
  setDraft('会话草稿')
  user.currentUser.id = '2'
  await nextTick()
  expect(editor()).toBeNull()
  thread.open()
  await nextTick()
  expect(editor().value).toBe('')
})

it('可以直接回复子评论，订阅的选择只用于本次提交', async () => {
  const child = { ...comment, id: '9007199254741113', parentId: comment.id, username: '读者B' }
  api.get.mockResolvedValue([child, comment])
  mount(2)
  button('.more-comments').click()
  await vi.waitFor(() => expect(host.textContent).toContain('读者B'))
  button('[aria-label="回复 读者B"]').click()
  await nextTick()
  const checkbox = host.querySelector<HTMLInputElement>('.notify input')!
  checkbox.checked = true
  checkbox.dispatchEvent(new Event('change'))
  setDraft('收到')
  await nextTick()
  button('.ct-send').click()
  await vi.waitFor(() => expect(api.post).toHaveBeenCalledWith('9007199254741023', '收到', child.id, true))
  thread.open()
  await nextTick()
  expect(host.querySelector<HTMLInputElement>('.notify input')!.checked).toBe(false)
})

it('动态评论可以点赞和确认举报，同一条不会重复提交', async () => {
  api.confirm.mockResolvedValue('confirm')
  mount()
  await vi.waitFor(() => expect(api.likes).toHaveBeenCalledWith([comment.id]))
  await vi.waitFor(() => expect(button('.like').disabled).toBe(false))
  button('.like').click()
  await vi.waitFor(() => expect(button('.like').getAttribute('aria-pressed')).toBe('true'))
  expect(api.like).toHaveBeenCalledWith({ bizType: 3, bizId: comment.id })
  expect(button('.like').textContent).toContain('1')
  button('.moderate').click()
  button('.moderate').click()
  await vi.waitFor(() => expect(button('.moderate').textContent).toContain('已举报'))
  expect(api.report).toHaveBeenCalledExactlyOnceWith(comment.id)
})
