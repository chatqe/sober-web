<template>
  <div v-if="images.length" ref="grid" class="moment-images" :class="layout">
    <button v-for="(image, index) in images" :key="image.fileId" class="moment-img" type="button"
            :disabled="image.loading"
            :aria-label="image.failed ? `重新加载第 ${index + 1} 张图片` : `预览第 ${index + 1} 张图片`"
            @click="image.failed ? retry(image) : preview(image)">
      <span v-if="image.failed" class="retry">点击重试</span>
      <span v-else-if="!image.src" class="loading" aria-label="加载图片"></span>
      <img v-else :src="image.src" :alt="`动态配图 ${index + 1}`" loading="lazy" decoding="async"
           @error="fallback(image)" />
    </button>
    <el-image-viewer v-if="viewer" teleported :url-list="viewer.urls" :initial-index="viewer.index"
                     hide-on-click-modal @close="viewer = null" />
  </div>
  <span v-else-if="moment.hasImages" class="unavailable">图片暂不可用</span>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { getMomentImage, type MomentItem } from '@/api/modules/moment'

const props = defineProps<{ moment: MomentItem }>()
interface Photo {
  fileId: string
  src: string
  original: string
  guarded: boolean
  loading: boolean
  failed: boolean
}
const images = ref<Photo[]>([])
const grid = ref<HTMLElement>()
const viewer = ref<{ urls: string[]; index: number } | null>(null)
const layout = computed(() => {
  const n = images.value.length
  return n === 1 ? 'single' : (n === 2 || n === 4) ? 'pair' : 'triple'
})
let controller: AbortController

watch([() => props.moment.id, () => props.moment.mediaList], ([, list], _, onCleanup) => {
  controller = new AbortController()
  const signal = controller.signal
  images.value = (list || [])
    .filter(item => item.mediaType === 1 && (item.protectedImage || item.url))
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map(item => ({
      fileId: item.fileId,
      guarded: !!item.protectedImage,
      original: item.protectedImage ? '' : item.url!,
      src: item.protectedImage ? '' : item.thumbnailUrl || item.url!,
      loading: !!item.protectedImage,
      failed: false,
    }))

  let observer: IntersectionObserver | undefined
  onCleanup(() => {
    observer?.disconnect()
    controller.abort()
    viewer.value = null
    for (const image of images.value) {
      if (image.guarded && image.original) URL.revokeObjectURL(image.original)
    }
  })

  const pending = images.value.filter(image => image.guarded)
  if (!pending.length) return
  // 进入视口附近才读取私密图片，限制同一卡片的并发和峰值内存。
  const load = async () => {
    observer?.disconnect()
    for (let i = 0; i < pending.length && !signal.aborted; i += 2) {
      await Promise.all(pending.slice(i, i + 2).map(image => read(image, signal)))
    }
  }
  void nextTick(() => {
    if (signal.aborted) return
    if (!grid.value || typeof IntersectionObserver === 'undefined') return load()
    observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) void load()
    }, { rootMargin: '240px' })
    observer.observe(grid.value)
  })
}, { immediate: true })

async function read(image: Photo, signal: AbortSignal) {
  image.failed = false
  image.loading = true
  try {
    const blob = await getMomentImage(props.moment.id, image.fileId, signal)
    if (signal.aborted) return
    image.original = URL.createObjectURL(blob)
    image.src = image.original
  } catch {
    if (!signal.aborted) image.failed = true
  } finally {
    image.loading = false
  }
}

function fallback(image: Photo) {
  if (image.src !== image.original) {
    image.src = image.original
    return
  }
  image.failed = true
}

function retry(image: Photo) {
  if (image.guarded) {
    if (image.original) URL.revokeObjectURL(image.original)
    image.original = image.src = ''
    void read(image, controller.signal)
  } else {
    image.failed = false
  }
}

function preview(image: Photo) {
  // 快照固定打开时的顺序，避免其他图片加载完成后预览索引跳动。
  const ready = images.value.filter(item => item.original && !item.failed)
  const index = ready.indexOf(image)
  if (index >= 0) viewer.value = { urls: ready.map(item => item.original), index }
}
</script>

<style scoped>
.moment-images {
  display: grid;
  gap: 5px;
  margin-bottom: 10px;
  max-width: 394px;
}
.single { grid-template-columns: minmax(0, max-content); }
.pair { max-width: 261px; grid-template-columns: repeat(2, minmax(0, 1fr)); }
.triple { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.moment-img {
  display: grid;
  place-items: center;
  min-width: 0;
  padding: 0;
  border: 0;
  border-radius: 6px;
  overflow: hidden;
  color: var(--el-text-color-secondary);
  background: var(--el-fill-color-light);
  cursor: zoom-in;
}
.moment-img:disabled { cursor: wait; }
.moment-img:focus-visible { outline: 2px solid var(--el-color-primary); outline-offset: 1px; }
.moment-images:not(.single) .moment-img { width: 100%; aspect-ratio: 1; }
.moment-img img { width: 100%; height: 100%; min-height: 0; object-fit: cover; }
.single .moment-img img { width: auto; height: auto; max-width: 100%; max-height: min(55vh, 440px); object-fit: contain; }
.single .retry, .single .loading { width: 120px; height: 96px; }
.retry, .unavailable { font-size: 12px; color: var(--el-text-color-secondary); }
.retry { display: grid; place-items: center; cursor: pointer; }
.unavailable { display: inline-block; margin-bottom: 10px; }
</style>
