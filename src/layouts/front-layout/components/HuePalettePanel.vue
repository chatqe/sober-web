<template>
  <div class="hue-palette">
    <div class="hue-palette__header">
      <span class="hue-palette__title">主题色相</span>
      <button
        v-if="ui.frontHue !== DEFAULT_FRONT_HUE"
        type="button"
        class="hue-palette__reset"
        @click="ui.setFrontHue(DEFAULT_FRONT_HUE)"
      >恢复默认</button>
      <span class="hue-palette__value">{{ ui.frontHue }}°</span>
    </div>
    <input
      class="hue-slider"
      type="range"
      min="0"
      max="360"
      step="0.5"
      :value="ui.frontHue"
      aria-label="主题色相"
      :aria-valuetext="`色相 ${ui.frontHue} 度`"
      @input="onInput"
    />
  </div>
</template>

<script setup lang="ts">
import { DEFAULT_FRONT_HUE, useUiStore } from '@/stores/modules/ui'

const ui = useUiStore()

function onInput(e: Event): void {
  const v = Number((e.target as HTMLInputElement).value)
  if (Number.isFinite(v)) ui.setFrontHue(v)
}
</script>

<style scoped>
/* 全色相渐变与白底滑块复刻 Firefly display-settings.css（MIT, CuteLeaf/Firefly）的色相条样式 */
.hue-palette { width: 100%; }
.hue-palette__header {
  display: flex; align-items: center; gap: 8px;
  margin-bottom: 6px; font-size: 13px; color: var(--fontColor);
}
.hue-palette__title { font-weight: 600; }
.hue-palette__value { margin-left: auto; font-weight: 600; font-variant-numeric: tabular-nums; }
.hue-palette__reset {
  border: none; cursor: pointer; font-size: 12px; padding: 2px 8px;
  border-radius: 6px; background: var(--favoriteBg); color: var(--fontColor);
}
.hue-slider {
  -webkit-appearance: none; appearance: none;
  width: 100%; height: 12px; border-radius: 999px; border: none; cursor: pointer;
  background-image: linear-gradient(to right,
    oklch(0.8 0.1 0), oklch(0.8 0.1 30), oklch(0.8 0.1 60), oklch(0.8 0.1 90),
    oklch(0.8 0.1 120), oklch(0.8 0.1 150), oklch(0.8 0.1 180), oklch(0.8 0.1 210),
    oklch(0.8 0.1 240), oklch(0.8 0.1 270), oklch(0.8 0.1 300), oklch(0.8 0.1 330),
    oklch(0.8 0.1 360));
}
.hue-slider::-webkit-slider-thumb {
  -webkit-appearance: none; height: 16px; width: 8px; border-radius: 3px;
  /* 色相条不随主题翻转，拇指用恒白 token --white（非硬编码浅色背景）+ 描边保证两主题下可见 */
  background: var(--white); box-shadow: 0 0 0 1px var(--borderColor);
}
.hue-slider::-moz-range-thumb {
  height: 16px; width: 8px; border-radius: 3px; border: none;
  background: var(--white); box-shadow: 0 0 0 1px var(--borderColor);
}
.hue-slider:focus-visible { outline: 2px solid var(--primary-blue); outline-offset: 2px; }
@media (prefers-reduced-motion: no-preference) {
  .hue-palette__reset { transition: background 0.2s; }
}
</style>
