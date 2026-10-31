<template>
  <component :is="to ? 'RouterLink' : 'button'"
             :class="['page-navigation', { 'is-forward': direction === 'forward' }]"
             :to="to" :type="to ? undefined : 'button'" :aria-label="label"
             @click="onClick">
    <svg class="navigation-arrow" viewBox="0 0 24 24" width="16" height="16"
         fill="none" stroke="currentColor" stroke-width="2.5"
         stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <polyline v-if="direction === 'back'" points="10 6 4 12 10 18"/>
      <polyline v-else points="14 6 20 12 14 18"/>
      <line class="navigation-shaft" x1="4" y1="12" x2="20" y2="12"/>
    </svg>
    <span class="navigation-label">{{ label }}</span>
  </component>
</template>

<script setup lang="ts">
// 复刻 ragnote.top .archive-header-actions 中返回/前进按钮的样式与按压缩动效
const props = withDefaults(defineProps<{
  direction?: 'back' | 'forward'
  label?: string
  to?: string
}>(), {
  direction: 'back',
  label: 'Back',
})

const emit = defineEmits<{ (e: 'click'): void }>()

const onClick = (): void => {
  if (!props.to) emit('click')
}
</script>

<style scoped>
.page-navigation {
  --navigation-inset: 4px;
  position: relative;
  isolation: isolate;
  display: inline-flex;
  align-items: center;
  box-sizing: border-box;
  flex-shrink: 0;
  width: 104px;
  min-height: 36px;
  padding: 0 12px 0 44px;
  border: 0;
  border-radius: 9px;
  background: rgba(128, 128, 128, 0.09);
  color: var(--articleFontColor);
  font-family: inherit;
  font-size: 13px;
  font-weight: 500;
  line-height: 1.3;
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
  transition: transform 0.36s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.page-navigation::before {
  content: "";
  position: absolute;
  inset: var(--navigation-inset) auto var(--navigation-inset) 4px;
  width: 28px;
  border-radius: 6px;
  background: rgba(128, 128, 128, 0.16);
  transition: width 0.3s cubic-bezier(0.22, 1, 0.36, 1);
  z-index: -1;
}

.navigation-arrow {
  position: absolute;
  left: 10px;
  top: calc(50% - 8px);
  transition: transform 0.3s cubic-bezier(0.22, 1, 0.36, 1);
}

.navigation-shaft {
  transform: scaleX(0);
  transform-origin: left center;
  opacity: 0;
  transition: transform 0.24s, opacity 0.24s;
}

.page-navigation.is-forward {
  width: auto;
  max-width: 100%;
  min-width: 0;
  padding: 8px 42px 8px 12px;
  white-space: normal;
  overflow-wrap: anywhere;
}

.page-navigation.is-forward::before {
  inset: var(--navigation-inset) 4px var(--navigation-inset) auto;
}

.page-navigation.is-forward .navigation-arrow {
  left: auto;
  right: 10px;
}

.page-navigation.is-forward .navigation-shaft {
  transform-origin: right center;
}

.page-navigation:focus-visible {
  outline: currentcolor solid 2px;
  outline-offset: 4px;
}

.page-navigation:focus-visible::before,
.page-navigation:active::before {
  width: calc(100% - 8px);
}

.page-navigation:focus-visible .navigation-shaft,
.page-navigation:active .navigation-shaft {
  transform: scaleX(1);
  opacity: 1;
}

.page-navigation:active {
  transform: scale(0.95, 0.91);
  transition-duration: 90ms;
}
</style>
