<template>
  <el-pagination v-model:current-page="page" :page-size="pageSize" :total="total"
                 :layout="ui.mobile ? 'prev, slot, next' : 'prev, pager, next'"
                 background class="article-pagination" aria-label="文章分页">
    <span v-if="ui.mobile" class="page-count">
      第
      <input type="number" inputmode="numeric" aria-label="跳转到页码"
             min="1" :max="pages" :value="page" @change="jump" @keydown.enter.prevent="jump" />
      / {{ pages }} 页
    </span>
  </el-pagination>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useUiStore } from '@/stores/modules/ui'

const ui = useUiStore()
const page = defineModel<number>('currentPage', { required: true })
const props = defineProps<{ total: number; pageSize: number }>()
const pages = computed(() => Math.max(1, Math.ceil(props.total / props.pageSize)))

function jump(event: Event) {
  const input = event.target as HTMLInputElement
  if (Number.isInteger(input.valueAsNumber)) {
    page.value = Math.min(pages.value, Math.max(1, input.valueAsNumber))
  }
  input.value = String(page.value)
}
</script>

<style scoped>
.article-pagination { justify-content: center; }
.page-count { display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; }
.page-count input {
  width: 4em;
  min-height: 36px;
  text-align: center;
  color: inherit;
  font: inherit;
  border: 1px solid var(--el-border-color);
  border-radius: 6px;
  background: var(--el-bg-color);
}
@media (max-width: 600px) {
  .article-pagination :deep(button) { min-width: 38px; height: 38px; }
}
</style>
