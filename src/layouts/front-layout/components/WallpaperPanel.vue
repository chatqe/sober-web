<template>
  <div class="wp-panel">
    <div class="wp-section-title">壁纸模式</div>
    <div class="wp-modes" role="group" aria-label="壁纸模式">
      <button
        v-for="m in MODES"
        :key="m.value"
        type="button"
        class="wp-mode"
        :class="{ 'is-active': ui.wallpaperMode === m.value }"
        :aria-pressed="ui.wallpaperMode === m.value"
        @click="ui.setWallpaperMode(m.value)"
      >
        <el-icon><component :is="m.icon" /></el-icon>
        <span>{{ m.label }}</span>
      </button>
    </div>
    <div class="wp-section-title">壁纸设置</div>
    <label v-for="s in SETTINGS" :key="s.key" class="wp-row">
      <span class="wp-row-label">{{ s.label }}</span>
      <el-switch
        size="small"
        :model-value="ui.wallpaperSettings[s.key]"
        @update:model-value="(v: boolean) => ui.setWallpaperSetting(s.key, v)"
      />
    </label>
  </div>
</template>

<script setup lang="ts">
import { Postcard, Monitor, Crop, Brush } from '@element-plus/icons-vue'
import { useUiStore, type WallpaperMode, type WallpaperSettings } from '@/stores/modules/ui'

const ui = useUiStore()

const MODES: { value: WallpaperMode; label: string; icon: unknown }[] = [
  { value: 'banner', label: '横幅壁纸', icon: Postcard },
  { value: 'fullscreen', label: '全屏壁纸', icon: Monitor },
  { value: 'overlay', label: '覆盖透明', icon: Crop },
  { value: 'solid', label: '纯色背景', icon: Brush },
]

const SETTINGS: { key: keyof WallpaperSettings; label: string }[] = [
  { key: 'title', label: '首页壁纸标题' },
  { key: 'carousel', label: '壁纸轮播' },
  { key: 'waves', label: '水波纹动画' },
  { key: 'gradient', label: '渐变过渡' },
]
</script>

<style scoped>
.wp-section-title {
  margin: 4px 0 8px;
  font-size: 13px;
  color: var(--secondfont);
}

.wp-modes {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
  margin-bottom: 12px;
}

.wp-mode {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 8px 2px;
  border: 1px solid var(--borderColor);
  border-radius: 8px;
  background: var(--themeBackground);
  color: var(--fontColor);
  font-size: 12px;
  cursor: pointer;
  transition: border-color 0.2s, color 0.2s;
}

.wp-mode:hover { border-color: var(--primary-blue); }

.wp-mode.is-active {
  border-color: var(--primary-blue);
  color: var(--primary-blue);
  box-shadow: 0 0 0 1px var(--primary-blue);
}

.wp-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 0;
  font-size: 14px;
  cursor: pointer;
}

@media (prefers-reduced-motion: reduce) {
  .wp-mode { transition: none; }
}
</style>
