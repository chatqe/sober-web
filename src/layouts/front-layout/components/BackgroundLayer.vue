<template>
  <!-- 前台全站唯一背景层（单层背景规格）：
       底色渐变永远在最下（图裂/无图自然透出），图片双缓冲在其上，overlay 磨砂再其上。
       波浪/渐变带不在本层：那是首页专属装饰，由 front/index.vue 文档流自绘（随页滚动、非首页不渲染） -->
  <div class="background-layer" aria-hidden="true">
    <div class="bg-base" :style="{ background: greyGradient }"></div>
    <div class="bg-img" :class="{ 'bg-show': a.show }" :style="styleFor(a.src)"></div>
    <div class="bg-img" :class="{ 'bg-show': b.show }" :style="styleFor(b.src)"></div>
    <div v-if="mode === 'overlay'" class="bg-frost"></div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useUiStore } from '@/stores/modules/ui'
import { useWebInfoStore } from '@/stores'
import { resolveBackground } from './backgroundSource'
import { DESKTOP_WALLPAPERS, MOBILE_WALLPAPERS } from './wallpapers'

const ui = useUiStore()
const route = useRoute()
const webInfoStore = useWebInfoStore()
const mode = computed(() => ui.effectiveWallpaperMode)

// 十种高级灰渐变随机选取：底色层；路由切换重随机（原布局层机制迁入本层）
const GREY_GRADIENT_COUNT = 10
const pickGreyGradient = () => `var(--grey-gradient-${1 + Math.floor(Math.random() * GREY_GRADIENT_COUNT)})`
const greyGradient = ref(pickGreyGradient())
watch(() => route.path, () => { greyGradient.value = pickGreyGradient() })

// 断点与 uiStore.setMobile(window.innerWidth < 1100) 同口径
const DESKTOP_MQ = '(min-width: 1100px)'
const isDesktop = ref(typeof window === 'undefined' || typeof window.matchMedia !== 'function'
  ? true : window.matchMedia(DESKTOP_MQ).matches)
const pool = computed(() => (isDesktop.value ? DESKTOP_WALLPAPERS : MOBILE_WALLPAPERS))

// 唯一来源解析（规格 §4.1/4.2）：壁纸模式→壁纸池；solid→后台 backgroundSource
const render = computed(() => resolveBackground({
  mode: mode.value,
  source: webInfoStore.webInfo?.backgroundSource,
  randomCover: (webInfoStore.webInfo?.randomCover ?? []) as string[],
  backgroundImage: webInfoStore.webInfo?.backgroundImage ?? '',
  isDesktop: isDesktop.value,
}))

// 双缓冲交叉淡入（壁纸轮播）：front 为展示层，切换写入 back 层
const a = reactive({ src: '', show: false })
const b = reactive({ src: '', show: false })
let front = a
let idx = 0
let timer: ReturnType<typeof setInterval> | null = null
let media: MediaQueryList | null = null

const styleFor = (src: string) => ({ backgroundImage: src ? `url(${src})` : 'none' })

function showInitial(): void {
  idx = Math.floor(Math.random() * pool.value.length)
  front = a
  a.src = pool.value[idx]
  a.show = true
  b.show = false
}

function fadeTo(nextIdx: number): void {
  const back = front === a ? b : a
  idx = nextIdx
  back.src = pool.value[nextIdx]
  // 下一帧再换手，让新背景图先落位，opacity transition 才会播放淡入
  requestAnimationFrame(() => {
    back.show = true
    front.show = false
    front = back
  })
}

function stopCarousel(): void {
  if (timer) { clearInterval(timer); timer = null }
}

function syncCarousel(): void {
  stopCarousel()
  if (ui.wallpaperSettings.carousel && mode.value !== 'solid' && pool.value.length > 1) {
    timer = setInterval(() => fadeTo((idx + 1) % pool.value.length), 5000)
  }
}

// solid 静态单层：来源变化直接重写当前层；gradient 时隐图层、露底色渐变
function applySolid(): void {
  stopCarousel()
  const r = render.value
  const back = front === a ? b : a
  back.show = false
  front.src = r.kind === 'image' ? r.src : ''
  front.show = r.kind === 'image'
}

const onBreakpoint = (e: MediaQueryListEvent): void => { isDesktop.value = e.matches }

onMounted(() => {
  if (mode.value !== 'solid') showInitial()
  else applySolid()
  syncCarousel()
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    media = window.matchMedia(DESKTOP_MQ)
    if (typeof media.addEventListener === 'function') media.addEventListener('change', onBreakpoint)
  }
})

onBeforeUnmount(() => {
  stopCarousel()
  if (media && typeof media.removeEventListener === 'function') media.removeEventListener('change', onBreakpoint)
})

// solid 下 webInfo 异步到达/来源变化：重算静态层（无淡入，直接替换）
watch(render, () => {
  if (mode.value === 'solid') applySolid()
})

watch(mode, (v, old) => {
  if (v === 'solid') { applySolid(); return }
  // solid→壁纸：front 里还是 solid 来源图，从壁纸池重新起手
  if (old === 'solid') showInitial()
  syncCarousel()
})
watch(() => ui.wallpaperSettings.carousel, syncCarousel)
// 断点切换：壁纸模式同序号换到新组；solid 由 render 重算自动走 watch(render)
watch(isDesktop, () => {
  if (mode.value !== 'solid') { fadeTo(idx % pool.value.length); syncCarousel() }
})
</script>

<style scoped>
.background-layer {
  position: fixed;
  inset: 0;
  /* -1：唯一背景层，页面内容（树序在后）自然在其上 */
  z-index: -1;
  overflow: hidden;
  pointer-events: none;
}
.bg-base {
  position: absolute;
  inset: 0;
}
.bg-img {
  position: absolute;
  inset: 0;
  background-size: cover;
  background-position: center;
  opacity: 0;
  transition: opacity 1s ease;
}
.bg-img.bg-show { opacity: 1; }
/* 覆盖透明：磨砂遮罩压在背景上、内容之下 */
.bg-frost {
  position: absolute;
  inset: 0;
  backdrop-filter: blur(12px);
  background: color-mix(in srgb, var(--background) 55%, transparent);
}
@media (prefers-reduced-motion: reduce) {
  .bg-img { transition: none; }
}
</style>
