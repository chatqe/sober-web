<template>
  <div class="table-actions">
    <el-tooltip v-for="(it, i) in items" :key="i" :content="it.tooltip || TIP[it.action]" placement="top">
      <el-button class="action-btn" :class="TONE[it.action]" :icon="ICON[it.action]" @click="it.onClick()" />
    </el-tooltip>
  </div>
</template>

<script setup lang="ts">
// 后台表格操作列统一的图标按钮（圆角方形 + 淡色底），替代零散的文字按钮
import { Edit, Delete, View, RefreshLeft } from '@element-plus/icons-vue';

type ActionType = 'edit' | 'delete' | 'view' | 'restore';
interface ActionItem {
  action: ActionType;
  tooltip?: string;
  onClick: () => void;
}

defineProps<{ items: ActionItem[] }>();

const ICON: Record<ActionType, any> = { edit: Edit, delete: Delete, view: View, restore: RefreshLeft };
const TONE: Record<ActionType, string> = {
  edit: 'tone-edit', delete: 'tone-delete', view: 'tone-view', restore: 'tone-view',
};
const TIP: Record<ActionType, string> = { edit: '编辑', delete: '删除', view: '详情', restore: '恢复' };
</script>

<style scoped>
.table-actions {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
/* 覆盖 Element Plus 相邻按钮默认 margin，交由 flex gap 控制间距 */
.table-actions .action-btn + .action-btn {
  margin-left: 0;
}
.action-btn {
  width: 32px;
  height: 32px;
  padding: 0;
  margin: 0;
  border: none;
  border-radius: 8px;
}
.tone-edit {
  --el-button-bg-color: #eaf7ec; --el-button-border-color: #eaf7ec;
  --el-button-hover-bg-color: #d7f0db; --el-button-hover-border-color: #d7f0db;
  --el-button-text-color: #67c23a; --el-button-hover-text-color: #529b2e;
}
.tone-delete {
  --el-button-bg-color: #fdecec; --el-button-border-color: #fdecec;
  --el-button-hover-bg-color: #fbdbdb; --el-button-hover-border-color: #fbdbdb;
  --el-button-text-color: #f56c6c; --el-button-hover-text-color: #dd6161;
}
.tone-view {
  --el-button-bg-color: #e8f3ff; --el-button-border-color: #e8f3ff;
  --el-button-hover-bg-color: #d6ebff; --el-button-hover-border-color: #d6ebff;
  --el-button-text-color: #409eff; --el-button-hover-text-color: #337ecc;
}
</style>
