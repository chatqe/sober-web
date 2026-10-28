<template>
  <section class="pro-form-card">
    <header v-if="title || $slots.header || $slots.extra" class="pro-form-card__head">
      <slot name="header">
        <div class="pro-form-card__title">
          <el-icon v-if="icon" :size="16">
            <component :is="icon" />
          </el-icon>
          <span>{{ title }}</span>
        </div>
      </slot>
      <div v-if="$slots.extra" class="pro-form-card__extra">
        <slot name="extra" />
      </div>
    </header>

    <p v-if="description" class="pro-form-card__desc">{{ description }}</p>

    <div class="pro-form-card__body">
      <slot />
    </div>

    <footer v-if="$slots.actions" class="pro-form-card__actions">
      <slot name="actions" />
    </footer>
  </section>
</template>

<script setup lang="ts">
import type { Component } from 'vue';

// 页面级表单卡片：统一后台独立表单页的卡片留白、标题层级与操作区。
// 表单本身仍由页面里的 el-form 持有 ref，组件只负责视觉容器，不介入校验。
withDefaults(defineProps<{
  title?: string;
  description?: string;
  icon?: Component;
}>(), {
  title: '',
  description: '',
  icon: undefined,
});
</script>

<style scoped>
.pro-form-card {
  padding: 20px 24px;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
}

.pro-form-card__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.pro-form-card__title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 600;
  color: #1a1d2e;
}

.pro-form-card__extra {
  display: flex;
  align-items: center;
  gap: 8px;
}

.pro-form-card__desc {
  margin: 8px 0 0;
  font-size: 12.5px;
  line-height: 1.6;
  color: #667085;
}

.pro-form-card__body {
  margin-top: 18px;
}

.pro-form-card__actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 20px;
  padding-top: 16px;
  border-top: 1px solid #f0f2f5;
}

.pro-form-card__actions :deep(.el-button) {
  min-width: 88px;
  height: 36px;
}

@media (max-width: 768px) {
  .pro-form-card {
    padding: 16px;
  }

  .pro-form-card__actions {
    justify-content: stretch;
  }

  .pro-form-card__actions :deep(.el-button) {
    flex: 1;
  }
}
</style>
