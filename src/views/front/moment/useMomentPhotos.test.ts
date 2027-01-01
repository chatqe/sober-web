import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'
import type { FileItem } from '@/api/types/file'
import { useMomentPhotos } from './useMomentPhotos'

const api = vi.hoisted(() => ({
  config: vi.fn(), upload: vi.fn(), create: vi.fn(), revoke: vi.fn(), warn: vi.fn(),
}))
vi.mock('@/api/modules/upload', () => ({ getUploadConfig: api.config, uploadMedia: api.upload }))
vi.mock('@/utils/file/fileFormat', () => ({ fileUrl: (file: FileItem) => file.storagePath }))
vi.mock('element-plus', () => ({ ElMessage: { warning: api.warn } }))

const file = (n: number) => new File(['test'], `${n}.png`, { type: 'image/png', lastModified: 1 })
const stored = (id: string): FileItem => ({ id, storagePath: `/${id}.png`, mimeType: 'image/png', status: 1 })
const ok = (fileId: string) => ({ fileId, registered: true })
let scope: ReturnType<typeof effectScope>
let draft: ReturnType<typeof useMomentPhotos>

beforeEach(() => {
  vi.resetAllMocks()
  api.config.mockResolvedValue({ storeType: 'cfbed', fsizeLimit: 1024 })
  api.create.mockImplementation((file: File) => 'blob:' + file.name)
  vi.stubGlobal('URL', { createObjectURL: api.create, revokeObjectURL: api.revoke })
  scope = effectScope()
  draft = scope.run(useMomentPhotos)!
})
afterEach(() => {
  scope.stop()
  vi.unstubAllGlobals()
})

it('同一批图片最多并发两张，上传期间拖动或移除不会错位', async () => {
  const finish: ((result: unknown) => void)[] = []
  api.upload.mockImplementation(() => new Promise(resolve => finish.push(resolve)))
  draft.addFiles([file(1), file(2), file(3)])
  await vi.waitFor(() => expect(api.upload).toHaveBeenCalledTimes(2))
  expect(draft.ready.value).toBe(false)
  draft.move(2, -1)
  draft.remove(0)
  finish[0]!(ok('11'))
  await vi.waitFor(() => expect(api.upload).toHaveBeenCalledTimes(3))
  finish[1]!(ok('22'))
  finish[2]!(ok('33'))
  await vi.waitFor(() => expect(draft.ready.value).toBe(true))
  expect(draft.selectedIds.value).toEqual(['33', '22'])
  expect(api.config).toHaveBeenCalledOnce()
  expect(api.revoke).toHaveBeenCalledWith('blob:1.png')
})

it('登记失败只重试当前图片，保留已上传图片和长整型文件 ID', async () => {
  api.upload.mockResolvedValueOnce({ url: '/a.png', registered: false })
    .mockResolvedValueOnce(ok('9007199254740993')).mockResolvedValueOnce(ok('2'))
  draft.addFiles([file(1), file(2)])
  await vi.waitFor(() => expect(draft.photos.value[0]?.status).toBe('error'))
  expect(draft.ready.value).toBe(false)
  draft.retry(0)
  await vi.waitFor(() => expect(draft.ready.value).toBe(true))
  expect(draft.selectedIds.value).toEqual(['2', '9007199254740993'])
  expect(api.upload).toHaveBeenCalledTimes(3)
  expect(api.upload.mock.calls[2]!.slice(1,4)).toEqual(['web', 'moment-image', 'cfbed'])
})

it('图库和新上传共用九张配额，屏蔽无效和重复图片', async () => {
  draft.addLibrary([stored('5'), stored('5'), { ...stored('8'), status: 0 }])
  expect(draft.remaining.value).toBe(8)
  api.upload.mockImplementation(async (f: File) => ok(f.name.split('.')[0]!))
  draft.addFiles([new File(['x'], 'bad.svg', { type: 'image/svg+xml' }), file(10),
    ...Array.from({ length: 10 }, (_, i) => file(i + 10))])
  await vi.waitFor(() => expect(draft.ready.value).toBe(true))
  expect(api.upload).toHaveBeenCalledTimes(8)
  expect(draft.selectedIds.value).toEqual(['5', '10', '11', '12', '13', '14', '15', '16', '17'])
  expect(draft.remaining.value).toBe(0)
  draft.clear()
  expect(api.revoke).toHaveBeenCalledTimes(8)
  expect(draft.remaining.value).toBe(9)
})

it('本地上传不借用后台会话，仍可使用自己的图库', async () => {
  api.config.mockResolvedValue({ storeType: 'local' })
  draft.addFiles([file(1)])
  await vi.waitFor(() => expect(draft.photos.value[0]?.message).toContain('图库'))
  expect(api.upload).not.toHaveBeenCalled()
  draft.remove(0)
  draft.addLibrary([stored('3')])
  expect(draft.ready.value).toBe(true)
  expect(draft.selectedIds.value).toEqual(['3'])
})

it('账号切换时丢弃草稿，较晚返回的配置不能再发起旧账号上传', async () => {
  let resolve!: (settings: unknown) => void
  api.config.mockImplementation(() => new Promise(done => { resolve = done }))
  draft.addFiles([file(1), file(2), file(3)])
  scope.stop()
  resolve({ storeType: 'qiniu' })
  await Promise.resolve()
  await Promise.resolve()
  expect(draft.photos.value).toEqual([])
  expect(api.upload).not.toHaveBeenCalled()
  expect(api.revoke).toHaveBeenCalledTimes(3)
})
