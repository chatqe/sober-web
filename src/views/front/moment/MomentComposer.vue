<template>
  <el-dialog :model-value="modelValue" title="发布动态" width="min(520px, 94vw)" top="6vh"
             append-to-body destroy-on-close class="moment-publish-dialog"
             :close-on-click-modal="false" :close-on-press-escape="!publishing" :show-close="!publishing"
             @update:model-value="changeVisibility">
    <el-input v-model="content" type="textarea" :rows="4" resize="none" maxlength="500"
              aria-label="动态正文" placeholder="分享此刻…" :disabled="publishing" show-word-limit />
    <div class="photo-actions">
      <input ref="input" type="file" multiple hidden :accept="IMAGE_TYPES.join(',')" @change="pick" />
      <el-button :icon="Plus" :disabled="publishing || !remaining" @click="input?.click()">上传图片</el-button>
      <el-button :icon="Picture" :disabled="publishing || !remaining" @click="library = true">从图库选</el-button>
      <span aria-live="polite">{{ photos.length }} / {{ MAX_PHOTOS }}</span>
    </div>

    <Draggable v-if="photos.length" v-model="photos" class="photo-grid" item-key="key" :animation="160"
               :delay="180" :delay-on-touch-only="true" :disabled="publishing" filter="button"
               :prevent-on-filter="false" ghost-class="drag-ghost">
      <template #item="{ element, index }">
        <div class="photo">
          <img :src="element.src" :alt="`第 ${index + 1} 张配图`" draggable="false" />
          <span class="ordinal">{{ index + 1 }}</span>
          <span v-if="element.status === 'queued' || element.status === 'uploading'" class="pending">
            {{ element.status === 'queued' ? '等待中' : '上传中' }}
          </span>
          <button v-if="element.status === 'error'" class="retry" type="button" :disabled="publishing"
                  :aria-label="`重试第 ${index + 1} 张图片`" @click="retry(index)">重试</button>
          <button type="button" class="remove" :aria-label="`移除第 ${index + 1} 张图片`" :disabled="publishing"
                  @click="remove(index)"><el-icon><Close /></el-icon></button>
          <div v-if="photos.length > 1" class="order">
            <button type="button" :disabled="publishing || index === 0" :aria-label="`前移第 ${index + 1} 张图片`"
                    @click="move(index, -1)"><el-icon><ArrowLeft /></el-icon></button>
            <button type="button" :disabled="publishing || index === photos.length - 1"
                    :aria-label="`后移第 ${index + 1} 张图片`" @click="move(index, 1)"><el-icon><ArrowRight /></el-icon></button>
          </div>
        </div>
      </template>
    </Draggable>
    <p v-if="photos.length > 1" class="hint">拖动图片或使用左右箭头调整顺序</p>
    <div v-for="(item, i) in photos" :key="item.key">
      <p v-if="item.status === 'error'" role="alert" class="error">第 {{ i + 1 }} 张图片 · {{ item.message }}</p>
    </div>

    <div class="audience">
      <span>可见范围</span>
      <el-radio-group v-model="visibility" aria-label="可见范围" :disabled="publishing">
        <el-radio :value="2">公开</el-radio>
        <el-radio :value="1">仅好友</el-radio>
        <el-radio :value="0">私密</el-radio>
      </el-radio-group>
    </div>
    <p v-if="visibility !== 2 && photos.length" class="hint">博客会校验查看权限。已分享过的图床原链接仍可访问。</p>
    <template #footer>
      <el-button :disabled="publishing" @click="changeVisibility(false)">取消</el-button>
      <el-button type="primary" :loading="publishing" :disabled="!canPublish" @click="submit">发布</el-button>
    </template>
  </el-dialog>

  <ImagePickerDialog v-if="library" v-model="library" title="从我的图库选择" source="mine" scope="web"
                     :multiple-limit="remaining" :excluded-ids="selectedIds" @confirm-many="addLibrary" />
</template>

