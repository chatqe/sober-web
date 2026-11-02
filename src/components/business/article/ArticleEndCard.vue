<template>
  <div class="article-endcard">
    <div class="endcard-main">
      <h2 class="endcard-title">{{ title }}</h2>
      <a class="endcard-url" :href="url" target="_blank" rel="noopener noreferrer">{{ url }}</a>
      <dl class="endcard-meta">
        <div class="endcard-meta-item">
          <dt>Author</dt>
          <dd>{{ author }}</dd>
        </div>
        <div class="endcard-meta-item">
          <dt>Published at</dt>
          <dd>{{ publishedAt }}</dd>
        </div>
        <div class="endcard-meta-item">
          <dt>Copyright</dt>
          <dd>
            <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh"
               target="_blank" rel="noopener noreferrer"
               @click.prevent="$emit('showCopyright')">CC BY-NC-SA 4.0</a>
          </dd>
        </div>
      </dl>
      <div class="endcard-actions">
        <button class="endcard-action" type="button" title="复制链接" aria-label="复制链接" @click="$emit('copyLink')">
          <!-- mingcute link-2 图标（与参考站同图标集） -->
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1.5em" height="1.5em" aria-hidden="true">
            <path fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2"
                  d="m11.646 5.989l-1.414-1.414a4 4 0 1 0-5.657 5.656l2.829 2.829a4 4 0 0 0 5.657 0m-.707 4.95l1.414 1.414a4 4 0 1 0 5.657-5.657l-2.829-2.828a4 4 0 0 0-5.657 0"/>
          </svg>
        </button>
        <button class="endcard-action" type="button" title="版权声明" aria-label="版权声明" @click="$emit('showCopyright')">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1.5em" height="1.5em" aria-hidden="true">
            <path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M12 8v4m0 4h.01M12 21a9 9 0 1 1 0-18a9 9 0 0 1 0 18Z"/>
          </svg>
        </button>
        <div class="endcard-brand" aria-hidden="true">
          <div class="endcard-mark"> © </div>
          <div class="endcard-signature">
            <SignatureDraw :strokes="signatureStrokes" aria-label="Joy Shen"
                           viewBox="0 0 800 260" :stroke-width="10"/>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * 文章末尾卡片：1:1 复刻 ragnote.top .article-endcard
 * - 布局要点：非左右分栏，右半签名 .endcard-brand 为 position:absolute，
 *   靠容器 padding-right:300px 预留空间形成"左文右签名"视觉
 * - 字段标签为英文：Author / Published at / Copyright
 * - 签名动画见 SignatureDraw 组件（stroke-dashoffset + transition 循环速写）
 */
defineProps<{
  title: string
  url: string
  author: string
  publishedAt: string
}>()

defineEmits<{
  copyLink: []
  showCopyright: []
}>()

// 'Joy Shen' 手写笔画数据：每笔一条连续 path（M + 绝对 cubic Bézier），
// 模拟连笔草书书写顺序：J → o → y → y 横笔 → S → h → e → n+收尾甩线
const signatureStrokes: string[] = [
  // J：上挑入笔 -> 主竖 -> 下环左钩
  'M 118,100 C 138,82 164,76 176,90 C 188,104 178,140 166,176 C 154,212 148,240 128,252 C 108,264 84,256 78,240 C 72,224 86,214 104,216 C 128,219 152,214 172,200',
  // o：入笔小弧 + 闭合椭圆
  'M 176,196 C 190,186 200,174 210,160 C 234,140 266,144 270,168 C 274,192 250,214 226,212 C 208,210 196,204 188,198',
  // y：短碗下探 + 长下环甩尾
  'M 262,154 C 266,176 264,194 254,206 C 244,218 230,216 228,200 C 226,184 238,166 252,152 C 266,138 280,128 290,122 C 284,160 276,200 262,232 C 248,264 224,280 196,276 C 176,273 164,262 160,250',
  // y 横笔（草书贯穿饰线）
  'M 148,144 C 186,132 238,130 286,136',
  // S：大写花体，顶弧 -> 对角 -> 底弧出笔
  'M 452,104 C 432,84 398,80 378,94 C 358,108 360,132 382,148 C 404,164 430,176 442,194 C 454,212 446,238 420,246 C 394,254 368,244 356,228',
  // h：下笔竖 -> 回挑 -> 肩弧 -> 落基线
  'M 498,86 C 488,124 478,170 470,214 C 466,236 462,248 454,254 C 470,246 480,228 486,206 C 492,184 498,164 508,152 C 524,142 542,148 548,164 C 554,180 550,200 546,214',
  // e：小圈连笔
  'M 546,214 C 556,200 570,186 584,178 C 600,170 608,182 600,196 C 592,210 576,218 572,210 C 568,202 582,198 596,202 C 608,206 616,210 622,214',
  // n + 收尾甩线：肩弧 -> 落笔 -> 右下延展 -> 回勾
  'M 622,214 C 628,196 636,178 648,166 C 660,154 676,156 680,172 C 684,188 678,204 674,214 C 684,198 696,180 710,170 C 726,160 740,166 742,182 C 744,198 738,210 734,218 C 756,208 776,198 790,202 C 774,212 748,220 716,222',
]
</script>

