<template>
  <div class="content-state" :class="{ compact }" role="status" aria-live="polite" :aria-busy="loading">
    <span v-if="loading" class="state-spinner" aria-hidden="true"></span>
    <span>{{ text }}</span>
    <button v-if="retry && !loading" type="button" class="state-retry" @click="emit('retry')">重试</button>
  </div>
</template>

<script setup lang="ts">
defineProps<{ text: string; loading?: boolean; retry?: boolean; compact?: boolean }>()
const emit = defineEmits<{ retry: [] }>()
</script>

<style scoped>
.content-state {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  min-height: 144px;
  gap: 10px;
  padding: 20px 12px;
  color: var(--greyFont, #687183);
  font-size: 14px;
  box-sizing: border-box;
  text-align: center;
}
.compact { min-height: 40px; padding: 6px 0; font-size: 13px; }
.state-retry {
  background: transparent;
  color: var(--primary-blue, var(--el-color-primary));
  border: 1px solid currentColor;
  border-radius: 16px;
  padding: 5px 12px;
  cursor: pointer;
}
.state-spinner {
  width: 15px;
  height: 15px;
  border: 2px solid currentColor;
  border-right-color: transparent;
  border-radius: 50%;
  animation: spin .9s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .state-spinner { animation: none; } }
</style>
