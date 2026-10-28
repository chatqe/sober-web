<template>
  <el-image
    lazy
    fit="cover"
    class="table-thumb"
    :src="src"
    :preview-src-list="previewable ? [src] : []"
    :initial-index="0"
    preview-teleported
  >
    <!-- 图片缺失/404 时只占一个图标位，避免出现撑满单元格的加载失败文案 -->
    <template #error>
      <div class="table-thumb__fallback">
        <el-icon :size="14"><Picture /></el-icon>
      </div>
    </template>
  </el-image>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { Picture } from '@element-plus/icons-vue';

// 表格/表单缩略图的统一呈现：尺寸由调用方的 class 决定，这里只负责懒加载、预览与失败降级。
const props = withDefaults(defineProps<{
  src?: string;
  preview?: boolean;
}>(), {
  src: '',
  preview: true,
});

const previewable = computed(() => props.preview && !!props.src);
</script>

<style scoped>
.table-thumb__fallback {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  min-height: 24px;
  background: #f4f6f8;
  border-radius: 6px;
  color: #c0c6d0;
}
</style>