<script setup lang="ts">
import { computed, defineAsyncComponent, onBeforeUnmount, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { ArrowLeft, ArrowRight, Close, Picture, Plus } from '@element-plus/icons-vue'
import Draggable from 'vuedraggable'
import { publishMoment } from '@/api/modules/moment'
import { IMAGE_TYPES, MAX_PHOTOS, useMomentPhotos } from './useMomentPhotos'

const ImagePickerDialog = defineAsyncComponent(() => import('@/components/media/ImagePickerDialog.vue'))
defineProps<{ modelValue: boolean }>()
const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
  (e: 'published', visibility: number): void
}>()
const input = ref<HTMLInputElement>()
const library = ref(false)
const content = ref('')
const visibility = ref(2)
const publishing = ref(false)
const { photos, ready, selectedIds, remaining, addFiles, addLibrary, retry, move, remove, clear } = useMomentPhotos()
const canPublish = computed(() => ready.value && (!!content.value.trim() || photos.value.length > 0))
let disposed = false
onBeforeUnmount(() => { disposed = true })

function pick(event: Event) {
  const picker = event.target as HTMLInputElement
  if (!publishing.value) addFiles(Array.from(picker.files || []))
  picker.value = ''
}

function changeVisibility(open: boolean) {
  if (publishing.value) return
  if (!open) library.value = false
  emit('update:modelValue', open)
}

async function submit() {
  if (publishing.value || !canPublish.value || disposed) return
  publishing.value = true
  try {
    await publishMoment({
      content: content.value,
      visibility: visibility.value,
      mediaList: photos.value.map((photo, sortOrder) => ({ fileId: photo.fileId!, mediaType: 1, sortOrder })),
    })
    if (disposed) return
    content.value = ''
    clear()
    emit('update:modelValue', false)
    emit('published', visibility.value)
    ElMessage.success('发布成功')
  } catch {
    // 请求层显示错误。正文、顺序及上传完成的文件 ID 留在当前账号的内存中。
  } finally {
    publishing.value = false
  }
}
</script>

<style scoped>
:global(.moment-publish-dialog.el-dialog) {
  display: flex;
  flex-direction: column;
  max-height: 88vh;
  max-height: 88dvh;
  border-radius: 16px;
  margin-bottom: 0;
}
:global(.moment-publish-dialog .el-dialog__body) { overflow-y: auto; padding: 2px; }
.photo-actions, .audience { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 14px; }
.photo-actions > span { margin-left: auto; font-size: 13px; color: var(--el-text-color-secondary); }
.photo-actions :deep(.el-button) { padding: 8px 10px; margin: 0; }
.audience { justify-content: space-between; font-size: 14px; border-top: 1px solid var(--el-border-color-lighter); padding-top: 10px; }
.audience :deep(.el-radio) { margin-right: 14px; }
.audience :deep(.el-radio:last-child) { margin-right: 0; }
.photo-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; margin-top: 12px; }
.photo {
  position: relative;
  aspect-ratio: 1;
  border-radius: 9px;
  overflow: hidden;
  background: var(--el-fill-color-light);
  cursor: grab;
  user-select: none;
}
.drag-ghost { opacity: .35; }
.photo img { width: 100%; height: 100%; object-fit: cover; }
.photo button, .ordinal, .pending {
  display: grid;
  place-items: center;
  border: none;
  background: rgb(0 0 0 / 55%);
  color: white;
  font-size: 13px;
}
.photo button { min-width: 28px; height: 28px; cursor: pointer; }
.photo button:disabled { opacity: .45; cursor: default; }
.photo button:focus-visible { outline: 2px solid white; outline-offset: -3px; }
.ordinal, .remove, .order, .pending, .retry { position: absolute; }
.ordinal { left: 4px; top: 4px; border-radius: 50%; width: 22px; height: 22px; }
.remove { right: 3px; top: 3px; border-radius: 50%; }
.order { right: 3px; bottom: 3px; display: flex; border-radius: 14px; overflow: hidden; }
.pending, .retry { left: 50%; top: 50%; transform: translate(-50%, -50%); border-radius: 14px; padding: 5px 9px; white-space: nowrap; }
.hint, .error { font-size: 12px; line-height: 1.6; margin: 6px 0 0; color: var(--el-text-color-secondary); overflow-wrap: anywhere; }
.error { color: var(--el-color-danger); }
@media (max-width: 400px) {
  .photo-grid { gap: 4px; }
  .photo button { min-width: 25px; height: 25px; }
  .photo-actions :deep(.el-button) { padding: 8px; }
  .photo-actions :deep(.el-icon) { display: none; }
  .photo-actions :deep(.el-icon + span) { margin-left: 0; }
}
</style>
