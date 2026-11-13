<template>
  <!-- 全局壁纸层：solid 模式不渲染任何内容（现网零漂移），模式由 html[data-wallpaper-mode] 驱动 -->
  <div v-if="mode !== 'solid'" class="wallpaper-layer" :class="`wp-${mode}`" aria-hidden="true">
    <div class="wp-img" :class="{ 'wp-show': a.show }" :style="bg(a.src)"></div>
    <div class="wp-img" :class="{ 'wp-show': b.show }" :style="bg(b.src)"></div>
    <div v-if="mode === 'overlay'" class="wp-frost"></div>
    <!-- 波浪仅横幅模式提供（banner 底缘衔接旧首页观感）；
         fullscreen 为沉浸式整页壁纸，中间不应出现波浪白带接缝（用户反馈） -->
    <div v-if="mode === 'banner' && ui.wallpaperSettings.waves" class="wp-waves">
      <div class="wp-wave wp-wave1"></div>
      <div class="wp-wave wp-wave2"></div>
    </div>
    <div v-else-if="mode === 'banner' && ui.wallpaperSettings.gradient" class="wp-gradient"></div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useUiStore } from '@/stores/modules/ui'
import { DESKTOP_WALLPAPERS, MOBILE_WALLPAPERS } from './wallpapers'

const ui = useUiStore()
const mode = computed(() => ui.effectiveWallpaperMode)
const bg = (src: string) => ({ backgroundImage: src ? `url(${src})` : 'none' })

// 断点与 uiStore.setMobile(window.innerWidth < 1100) 同口径
const DESKTOP_MQ = '(min-width: 1100px)'
const isDesktop = ref(typeof window === 'undefined' || typeof window.matchMedia !== 'function'
  ? true : window.matchMedia(DESKTOP_MQ).matches)
const pool = computed(() => (isDesktop.value ? DESKTOP_WALLPAPERS : MOBILE_WALLPAPERS))

// 双缓冲交叉淡入（复刻 Firefly fade 轮播）：front 为展示层，切换写入 back 层
const a = reactive({ src: '', show: false })
const b = reactive({ src: '', show: false })
let front = a
let idx = 0
let timer: ReturnType<typeof setInterval> | null = null
let media: MediaQueryList | null = null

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

function syncCarousel(): void {
  if (timer) { clearInterval(timer); timer = null }
  if (ui.wallpaperSettings.carousel && mode.value !== 'solid' && pool.value.length > 1) {
    timer = setInterval(() => fadeTo((idx + 1) % pool.value.length), 5000)
  }
}

const onBreakpoint = (e: MediaQueryListEvent): void => { isDesktop.value = e.matches }

onMounted(() => {
  if (mode.value !== 'solid') showInitial()
  syncCarousel()
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    media = window.matchMedia(DESKTOP_MQ)
    if (typeof media.addEventListener === 'function') media.addEventListener('change', onBreakpoint)
  }
})

onBeforeUnmount(() => {
  if (timer) clearInterval(timer)
  if (media && typeof media.removeEventListener === 'function') media.removeEventListener('change', onBreakpoint)
})

watch(mode, (v) => {
  // solid → 任意：可能从未初始化（首屏即 solid）；任意 → solid：清 timer 即可，层被 v-if 移除
  if (v !== 'solid' && !front.src) showInitial()
  syncCarousel()
})
watch(() => ui.wallpaperSettings.carousel, syncCarousel)
// 断点切换：同序号换到新组对应图
watch(isDesktop, () => { if (mode.value !== 'solid' && front.src) fadeTo(idx % pool.value.length); syncCarousel() })
</script>

<style scoped>
.wallpaper-layer {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  /* -1：与页面渐变背景伪元素（.index-container::before 等，同为 -1）同层但树序在后，
     能盖住渐变又不拦内容；solid 模式下本组件不渲染，渐变照常 */
  z-index: -1;
  overflow: hidden;
  pointer-events: none;
}
.wp-banner { height: calc(45vh + 60px); animation: wp-banner-rise 0.8s ease-out; }
.wp-fullscreen,
.wp-overlay { height: 100vh; }

.wp-img {
  position: absolute;
  inset: 0;
  background-size: cover;
  background-position: center;
  opacity: 0;
  transition: opacity 1s ease;
}
.wp-img.wp-show { opacity: 1; }

/* 覆盖透明：磨砂遮罩压在壁纸上、内容之下 */
.wp-frost {
  position: absolute;
  inset: 0;
  backdrop-filter: blur(12px);
  background: color-mix(in srgb, var(--background) 55%, transparent);
}

/* 渐变过渡带：仅横幅模式需要（banner 底缘融入页面背景）；全屏/覆盖透壁纸整页可见，无底缘可过渡 */
.wp-gradient {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 12vh;
  background: linear-gradient(to bottom, transparent, var(--background));
}

/* 水波纹：复用 color.css 的 --bannerWave1/2 平移贴图（waves 开启时取代渐变带） */
.wp-waves {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 100px;
  overflow: hidden;
}
.wp-wave {
  position: absolute;
  bottom: 0;
  left: 0;
  animation: wp-drift 120s linear infinite;
}
.wp-wave1 { width: 200%; height: 84px; background: var(--bannerWave1); }
.wp-wave2 { width: 400%; height: 100px; background: var(--bannerWave2); opacity: 0.8; }

/* 横幅壁纸入场：切换/挂载时整块从下浮起（旧首页 header-effect 同款观感） */
@keyframes wp-banner-rise {
  from {
    transform: translateY(60px);
    opacity: 0;
  }
  to {
    transform: none;
    opacity: 1;
  }
}

@keyframes wp-drift {
  from { transform: translateX(0); }
  to { transform: translateX(-50%); }
}

@media (prefers-reduced-motion: reduce) {
  .wp-img { transition: none; }
  .wp-wave { animation: none; }
  .wp-banner { animation: none; }
}
</style>
