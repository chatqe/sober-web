import { computed, onScopeDispose, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { getUploadConfig, uploadMedia } from '@/api/modules/upload'
import type { FileItem } from '@/api/types/file'
import { fileUrl } from '@/utils/file/fileFormat'

export const MAX_PHOTOS = 9
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/avif', 'image/bmp']

interface Photo {
  key: number
  file?: File
  fileId?: string
  src: string
  status: 'queued' | 'uploading' | 'error' | 'ready'
  message?: string
}

/** 图片按选入顺序占位。上传结果写回原对象，拖动、移除、切换账号都不会串图。 */
export function useMomentPhotos() {
  let sequence = 0
  let active = 0
  let config: ReturnType<typeof getUploadConfig> | undefined
  const photos = ref<Photo[]>([])
  const selectedIds = computed(() => photos.value.flatMap(item => item.fileId ? [item.fileId] : []))
  const ready = computed(() => photos.value.every(item => item.status === 'ready' && item.fileId))
  const remaining = computed(() => MAX_PHOTOS - photos.value.length)

  function addFiles(files: File[]) {
    for (const file of files) {
      if (!remaining.value) {
        ElMessage.warning('每条动态最多添加 9 张图片')
        break
      }
      if (!file.size || !IMAGE_TYPES.includes(file.type)) {
        ElMessage.warning('请选择非空的 JPG、PNG、GIF、WebP、AVIF 或 BMP 图片')
        continue
      }
      if (photos.value.some(item => item.file && item.file.name === file.name &&
        item.file.lastModified === file.lastModified && item.file.size === file.size)) {
        ElMessage.warning('这张图片已添加')
        continue
      }
      photos.value.push({ key: ++sequence, file, src: URL.createObjectURL(file), status: 'queued' })
    }
    pump()
  }

  function addLibrary(files: FileItem[]) {
    for (const item of files) {
      if (!remaining.value) break
      if (selectedIds.value.includes(item.id)) continue
      if (!item.id || item.status !== 1 || !IMAGE_TYPES.includes(item.mimeType || '') || !fileUrl(item)) {
        ElMessage.warning('该图片已不可用，请重新选择')
        continue
      }
      photos.value.push({ key: ++sequence, fileId: item.id, src: fileUrl(item), status: 'ready' })
    }
  }

  function pump() {
    // 串行压缩过慢，同时解码九张大图也会耗尽手机内存。
    while (active < 2) {
      const photo = photos.value.find(item => item.status === 'queued')
      if (!photo) return
      active++
      photo.status = 'uploading'
      void upload(photo).finally(() => {
        active--
        pump()
      })
    }
  }

  async function upload(photo: Photo) {
    try {
      config ??= getUploadConfig().catch(error => {
        config = undefined
        throw error
      })
      const settings = await config
      if (!photos.value.includes(photo)) return
      const store = settings.storeType
      if (store !== 'cfbed' && store !== 'qiniu') throw new Error('当前存储不支持前台上传，请从图库选择')
      if (settings.fsizeLimit && photo.file!.size > settings.fsizeLimit) {
        throw new Error(`图片不能超过 ${Math.round(settings.fsizeLimit / 1024 / 1024)} MB`)
      }
      const result = await uploadMedia(photo.file!, 'web', 'moment-image', store,
        settings.uploadUrl || '', settings.downloadUrl || '')
      if (!photos.value.includes(photo)) return
      if (!result.registered || !result.fileId) throw new Error('图片未登记，请重试或从图库选择')
      if (selectedIds.value.includes(result.fileId)) throw new Error('这张图片已添加，请移除重复图片')
      photo.fileId = result.fileId
      photo.status = 'ready'
    } catch (error) {
      if (!photos.value.includes(photo)) return
      photo.message = error instanceof Error ? error.message : '图片上传失败'
      photo.status = 'error'
    }
  }

  function retry(index: number) {
    const photo = photos.value[index]
    if (photo?.status !== 'error') return
    photo.status = 'queued'
    photo.message = ''
    pump()
  }

  function move(index: number, offset: number) {
    const target = index + offset
    if (target < 0 || target >= photos.value.length) return
    const [item] = photos.value.splice(index, 1)
    if (item) photos.value.splice(target, 0, item)
  }

  function remove(index: number) {
    const [photo] = photos.value.splice(index, 1)
    if (photo?.file) URL.revokeObjectURL(photo.src)
  }

  function clear() {
    while (photos.value.length) remove(photos.value.length - 1)
    config = undefined
  }
  onScopeDispose(clear)

  return { photos, ready, selectedIds, remaining, addFiles, addLibrary, move, remove, retry, clear }
}
