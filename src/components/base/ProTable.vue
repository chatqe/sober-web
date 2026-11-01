<template>
  <div class="pro-table">
    <!-- 页头（可选）：标题描述等，位于工具栏之上 -->
    <slot name="header" />

    <!-- 表格工具栏：左侧筛选/主操作，右侧附加操作 + 密度图标 -->
    <div class="pro-table__head">
      <div class="pro-table__tools">
        <slot name="toolbar" />
      </div>

      <div class="pro-table__actions">
        <slot name="actions" />

        <div v-if="showDensity" class="pro-table__icons">
          <el-popover placement="bottom-end" :width="116" trigger="click">
            <template #reference>
              <button type="button" class="pro-table__icon" aria-label="表格密度">
                <el-icon><Sort /></el-icon>
              </button>
            </template>
            <ul class="pro-table__density">
              <li
                v-for="item in DENSITY_OPTIONS"
                :key="item.value"
                :class="{ 'is-active': density === item.value }"
                @click="density = item.value"
              >
                {{ item.label }}
              </li>
            </ul>
          </el-popover>
        </div>
      </div>
    </div>

    <!-- 表格主体：由调用方放入 el-table 等任意内容 -->
    <div v-loading="loading" class="pro-table__body" :class="`is-${density}`">
      <slot />
    </div>

    <div v-if="showPagination" class="pro-table__pagination">
      <el-pagination
        background
        :layout="layout"
        :current-page="page"
        :page-size="pageSize"
        :page-sizes="pageSizes"
        :total="total"
        @current-change="handlePageChange"
        @size-change="handleSizeChange"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { Sort } from '@element-plus/icons-vue'

type Density = 'compact' | 'default' | 'loose'

const props = withDefaults(defineProps<{
  // 当前页码（v-model:page）
  page?: number
  // 每页条数（v-model:page-size）
  pageSize?: number
  total?: number
  // 传入多于一个档位才会渲染每页条数选择器
  pageSizes?: number[]
  loading?: boolean
  showPagination?: boolean
  showDensity?: boolean
}>(), {
  page: 1,
  pageSize: 10,
  total: 0,
  pageSizes: () => [],
  loading: false,
  showPagination: true,
  showDensity: true
})

const emit = defineEmits<{
  (e: 'update:page', value: number): void
  (e: 'update:pageSize', value: number): void
  (e: 'page-change', value: number): void
  (e: 'size-change', value: number): void
}>()

const DENSITY_OPTIONS: Array<{ label: string; value: Density }> = [
  { label: '紧凑', value: 'compact' },
  { label: '默认', value: 'default' },
  { label: '宽松', value: 'loose' }
]

const density = ref<Density>('default')

// 有每页条数档位时才占用分页空间
const layout = computed(() =>
  props.pageSizes.length > 1
    ? 'total, sizes, prev, pager, next, jumper'
    : 'total, prev, pager, next'
)

const handlePageChange = (value: number): void => {
  emit('update:page', value)
  emit('page-change', value)
}

const handleSizeChange = (value: number): void => {
  emit('update:pageSize', value)
  emit('size-change', value)
}
</script>

<style scoped>
.pro-table {
  padding: 20px;
  border: 1px solid var(--admin-border);
  border-radius: 12px;
  background: var(--admin-card);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
}

/* 工具栏：左筛选、右操作，窄屏自动换行堆叠 */
.pro-table__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 16px;
}

.pro-table__tools {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  min-width: 0;
}

.pro-table__actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.pro-table__icons {
  display: flex;
  align-items: center;
  gap: 2px;
}

.pro-table__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  padding: 0;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: var(--admin-text-secondary);
  font-size: 15px;
  cursor: pointer;
  transition: background-color 0.18s ease, color 0.18s ease;
}

/* 品牌绿 #27ba9b 是中调色，浅底深底皆可读，作为强调色双主题通用保留 */
.pro-table__icon:hover {
  background: var(--admin-active-bg);
  color: #27ba9b;
}

.pro-table__density {
  margin: 0;
  padding: 0;
  list-style: none;
}

.pro-table__density li {
  padding: 6px 10px;
  border-radius: 6px;
  color: var(--admin-text-regular);
  font-size: 13px;
  cursor: pointer;
}

.pro-table__density li:hover {
  background: var(--admin-active-bg);
}

/* 选中项底色用 color-mix 从品牌绿向当前卡片色派生，暗色下自动变深绿调 */
.pro-table__density li.is-active {
  background: color-mix(in srgb, #27ba9b 15%, var(--admin-card));
  color: #27ba9b;
  font-weight: 600;
}

.pro-table__body {
  width: 100%;
}

.pro-table__body :deep(.el-table) {
  width: 100%;
  font-size: 13.5px;
}

/* 密度档位只调整单元格上下内边距，不动列宽和字号 */
.pro-table__body.is-compact :deep(.el-table .el-table__cell) {
  padding: 3px 0;
}

.pro-table__body.is-loose :deep(.el-table .el-table__cell) {
  padding: 12px 0;
}

/* 自定义列表（非 el-table）的密度契约：插槽内容带不到本组件 scope，:deep 祖先选择器无法命中，
   改由容器下发 CSS 变量，页面样式自行消费（参见文章列表页行内边距） */
.pro-table__body {
  --pro-table-row-padding: 16px 12px;
}

.pro-table__body.is-compact {
  --pro-table-row-padding: 8px 12px;
}

.pro-table__body.is-loose {
  --pro-table-row-padding: 24px 12px;
}

/* 表头统一弱表面底，接入 --admin-* 双主题一致（底色/文字与 color.css 的表格变量映射同调） */
.pro-table__body :deep(th.el-table__cell) {
  background: var(--admin-subtle);
  color: var(--admin-text);
  font-weight: 600;
}

.pro-table__pagination {
  display: flex;
  justify-content: center;
  margin-top: 16px;
}

@media (max-width: 768px) {
  .pro-table {
    padding: 14px;
  }

  .pro-table__head {
    align-items: flex-start;
    flex-direction: column;
  }

  .pro-table__actions {
    width: 100%;
    justify-content: flex-end;
  }
}

@media (prefers-reduced-motion: reduce) {
  .pro-table__icon {
    transition: none;
  }
}
</style>