<style scoped>
/* 以下数值取自参考站 .article-endcard 实测样式，颜色映射到本项目语义变量：
   --text-primary -> --articleFontColor，--text-secondary -> --articleGreyFontColor，
   --bg-card/--bg-secondary -> --favoriteBg，--border-primary -> --borderColor */
.article-endcard {
  position: relative;
  z-index: 1;
  display: flex;
  justify-content: space-between;
  gap: 28px;
  padding: 16px 300px 14px 24px;
  border: 1px solid color-mix(in srgb, var(--borderColor) 88%, transparent);
  border-radius: 18px;
  background: var(--favoriteBg);
  overflow: hidden;
  margin: 8px 0 28px;
}

.endcard-main {
  min-width: 0;
  flex: 1 1 auto;
}

.endcard-title {
  margin: 0 0 6px;
  color: var(--articleFontColor);
  font-size: 20px;
  font-weight: 500;
  line-height: 1.35;
  letter-spacing: 0;
}

.endcard-url {
  display: block;
  max-width: 100%;
  margin-bottom: 12px;
  color: var(--articleGreyFontColor);
  font-size: 16px;
  line-height: 1.45;
  text-decoration: none;
  overflow-wrap: anywhere;
}

.endcard-url:hover,
.endcard-meta a:hover {
  color: var(--articleFontColor);
}

.endcard-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 24px 40px;
  margin: 0 0 12px;
}

.endcard-meta-item {
  min-width: 128px;
}

.endcard-meta dt {
  margin: 0 0 6px;
  color: var(--articleGreyFontColor);
  font-size: 16px;
  font-weight: 500;
  line-height: 1.2;
}

.endcard-meta dd {
  margin: 0;
  color: var(--articleFontColor);
  font-size: 14px;
  line-height: 1.45;
}

.endcard-meta a {
  color: inherit;
  cursor: pointer;
  text-decoration-line: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 3px;
}

.endcard-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.endcard-action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border: 0;
  border-radius: 999px;
  background: color-mix(in srgb, var(--articleGreyFontColor) 12%, transparent);
  color: var(--articleGreyFontColor);
  cursor: pointer;
  text-decoration: none;
  font-size: 17px;
  transition: background 0.18s ease, color 0.18s ease, transform 0.18s ease;
}

.endcard-action svg {
  letter-spacing: 0;
}

.endcard-action:hover,
.endcard-action:focus-visible {
  background: color-mix(in srgb, var(--articleFontColor) 10%, transparent);
  color: var(--articleFontColor);
  outline: none;
  transform: translateY(-1px);
}

/* 右半签名区：absolute 逃逸定位（包含块为 .article-endcard），与 padding-right 硬耦合 */
.endcard-brand {
  position: absolute;
  right: 16px;
  bottom: 12px;
  width: 246px;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 104px;
  color: var(--articleFontColor);
  pointer-events: none;
}

/* 大号浅色 © 水印，top 负值被容器 overflow:hidden 裁切是参考站有意效果 */
.endcard-mark {
  flex: 0 0 auto;
  position: absolute;
  top: -6px;
  right: 8px;
  color: color-mix(in srgb, var(--articleFontColor) 10%, transparent);
  font-size: 66px;
  font-weight: 500;
  line-height: 1;
}

.endcard-signature {
  position: relative;
  z-index: 1;
  width: min(230px, 100%);
  aspect-ratio: 800 / 260;
  color: var(--articleFontColor);
}

/* 移动端：签名区从 absolute 回落到 relative（参考站 768px 断点行为） */
@media screen and (max-width: 768px) {
  .article-endcard {
    flex-direction: column;
    gap: 10px;
    padding: 16px 16px 14px;
    border-radius: 14px;
  }

  .endcard-title {
    font-size: 17px;
  }

  .endcard-url {
    display: none;
  }

  .endcard-meta {
    display: grid;
    grid-template-columns: minmax(0, 0.9fr) minmax(0, 1fr) minmax(0, 1.35fr);
    align-items: start;
    gap: 10px;
    margin-bottom: 14px;
  }

  .endcard-meta-item {
    min-width: 0;
  }

  .endcard-meta dt {
    margin-bottom: 5px;
    font-size: 12px;
    white-space: nowrap;
  }

  .endcard-meta dd {
    font-size: 12px;
    line-height: 1.4;
    overflow-wrap: anywhere;
  }

  .endcard-brand {
    position: relative;
    width: 104px;
    min-height: 0;
    margin-left: auto;
  }

  .endcard-mark {
    top: -4px;
    right: 0;
    font-size: 26px;
    opacity: 0.6;
  }

  .endcard-signature {
    width: 104px;
  }

  /* 移动端签名缩到 104px，等比笔画仅 ~1.3px 太细；
     CSS stroke-width 优先于 presentation attribute，补偿到视觉 ~2.8px */
  .endcard-signature :deep(path) {
    stroke-width: 24;
  }

  .endcard-actions {
    gap: 10px;
  }

  .endcard-action {
    width: 38px;
    height: 38px;
    font-size: 16px;
  }
}
</style>
