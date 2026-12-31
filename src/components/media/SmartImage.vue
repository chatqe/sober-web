<template>
  <img v-if="!hasError"
       v-bind="$attrs"
       class="smart-image"
       :src="attrs.src"
       :srcset="attrs.srcset"
       :width="attrs.width"
       :height="attrs.height"
       :sizes="attrs.srcset ? (sizes || '100vw') : undefined"
       :alt="alt"
       :loading="eager ? 'eager' : 'lazy'"
       decoding="async"
       @error="onError"/>
  <slot v-else name="error"/>
</template>

<script setup lang="ts">
/**
 * 封面智能图片：variants srcset + 登记宽高防 CLS
 *
 * 渲染原生 img（object-fit: cover），从封面变体缓存同步取条目推导
 * src/srcset/width/height；挂载时兜底预取自身 URL（页面已批量预取时
 * 缓存/在途去重直接跳过）。未登记/外链回退原图，行为与直载一致。
 * class/style 透传到 img；加载失败渲染 error 插槽。
 */
import { computed, ref, watch } from 'vue'
import { coverImageAttrs, type CoverTier } from '@/utils/image/coverSrcset'
import { coverVariantOf, prefetchCoverVariants } from '@/utils/image/coverVariantCache'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<{
  src: string
  /** 首选档位：列表卡片 card，详情页头图 hero */
  prefer?: CoverTier
  /** srcset 配套 sizes，缺省 100vw */
  sizes?: string
  alt?: string
  /** 首屏关键图置 true 关闭懒加载 */
  eager?: boolean
}>(), { prefer: 'card', alt: '', eager: false })

const hasError = ref(false)
const originalOnly = ref(false)
const attrs = computed(() => coverImageAttrs(props.src, originalOnly.value ? null : coverVariantOf(props.src), props.prefer))

function onError() {
  if (!originalOnly.value && (attrs.value.srcset || attrs.value.src !== props.src)) {
    originalOnly.value = true
    return
  }
  hasError.value = true
}

watch(() => props.src, (url) => {
  hasError.value = false
  originalOnly.value = false
  if (url) prefetchCoverVariants([url])
}, { immediate: true })
</script>

<style scoped>
.smart-image {
  display: block;
  object-fit: cover;
}
</style>