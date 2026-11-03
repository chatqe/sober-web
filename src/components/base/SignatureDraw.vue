<template>
  <div ref="hostRef" class="sig-draw" role="img" :aria-label="ariaLabel">
    <svg :viewBox="viewBox" preserveAspectRatio="xMidYMid meet">
      <g ref="groupRef" class="sig-strokes" :stroke-width="strokeWidth">
        <path v-for="(d, i) in strokes" :key="i" :d="d"/>
      </g>
    </svg>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

/**
 * 速写签名动画组件（复刻 ragnote.top .endcard-signature 机制）：
 * - 不使用 @keyframes，而是 JS 逐笔切换 path 内联 style，
 *   借助 transition: stroke-dashoffset 实现"串行书写"、反向"擦除"循环
 * - stroke-dasharray 取 getTotalLength() 的未取整值（L, L 两值写法）
 * - 书写时长 D 按笔画长度分配，擦除时长 D*0.72，与参考站公式一致
 * - IntersectionObserver 门控：离开视口冻结、回到视口续播
 * - prefers-reduced-motion 降级：直接显示完整签名，不循环
 */
const props = withDefaults(defineProps<{
  /** 笔画路径数组，每笔一条连续手写 path */
  strokes: string[]
  /** 签名含义文本，用于无障碍 aria-label */
  ariaLabel?: string
  /** SVG 视窗 */
  viewBox?: string
  /** 笔画宽度（viewBox 用户单位） */
  strokeWidth?: number
  /** 可见面积比例达到该值即视为进入视口 */
  intersectionRatio?: number
}>(), {
  ariaLabel: 'Signature',
  viewBox: '0 0 800 260',
  strokeWidth: 10,
  intersectionRatio: 0.4,
})

const hostRef = ref<HTMLElement | null>(null)
const groupRef = ref<SVGGElement | null>(null)

// 与参考站一致的时序常量
const GAP_DRAW = 130 // 书写笔画间隔
const HOLD_DONE = 820 // 写完后保持时长
const GAP_ERASE = 88 // 擦除笔画间隔（130*0.72）
const GAP_IDLE = 263 // 擦完后的空档

let timer = 0
let stopped = true // 暂停/卸载标志，在笔画边界中断循环
let disposed = false // 组件已卸载，禁止再启动循环
let lengths: number[] = []

// 中断安全的延时：stopped 置位后立即 reject，由循环捕获实现冻结
const sleep = (ms: number) => new Promise<void>((resolve, reject) => {
  timer = window.setTimeout(() => (stopped ? reject(new Error('stop')) : resolve()), ms)
})

// 参考站时长公式：按笔画长度分配，最短不低于 420ms
const durationOf = (length: number) => Math.min(1400, Math.max(420, Math.round(length * 0.9)))

// 基线样式：CSS 已让 path opacity:0，初始化时不闪现（参考站要点）
function setupPaths(): void {
  const paths = groupRef.value?.querySelectorAll('path') ?? []
  lengths = []
  paths.forEach((path, i) => {
    const l = path.getTotalLength()
    lengths.push(l)
    path.style.strokeDasharray = `${l}, ${l}`
    path.style.strokeDashoffset = `${l}`
    path.style.opacity = '0'
  })
}

// 书写一笔：dashoffset L->0 描边（stroke 模式无填充，等效参考站 fill 即时态）
async function drawOne(path: SVGPathElement, length: number): Promise<void> {
  const d = durationOf(length)
  path.style.transition = 'none'
  path.style.strokeDashoffset = `${length}`
  path.style.opacity = '1'
  void path.getBoundingClientRect() // 强制 reflow，确保 transition 生效
  path.style.transition = `stroke-dashoffset ${d}ms ease-in-out`
  path.style.strokeDashoffset = '0'
  await sleep(d)
}

// 擦除一笔：dashoffset 0->L，时长为书写的 0.72
async function eraseOne(path: SVGPathElement, length: number): Promise<void> {
  const d = Math.round(durationOf(length) * 0.72)
  path.style.transition = 'none'
  path.style.strokeDashoffset = '0'
  void path.getBoundingClientRect()
  path.style.transition = `stroke-dashoffset ${d}ms ease-in-out`
  path.style.strokeDashoffset = `${length}`
  await sleep(d)
  path.style.opacity = '0'
}

// 循环主体：串行书写 -> 保持 -> 反向擦除 -> 空档 -> 重来
async function runLoop(): Promise<void> {
  const paths = Array.from(groupRef.value?.querySelectorAll('path') ?? [])
  if (!paths.length) return
  // eslint-disable-next-line no-constant-condition
  while (true) {
    for (let i = 0; i < paths.length; i++) {
      await drawOne(paths[i], lengths[i])
      if (i < paths.length - 1) await sleep(GAP_DRAW)
    }
    await sleep(HOLD_DONE)
    for (let i = paths.length - 1; i >= 0; i--) {
      await eraseOne(paths[i], lengths[i])
      if (i > 0) await sleep(GAP_ERASE)
    }
    await sleep(GAP_IDLE)
  }
}

function start(): void {
  if (disposed || !stopped) return
  stopped = false
  runLoop().catch(() => { /* stopped 中断属预期流程，冻结在笔画边界即可 */ })
}

function pause(): void {
  stopped = true
  window.clearTimeout(timer)
}

// 无障碍降级：直接呈现完整签名
function showStatic(): void {
  const paths = groupRef.value?.querySelectorAll('path') ?? []
  paths.forEach((path) => {
    path.style.transition = 'none'
    path.style.strokeDashoffset = '0'
    path.style.opacity = '1'
  })
}

let io: IntersectionObserver | null = null
let mq: MediaQueryList | null = null

onMounted(() => {
  setupPaths()
  mq = window.matchMedia('(prefers-reduced-motion: reduce)')
  if (mq.matches) {
    showStatic()
    return
  }
  io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) start()
      else pause()
    }
  }, { threshold: [props.intersectionRatio] })
  if (hostRef.value) io.observe(hostRef.value)
})

onBeforeUnmount(() => {
  disposed = true
  pause()
  io?.disconnect()
})
</script>

<style scoped>
.sig-draw {
  width: 100%;
  height: 100%;
}

.sig-draw svg {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
  color: inherit;
}

.sig-draw path {
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  opacity: 0;
}
</style>
