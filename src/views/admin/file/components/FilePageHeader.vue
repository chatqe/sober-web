<template>
  <div class="file-page-header">
    <div class="heading">
      <div class="icon-wrap">
        <el-icon size="16"><component :is="icon" /></el-icon>
      </div>
      <div class="text">
        <h2 class="title">{{ title }}</h2>
        <p v-if="description" class="desc">{{ description }}</p>
      </div>
    </div>
    <div class="actions">
      <slot name="actions" />
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Component } from 'vue'
import { FolderOpened } from '@element-plus/icons-vue'

withDefaults(defineProps<{
  title: string
  description?: string
  icon?: Component
}>(), {
  icon: () => FolderOpened,
})
</script>

<style scoped>
.file-page-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding-bottom: 14px;
  margin-bottom: 16px;
  border-bottom: 1px solid #f1f5f9;
  flex-wrap: wrap;
}
.heading { display: flex; align-items: center; gap: 10px; min-width: 0; }
.icon-wrap {
  width: 32px; height: 32px;
  border-radius: 9px;
  display: flex; align-items: center; justify-content: center;
  color: #4f46e5;
  background: linear-gradient(135deg, #eef2ff 0%, #e0e7ff 100%);
  box-shadow: inset 0 0 0 1px rgba(99, 102, 241, .1);
  flex-shrink: 0;
}
.text { min-width: 0; }
.title {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  line-height: 1.4;
  color: #1a1d2e;
}
.desc {
  margin: 2px 0 0;
  font-size: 12px;
  line-height: 1.5;
  color: #94a3b8;
}
.actions { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }
</style>
