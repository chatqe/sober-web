<template>
  <div class="toolButton">
    <div
      class="backTop"
      :class="{ 'is-showing-arrow': showArrow }"
      v-if="show"
      role="button"
      tabindex="0"
      title="回到顶部"
      aria-label="回到顶部"
      @click="$emit('click')"
      @keyup.enter="$emit('click')"
    >
      <!-- 果冻式回到顶部：默认显示滚动进度百分比，悬停/触发时切换为向上箭头 -->
      <span class="scroll-top-progress" aria-hidden="true">{{ percent }}</span>
      <svg
        class="scroll-top-icon"
        viewBox="0 0 24 24"
        width="22"
        height="22"
        aria-hidden="true"
      >
        <path
          fill="none"
          stroke="currentColor"
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2"
          d="M6.343 14.657L12 9l5.657 5.657"
        />
      </svg>
    </div>

    <el-popover placement="left" :close-delay="500" trigger="hover" :width="280" @hide="settingTab = 'appearance'">
      <template #reference>
        <div>
          <IconEpTools class="iconRotate tools-icon" />
        </div>
      </template>
      <div class="setting-tabs" role="tablist" aria-label="外观设置">
        <button
          v-for="t in TABS"
          :key="t.value"
          type="button"
          role="tab"
          class="setting-tab"
          :class="{ 'is-active': settingTab === t.value }"
          :aria-selected="settingTab === t.value"
          @click="settingTab = t.value"
        >
          <el-icon><component :is="t.icon" /></el-icon>
          <span>{{ t.label }}</span>
        </button>
      </div>
      <!-- 外观 Tab：主题/点击特效图标行 + 色相滑块 -->
      <div v-show="settingTab === 'appearance'">
        <div class="my-setting">
          <div>
            <!-- 三态循环 light→dark→auto：图标按实际生效值呈现（深显太阳、浅显月亮），标题提示当前意图 -->
            <el-icon
              :class="{ 'iconRotate': true, 'is-auto': uiStore.themeModes.front === 'auto' }"
              :title="`主题：${{ light: '浅色', dark: '深色', auto: '跟随系统' }[uiStore.themeModes.front]}（点击切换）`"
              @click="uiStore.cycleThemeMode()"
            >
              <Sunny v-if="uiStore.isDarkFor('front')" />
              <Moon v-else />
            </el-icon>
          </div>
          <div>
            <el-icon
              :class="{ 'is-active': uiStore.mouseAnimation }"
              :title="uiStore.mouseAnimation ? '点击特效已开启' : '点击特效未开启'"
              :aria-pressed="uiStore.mouseAnimation"
              @click="uiStore.toggleMouseAnimation()"
            >
              <MagicStick />
            </el-icon>
          </div>
        </div>
        <HuePalettePanel class="hue-panel" />
      </div>
      <WallpaperPanel v-if="settingTab === 'wallpaper'" />
      <EffectPanel v-if="settingTab === 'effects'" />
    </el-popover>
  </div>
</template>

<script setup lang="ts">
import { Sunny, Moon, MagicStick, Brush, Picture, Cherry } from '@element-plus/icons-vue'
import { computed, ref } from 'vue'
import { useUiStore } from '@/stores/modules/ui'
import { useScrollStore } from '@/stores/modules/scroll'
import HuePalettePanel from './HuePalettePanel.vue'
import WallpaperPanel from './WallpaperPanel.vue'
import EffectPanel from './EffectPanel.vue'

defineProps<{
  show: boolean
}>()

defineEmits<{
  click: []
}>()

const uiStore = useUiStore()
const scrollStore = useScrollStore()

// 设置弹层 Tab：不持久化，弹层关闭复位「外观」（@hide）
type SettingTab = 'appearance' | 'wallpaper' | 'effects'
const settingTab = ref<SettingTab>('appearance')
const TABS: { value: SettingTab; label: string; icon: unknown }[] = [
  { value: 'appearance', label: '外观', icon: Brush },
  { value: 'wallpaper', label: '壁纸', icon: Picture },
  { value: 'effects', label: '特效', icon: Cherry },
]

// 滚动进度百分比（借鉴 ragnote 回到顶部控件的滚动进度展示）
const percent = computed(() => `${Math.round(scrollStore.progress * 100)}%`)
// 上滑（未回顶部）时展示回到顶部箭头，下滑时展示进度百分比
const showArrow = computed(() => scrollStore.direction === 'up')
</script>

