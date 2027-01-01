import { computed, onBeforeUnmount, ref } from 'vue'
import { getUploadConfig, uploadMedia } from '@/api/modules/upload'
import { useAuthStore } from '@/stores/modules/auth'
import { resolveUploadName } from '@/utils/file/uploadName'
import type { SessionScope, SessionSnapshot } from '@/auth/types'

interface Picker {
  readonly scope: SessionScope
  readonly uploadPrefix: string
  readonly maxSize: number
  readonly modelValue: boolean
}

interface Entry {
  file: File
  status: 'pending' | 'uploading' | 'done' | 'invalid' | 'failed' | 'unregistered'
  message: string
  fileName?: string
}

function validationMessage(file: File, limit: number) {
  if (!/^image\/(png|jpeg|gif|webp|avif|bmp)$/i.test(file.type)) return '不支持的图片格式'
  if (!file.size) return '文件为空'
  if (file.size > limit) return '图片超过 ' + Math.round(limit / 1024 / 1024 * 100) / 100 + ' MB'
  return ''
}

/** 一次选择绑定同一上传场景和身份。顺序上传，避免同时解码多张大图。 */
export function usePickerUploads(picker: Picker, refresh: () => void) {
  const auth = useAuthStore()
  const entries = ref<Entry[]>([])
  const uploading = ref(false)
  const interrupted = ref(false)
  const completed = computed(() => entries.value.filter(row => row.status === 'done').length)
  const problems = computed(() => entries.value.filter(row => row.message))
  const processed = computed(() => completed.value + problems.value.length)
  let generation = 0
  let owner: SessionSnapshot | undefined
  let scene = ''

  function clearUploads() {
    generation++
    uploading.value = false
    entries.value = []
    interrupted.value = false
    owner = undefined
  }
  onBeforeUnmount(clearUploads)

  function start(files: File[], name: string) {
    if (!files.length || uploading.value || !picker.modelValue) return
    clearUploads()
    owner = auth.snapshot(picker.scope)
    scene = picker.uploadPrefix
    entries.value = files.map(file => ({
      file, status: 'pending', message: '', fileName: resolveUploadName(name, files.length),
    }))
    void run(entries.value)
  }

  function retry(row: Entry) {
    if (uploading.value || row.status !== 'failed' || !entries.value.includes(row)) return
    row.status = 'pending'
    row.message = ''
    void run([row])
  }

  async function run(rows: Entry[]) {
    const snapshot = owner
    if (!snapshot) return
    const version = generation
    const active = () => {
      if (version !== generation || !picker.modelValue) return false
      if (picker.scope === snapshot.scope && picker.uploadPrefix === scene && auth.matches(snapshot)) return true
      clearUploads()
      interrupted.value = true
      return false
    }
    if (!active()) return
    uploading.value = true
    let registered = false
    const limit = picker.maxSize * 1024 * 1024
    try {
      for (const row of rows) {
        row.message = validationMessage(row.file, limit)
        if (row.message) row.status = 'invalid'
      }
      const pending = rows.filter(row => row.status === 'pending')
      if (!pending.length) return
      const settings = await getUploadConfig()
      if (!active()) return
      const store = settings.storeType
      if (store !== 'cfbed' && store !== 'qiniu' && !(store === 'local' && snapshot.scope === 'admin')) {
        throw new Error('当前存储不支持上传')
      }
      for (const row of pending) {
        if (!active()) return
        if (settings.fsizeLimit && row.file.size > settings.fsizeLimit) {
          row.status = 'invalid'
          row.message = validationMessage(row.file, settings.fsizeLimit)
          continue
        }
        row.status = 'uploading'
        try {
          const result = await uploadMedia(row.file, snapshot.scope, scene, store,
            settings.uploadUrl || '', settings.downloadUrl || '', { fileName: row.fileName })
          if (!active()) return
          if (!auth.matches(result.snapshot)) {
            clearUploads()
            interrupted.value = true
            return
          }
          if (result.registered) {
            row.status = 'done'
            registered = true
          } else {
            row.status = 'unregistered'
            row.message = '文件已上传，未登记到图库'
          }
        } catch {
          if (!active()) return
          row.status = 'failed'
          row.message = '上传失败'
        }
      }
    } catch {
      if (!active()) return
      for (const row of rows) {
        if (row.status !== 'pending') continue
        row.status = 'failed'
        row.message = '上传配置不可用'
      }
    } finally {
      if (active()) {
        uploading.value = false
        if (registered) refresh()
      }
    }
  }

  return { entries, completed, processed, problems, uploading, interrupted, start, retry, clearUploads }
}
