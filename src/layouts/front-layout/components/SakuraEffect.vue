<template>
  <!-- 樱花飘落特效：纯 canvas 绘制花瓣，浮于内容之上、不拦交互 -->
  <canvas ref="canvasRef" class="sakura-canvas" aria-hidden="true"></canvas>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

// 参数对齐 Firefly SakuraEffect 默认：数量 30、尺寸 40*s（s∈[0.6,1.2]）、淡出 0.01
const PETAL_COUNT = 30
const BASE_SIZE = 40
const FADE_SPEED = 0.01
const PETAL_COLOR = '#FFB7C5'

interface Petal {
  x: number; y: number
  size: number; alpha: number
  vy: number; vx: number
  rot: number; vr: number
  fade: number // 负值=淡出中，重置而非删除（Firefly limitTimes 简化版）
}

const canvasRef = ref<HTMLCanvasElement | null>(null)
let ctx: CanvasRenderingContext2D | null = null
let raf = 0
let resizeRaf = 0
let petals: Petal[] = []
let destroyed = false

const rand = (min: number, max: number) => min + Math.random() * (max - min)

function makePetal(fromTop: boolean): Petal {
  const w = window.innerWidth
  const h = window.innerHeight
  return {
    x: rand(0, w),
    y: fromTop ? rand(-h * 0.2, 0) : rand(-h * 0.2, h),
    size: BASE_SIZE * rand(0.6, 1.2),
    alpha: rand(0.3, 0.7),
    vy: rand(1, 3),
    vx: rand(-1, 1),
    rot: rand(0, Math.PI * 2),
    vr: rand(-0.05, 0.05),
    fade: 0,
  }
}

function resetPetal(p: Petal): void {
  const fresh = makePetal(true)
  Object.assign(p, fresh, { fade: 0 })
}

function resize(): void {
  const c = canvasRef.value
  if (!c) return
  c.width = window.innerWidth
  c.height = window.innerHeight
}

function drawPetal(p: Petal): void {
  if (!ctx) return
  const s = p.size
  ctx.save()
  ctx.translate(p.x, p.y)
  ctx.rotate(p.rot)
  ctx.globalAlpha = Math.max(0, p.alpha - p.fade)
  ctx.fillStyle = PETAL_COLOR
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.bezierCurveTo(s * 0.5, -s * 0.45, s, -s * 0.1, s * 0.55, s * 0.35)
  ctx.bezierCurveTo(s * 0.3, s * 0.6, 0, s * 0.35, 0, 0)
  ctx.fill()
  ctx.restore()
}

function frame(): void {
  if (destroyed || !ctx || !canvasRef.value) return
  const w = canvasRef.value.width
  const h = canvasRef.value.height
  ctx.clearRect(0, 0, w, h)
  for (const p of petals) {
    p.x += p.vx
    p.y += p.vy
    p.rot += p.vr
    // 出屏或淡尽即重置（顶部或侧边重新进入）
    if (p.y > h + p.size || p.x < -p.size || p.x > w + p.size) { resetPetal(p); continue }
    if (p.fade > 0 || p.alpha - p.fade < 0.05) {
      p.fade += FADE_SPEED
      if (p.alpha - p.fade <= 0) { resetPetal(p); continue }
    }
    drawPetal(p)
  }
  raf = requestAnimationFrame(frame)
}

const onResize = (): void => {
  cancelAnimationFrame(resizeRaf)
  resizeRaf = requestAnimationFrame(resize)
}

onMounted(() => {
  // 无障碍降级：系统「减少动态效果」时不启动（与项目动效规范一致）
  if (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const c = canvasRef.value
  if (!c) return
  ctx = c.getContext('2d')
  if (!ctx) return
  resize()
  petals = Array.from({ length: PETAL_COUNT }, () => makePetal(false))
  raf = requestAnimationFrame(frame)
  window.addEventListener('resize', onResize)
})

onBeforeUnmount(() => {
  destroyed = true
  cancelAnimationFrame(raf)
  cancelAnimationFrame(resizeRaf)
  window.removeEventListener('resize', onResize)
})
</script>

<style scoped>
.sakura-canvas {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 999;
}
</style>
