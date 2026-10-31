/**
 * 鼠标点击文字飘出特效（高性能版）
 *
 * 由 src/utils/live2d.js 的 mouseAnimation() 迁移改写：
 *  1) 去掉 jQuery 依赖（live2d.js 整体未启用且原实现依赖全局 $，在 Vue 应用中跑不起来）；
 *  2) 采用大厂主流做法——只动画 transform / opacity（走 GPU 合成层，不触发重排/重绘），
 *     避免逐帧修改 top/left 造成的 layout thrashing；
 *  3) 对象池 + 并发上限 + 动画结束自动回收，杜绝每次点击都 new/remove DOM 带来的 GC 抖动；
 *  4) 尊重 prefers-reduced-motion，无障碍降级为原地淡出。
 *
 * 用法：const destroy = enableMouseClickEffect(); // 关闭时调用 destroy()
 */

// 循环展示的文案（社会主义核心价值观）
const WORDS = ['富强', '民主', '文明', '和谐', '自由', '平等', '公正', '法治', '爱国', '敬业', '诚信', '友善']
// 随机配色，比单一红色更灵动
const COLORS = ['#ff6651', '#ff4757', '#ffa502', '#2ed573', '#1e90ff', '#a55eea', '#ff6b81']
// 同屏最大飘字数，超过则忽略新点击，防止极端连点拖垮合成层
const MAX_ACTIVE = 24

export default function enableMouseClickEffect() {
  if (typeof document === 'undefined') return () => {}

  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

  let idx = 0
  const pool = []
  const active = new Set()

  function acquire() {
    const el = pool.pop() || document.createElement('span')
    el.textContent = ''
    // 清理上一轮可能残留的动画，避免叠加
    el.getAnimations?.().forEach(a => a.cancel())
    return el
  }

  function release(el) {
    el.remove()
    el.textContent = ''
    if (pool.length < MAX_ACTIVE) pool.push(el)
  }

  function handler(e) {
    if (active.size >= MAX_ACTIVE) return

    const x = e.clientX
    const y = e.clientY
    const span = acquire()
    span.textContent = WORDS[idx]
    idx = (idx + 1) % WORDS.length

    const color = COLORS[(Math.random() * COLORS.length) | 0]
    // base 定位用 left/top 一次性设定；动画只改 transform/opacity，不碰布局属性
    span.style.cssText =
      'position:fixed;' +
      `left:${x}px;top:${y}px;` +
      'transform:translate(-50%,-50%);' +
      'z-index:1000;pointer-events:none;' +
      'font-weight:700;font-size:18px;white-space:nowrap;' +
      `color:${color};text-shadow:0 1px 2px rgba(0,0,0,0.15);` +
      'will-change:transform,opacity;'

    document.body.appendChild(span)
    active.add(span)

    const dx = Math.random() * 40 - 20 // -20 ~ 20px 轻微横向漂移
    const frames = reduceMotion
      ? [{ opacity: 1 }, { opacity: 0 }]
      : [
          { transform: 'translate(-50%,-50%) scale(0.8)', opacity: 1 },
          { transform: `translate(calc(-50% + ${dx}px), calc(-50% - 120px)) scale(1.1)`, opacity: 0 },
        ]
    const duration = reduceMotion ? 500 : 1100 + Math.random() * 400

    const anim = span.animate(frames, {
      duration,
      easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)',
      fill: 'forwards',
    })
    const done = () => {
      active.delete(span)
      release(span)
    }
    anim.onfinish = done
    anim.oncancel = done
  }

  document.addEventListener('click', handler, { passive: true })

  return function destroy() {
    document.removeEventListener('click', handler)
    active.forEach(el => el.remove())
    active.clear()
    pool.length = 0
  }
}
