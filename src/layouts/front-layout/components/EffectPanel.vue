<template>
  <div class="ef-panel">
    <div class="ef-section-title">特效</div>
    <label class="ef-row">
      <span class="ef-row-label">樱花特效</span>
      <el-switch
        size="small"
        :model-value="ui.sakuraEnabled"
        @update:model-value="(v: boolean) => ui.setSakuraEnabled(v)"
      />
    </label>
  </div>
</template>

<script setup lang="ts">
import { useUiStore } from '@/stores/modules/ui'

const ui = useUiStore()
</script>

<style scoped>
.ef-section-title {
  margin: 4px 0 8px;
  font-size: 13px;
  color: var(--secondfont);
}

.ef-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 0;
  font-size: 14px;
  cursor: pointer;
}
</style>
