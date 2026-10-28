<template>
  <div class="pro-table">
    <!-- 页头（可选）：标题描述等，位于工具栏之上 -->
    <slot name="header" />

    <!-- 表格工具栏：左侧筛选/主操作，右侧附加操作 + 容器图标组 -->
    <div class="pro-table__head">
      <div class="pro-table__tools">
        <slot name="toolbar" />
      </div>

      <div class="pro-table__actions">
        <slot name="actions" />

        <div v-if="showRefresh || showDensity || showFullscreen" class="pro-table__icons">
          <el-tooltip v-if="showRefresh" content="刷新" placement="top">
            <button
              type="button"
              class="pro-table__icon"
              :class="{ 'is-spinning': spinning }"
              aria-label="刷新表格"
              @click="handleRefresh"
            >
              <el-icon><Refresh /></el-icon>
            </button>
          </el-tooltip>

          <el-popover v-if="showDensity" placement="bottom-end" :width="116" trigger="click">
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

          <el-tooltip v-if="showFullscreen" :content="isFullscreen ? '退出全屏' : '全屏'" placement="top">
            <button type="button" class="pro-table__icon" aria-label="全屏" @click="toggleFullscreen">
              <el-icon>
                <ScaleToOriginal v-if="isFullscreen" />
                <FullScreen v-else />
              </el-icon>
            </button>
          </el-tooltip>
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
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { FullScreen, Refresh, ScaleToOriginal, Sort } from '@element-plus/icons-vue'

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
  showRefresh?: boolean
  showDensity?: boolean
  showFullscreen?: boolean
}>(), {
  page: 1,
  pageSize: 10,
  total: 0,
  pageSizes: () => [],
  loading: false,
  showPagination: true,
  showRefresh: true,
  showDensity: true,
  showFullscreen: true
})

const emit = defineEmits<{
  (e: 'update:page', value: number): void
  (e: 'update:pageSize', value: number): void
  (e: 'page-change', value: number): void
  (e: 'size-change', value: number): void
  (e: 'refresh'): void
}>()

const DENSITY_OPTIONS: Array<{ label: string; value: Density }> = [
  { label: '紧凑', value: 'compact' },
  { label: '默认', value: 'default' },
  { label: '宽松', value: 'loose' }
]

const density = ref<Density>('default')
const spinning = ref(false)
const isFullscreen = ref(false)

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

// 刷新图标仅做 600ms 反馈，真正的取数由调用方在 refresh 中完成
const handleRefresh = (): void => {
  if (spinning.value) return
  spinning.value = true
  window.setTimeout(() => { spinning.value = false }, 600)
  emit('refresh')
}

const syncFullscreen = (): void => {
  isFullscreen.value = document.fullscreenElement === document.documentElement
}

// 整页全屏而不是表格自身：弹层/提示都 teleport 到 body，局部全屏会让它们一起隐形
const toggleFullscreen = async (): Promise<void> => {
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen()
    } else {
      await document.documentElement.requestFullscreen()
    }
  } catch {
    // 浏览器拒绝全屏（如 iframe 权限）时保持原状
  }
}

onMounted(() => {
  document.addEventListener('fullscreenchange', syncFullscreen)
})

onBeforeUnmount(() => {
  document.removeEventListener('fullscreenchange', syncFullscreen)
})
</script>

<style scoped>
.pro-table {
  padding: 20px;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  background: #fff;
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
  color: #667085;
  font-size: 15px;
  cursor: pointer;
  transition: background-color 0.18s ease, color 0.18s ease;
}

.pro-table__icon:hover {
  background: #f2f4f7;
  color: #27ba9b;
}

.pro-table__icon.is-spinning :deep(svg) {
  animation: pro-table-spin 600ms ease;
}

@keyframes pro-table-spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.pro-table__density {
  margin: 0;
  padding: 0;
  list-style: none;
}

.pro-table__density li {
  padding: 6px 10px;
  border-radius: 6px;
  color: #475467;
  font-size: 13px;
  cursor: pointer;
}

.pro-table__density li:hover {
  background: #f2f4f7;
}

.pro-table__density li.is-active {
  background: #e1f9f1;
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

/* 表头统一浅底，避免各页各自覆盖 */
.pro-table__body :deep(th.el-table__cell) {
  background: #f8fafc;
  color: #475467;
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

  .pro-table__icon.is-spinning :deep(svg) {
    animation: none;
  }
}
</style>