<style scoped>
.toolButton {
  right: 6vh;
  bottom: 3vh;
  animation: slide-bottom 0.5s ease-in-out both;
  cursor: pointer;
  font-size: 25px;
  position: fixed;
  z-index: 100;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

/* 果冻式回到顶部（借鉴 ragnote .scroll-top-control）：
   默认显示滚动进度，悬停时隐藏百分比、露出向上箭头，并播放一次挤压变形动画 */
.backTop {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border: 2px solid transparent;
  border-radius: 50%;
  background: var(--favoriteBg);
  /* 使用随主题翻转的语义色，深色下自动变浅色（修复原先 --black 不随主题变化） */
  color: var(--fontColor);
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.12);
  transform-origin: center;
  transition: transform 0.3s, border-color 0.3s, background 0.3s, color 0.3s;
}

.backTop:hover {
  border-color: var(--borderColor);
  color: var(--themeBackground);
  animation: jelly-squash 0.38s ease;
}

.scroll-top-progress,
.scroll-top-icon {
  grid-area: 1 / 1;
  transition: opacity 0.15s;
}

.scroll-top-progress {
  font-size: 13px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
}

.scroll-top-icon {
  opacity: 0;
}

.backTop:hover .scroll-top-progress {
  opacity: 0;
}

.backTop:hover .scroll-top-icon {
  opacity: 1;
}

/* 方向驱动：上滑时默认展示箭头（无需悬停），下滑时展示百分比 */
.backTop.is-showing-arrow .scroll-top-progress {
  opacity: 0;
}

.backTop.is-showing-arrow .scroll-top-icon {
  opacity: 1;
}

@keyframes jelly-squash {
  0%,
  100% {
    transform: scale(1, 1);
  }
  25% {
    transform: scale(0.96, 1.04);
  }
  50% {
    transform: scale(1.03, 0.97);
  }
  75% {
    transform: scale(0.99, 1.02);
  }
}

/* 无障碍降级：系统开启减少动态效果时不播放挤压动画 */
@media (prefers-reduced-motion: reduce) {
  .backTop:hover {
    animation: none;
  }
  .toolButton {
    animation: none;
  }
}

.tools-icon {
  color: var(--fontColor);
  width: 26px;
  height: 26px;
}

.my-setting {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-around;
  cursor: pointer;
  font-size: 26px;
}

.my-setting div {
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.my-setting i {
  padding: 5px;
  border-radius: 8px;
  transition: color 0.2s, background 0.2s, box-shadow 0.2s;
}

.my-setting i:hover {
  color: var(--themeBackground);
}

/* 点击特效已启用：图标高亮 + 背景胶囊 + 外光晕，与未启用区分 */
.my-setting i.is-active {
  color: var(--themeBackground);
  background: color-mix(in srgb, var(--themeBackground) 18%, transparent);
  box-shadow: 0 0 8px color-mix(in srgb, var(--themeBackground) 45%, transparent);
}

/* 主题意图为“跟随系统”：描边胶囊提示 auto 态，与手动锁定浅/深区分 */
.my-setting i.is-auto {
  box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--themeBackground) 55%, transparent);
}

/* 调色盘面板：脱离图标字号上下文，独立排版 */
.hue-panel {
  flex-basis: 100%;
  margin-top: 10px;
  font-size: 16px;
}

/* 三 Tab 栏：底部指示线标记当前面板 */
.setting-tabs {
  display: flex;
  gap: 6px;
  margin-bottom: 10px;
  border-bottom: 1px solid var(--borderColor);
}

.setting-tab {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 6px 10px;
  border: 0;
  border-bottom: 2px solid transparent;
  background: transparent;
  color: var(--secondfont);
  font-size: 14px;
  cursor: pointer;
  transition: color 0.2s, border-color 0.2s;
}

.setting-tab.is-active {
  color: var(--primary-blue);
  border-bottom-color: var(--primary-blue);
}

@media (prefers-reduced-motion: reduce) {
  .setting-tab {
    transition: none;
  }
}

@media screen and (max-width: 400px) {
  .toolButton {
    right: 0.5vh;
  }
}
</style>
