<template>
  <nav v-if="totalSize > 1" class="page-content" aria-label="分页">
    <button v-if="current > 1" class="page-item" type="button" aria-label="上一页" @click="toPage(current - 1)">👈</button>
    <button v-for="page in pages" :key="page" class="page-item" type="button"
            :style="page === current ? { background: color, color: 'var(--white)' } : undefined"
            :aria-current="page === current ? 'page' : undefined"
            :aria-label="`第 ${page} 页`" @click="toPage(page)">
      {{ page }}
    </button>
    <button v-if="current < totalSize" class="page-item" type="button" aria-label="下一页" @click="toPage(current + 1)">👉</button>
  </nav>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{
  current?: number
  size?: number
  total?: number
  buttonSize?: number
  color?: string
}>(), { current: 1, size: 10, total: 0, buttonSize: 3, color: 'var(--themeBackground)' })
const emit = defineEmits<{ toPage: [page: number] }>()
const totalSize = computed(() => Math.ceil(props.total / Math.max(1, props.size)))
const pages = computed(() => {
  const count = Math.min(Math.max(1, props.buttonSize), totalSize.value)
  const start = Math.max(1, Math.min(props.current - Math.floor(count / 2), totalSize.value - count + 1))
  return Array.from({ length: count }, (_, i) => start + i)
})

function toPage(page: number) {
  if (page >= 1 && page <= totalSize.value && page !== props.current) emit('toPage', page)
}
</script>

<style scoped>
.page-content { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 10px; margin: 22px 0; }
.page-item {
  background: transparent;
  border: 1px solid var(--lightGray);
  width: 40px;
  height: 40px;
  padding: 0;
  border-radius: 50%;
  color: var(--greyFont);
  font-size: 14px;
  cursor: pointer;
}
.page-item:hover { border-color: var(--themeBackground); box-shadow: 0 0 5px var(--themeBackground); }
@media (max-width: 480px) {
  .page-content { gap: 6px; }
  .page-item { width: 34px; height: 34px; }
}
</style>
