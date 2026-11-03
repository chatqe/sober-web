<template>
  <div class="page-container">
    <ProTable
      v-model:page="pageNum"
      :page-size="pageSize"
      :total="total"
      :loading="loading"
      @page-change="getList"
    >
      <!-- 页头：标题 + 功能说明 + 清除入口（复刻目标样式右上红色描边按钮） -->
      <template #header>
        <div class="operlog-header">
          <div class="operlog-header__title">
            <el-icon class="operlog-header__icon"><Document /></el-icon>
            <h2>操作日志</h2>
            <span class="operlog-header__desc">查看系统操作历史记录，支持按模块、状态和时间范围筛选。</span>
          </div>
          <el-button class="clear-btn" @click="handleClear">
            <el-icon><Delete /></el-icon>
            <span>清除日志</span>
          </el-button>
        </div>
      </template>

      <!-- 筛选条：模块输入框 / 状态下拉 / 时间范围 / 搜索 / 重置 -->
      <template #toolbar>
        <div class="filter-bar">
          <span class="filter-bar__label">操作模块：</span>
          <el-input
            v-model="filters.module"
            placeholder="请输入模块名"
            clearable
            class="filter-input"
            @keyup.enter="handleSearch"
          />
          <span class="filter-bar__label">状态：</span>
          <el-select v-model="filters.status" placeholder="请选择" clearable class="filter-select">
            <el-option label="成功" :value="1" />
            <el-option label="失败" :value="0" />
          </el-select>
          <span class="filter-bar__label">操作时间：</span>
          <el-date-picker
            v-model="dateRange"
            type="daterange"
            range-separator="→"
            start-placeholder="Start date"
            end-placeholder="End date"
            value-format="YYYY-MM-DD"
            class="filter-date"
          />
          <el-button type="primary" class="search-btn" @click="handleSearch">
            <el-icon><Search /></el-icon>
            <span>搜索</span>
          </el-button>
          <el-button class="reset-btn" @click="handleReset">
            <el-icon><Refresh /></el-icon>
            <span>重置</span>
          </el-button>
        </div>
      </template>

      <el-table :data="logs" class="table" header-cell-class-name="table-header">
        <el-table-column prop="id" label="ID" width="80" align="left" header-align="left" />
        <el-table-column prop="username" label="操作用户" width="120" align="left" header-align="left" show-overflow-tooltip>
          <template #default="{ row }">{{ row.username || '-' }}</template>
        </el-table-column>
        <el-table-column prop="module" label="模块" width="120" align="left" header-align="left" show-overflow-tooltip />
        <el-table-column prop="operDesc" label="操作描述" min-width="260" align="left" header-align="left" show-overflow-tooltip />
        <el-table-column label="请求方式" width="100" align="left" header-align="left">
          <template #default="{ row }">
            <span class="method-tag" :class="methodClass(row.requestMethod)">{{ row.requestMethod }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="ip" label="IP" width="140" align="left" header-align="left" show-overflow-tooltip>
          <template #default="{ row }">{{ row.ip || '-' }}</template>
        </el-table-column>
        <el-table-column label="状态" width="90" align="left" header-align="left">
          <template #default="{ row }">
            <span class="status-tag" :class="row.status === 1 ? 'is-success' : 'is-danger'">
              {{ row.status === 1 ? '成功' : '失败' }}
            </span>
          </template>
        </el-table-column>
        <el-table-column label="耗时" width="90" align="left" header-align="left">
          <template #default="{ row }">
            <span :class="row.status === 1 ? 'cost-text' : 'cost-text cost-text--danger'">
              {{ row.costTime != null ? row.costTime + 'ms' : '-' }}
            </span>
          </template>
        </el-table-column>
        <el-table-column label="操作时间" width="170" align="left" header-align="left">
          <template #default="{ row }">{{ formatDateTime(row.createTime) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="80" align="left" header-align="left" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openDetail(row)">详情</el-button>
          </template>
        </el-table-column>
      </el-table>
    </ProTable>

    <!-- 详情弹窗：列表保留关键列，详情展开请求参数/错误信息等长字段 -->
    <el-dialog v-model="detailVisible" title="日志详情" width="640px">
      <el-descriptions v-if="detail" :column="1" border>
        <el-descriptions-item label="ID">{{ detail.id }}</el-descriptions-item>
        <el-descriptions-item label="操作用户">{{ detail.username || '-' }}</el-descriptions-item>
        <el-descriptions-item label="模块">{{ detail.module }}</el-descriptions-item>
        <el-descriptions-item label="操作描述">{{ detail.operDesc }}</el-descriptions-item>
        <el-descriptions-item label="操作类型">{{ OPER_TYPE_LABELS[detail.operType] || '其他' }}</el-descriptions-item>
        <el-descriptions-item label="请求方式">{{ detail.requestMethod }}</el-descriptions-item>
        <el-descriptions-item label="请求URL">{{ detail.requestUrl }}</el-descriptions-item>
        <el-descriptions-item label="IP">{{ detail.ip || '-' }}</el-descriptions-item>
        <el-descriptions-item label="状态">{{ detail.status === 1 ? '成功' : '失败' }}</el-descriptions-item>
        <el-descriptions-item label="耗时">{{ detail.costTime != null ? detail.costTime + 'ms' : '-' }}</el-descriptions-item>
        <el-descriptions-item label="操作时间">{{ formatDateTime(detail.createTime) }}</el-descriptions-item>
        <el-descriptions-item label="请求参数">
          <span class="detail-pre">{{ detail.requestParam || '-' }}</span>
        </el-descriptions-item>
        <el-descriptions-item v-if="detail.errorMsg" label="错误信息">
          <span class="detail-pre detail-pre--error">{{ detail.errorMsg }}</span>
        </el-descriptions-item>
      </el-descriptions>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Delete, Document, Refresh, Search } from '@element-plus/icons-vue'
import { operLogApi } from '@/api/modules/operLog'
import { OPER_TYPE_LABELS } from '@/api/types/operLog'
import type { OperLog } from '@/api/types/operLog'
import { formatDateTime } from '@/utils/time/timeFormat'

defineOptions({ name: 'OperLogList' })

const logs = ref<OperLog[]>([])
const loading = ref(false)
const pageNum = ref(1)
const pageSize = ref(10)
const total = ref(0)
const dateRange = ref<[string, string] | null>(null)
const filters = reactive<{ module: string; status: number | undefined }>({
  module: '',
  status: undefined,
})
const detailVisible = ref(false)
const detail = ref<OperLog | null>(null)

const buildParams = () => ({
  module: filters.module || undefined,
  status: filters.status,
  // 后端 LocalDateTime 收 ISO 串：起日补 00:00:00，止日补 23:59:59
  startTime: dateRange.value?.[0] ? `${dateRange.value[0]}T00:00:00` : undefined,
  endTime: dateRange.value?.[1] ? `${dateRange.value[1]}T23:59:59` : undefined,
  pageNum: pageNum.value,
  pageSize: pageSize.value,
})

const getList = async (): Promise<void> => {
  loading.value = true
  try {
    const res = await operLogApi.list(buildParams())
    logs.value = res?.list ?? []
    total.value = res?.total ?? 0
  } catch (error: any) {
    ElMessage.error(error.message || '获取操作日志失败')
  } finally {
    loading.value = false
  }
}

const handleSearch = (): void => {
  pageNum.value = 1
  getList()
}

const handleReset = (): void => {
  filters.module = ''
  filters.status = undefined
  dateRange.value = null
  pageNum.value = 1
  getList()
}

const openDetail = async (row: OperLog): Promise<void> => {
  try {
    detail.value = await operLogApi.detail(row.id)
    detailVisible.value = true
  } catch (error: any) {
    ElMessage.error(error.message || '获取日志详情失败')
  }
}

const handleClear = async (): Promise<void> => {
  try {
    await ElMessageBox.confirm(
      '清除后将物理删除全部操作日志，不可恢复。确认清除？',
      '清除日志',
      { confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning' }
    )
    await operLogApi.clear()
    ElMessage.success('日志已清除')
    handleSearch()
  } catch (error: any) {
    if (error !== 'cancel' && error !== 'close') {
      ElMessage.error(error.message || '清除日志失败')
    }
  }
}

// 请求方式标签配色：语义色一律从 var(--el-color-*) 派生，禁止硬编码浅色底（双主题自适应）
const methodClass = (method: string): string => {
  switch ((method || '').toUpperCase()) {
    case 'POST': return 'is-post'
    case 'PUT':
    case 'PATCH': return 'is-put'
    case 'DELETE': return 'is-delete'
    default: return 'is-get'
  }
}

onMounted(getList)
</script>

<style scoped>
.page-container { display: flex; flex-direction: column; gap: 16px; }

/* 页头：标题行 + 右侧清除按钮 */
.operlog-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 16px;
}
.operlog-header__title { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.operlog-header__icon { font-size: 18px; color: var(--admin-accent); }
.operlog-header__title h2 {
  margin: 0;
  color: var(--admin-text);
  font-size: 17px;
  font-weight: 600;
}
.operlog-header__desc { color: var(--admin-text-secondary); font-size: 13px; }

/* 清除日志：红色描边按钮（复刻目标样式），底色由 color-mix 从语义变量派生 */
.clear-btn {
  border-color: var(--el-color-danger);
  color: var(--el-color-danger);
  transition: background-color 0.18s ease, color 0.18s ease;
}
.clear-btn:hover {
  background: color-mix(in srgb, var(--el-color-danger) 10%, var(--admin-card));
  border-color: var(--el-color-danger);
  color: var(--el-color-danger);
}

/* 筛选条 */
.filter-bar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.filter-bar__label { color: var(--admin-text-regular); font-size: 13.5px; white-space: nowrap; }
.filter-input { width: 180px; }
.filter-select { width: 140px; }
.filter-date { width: 260px; }
.search-btn { min-width: 96px; justify-content: center; }
.reset-btn { min-width: 96px; justify-content: center; }

/* 请求方式/状态标签：浅底深字由 color-mix 向当前卡片色混合派生，暗色自动收敛 */
.method-tag, .status-tag {
  display: inline-block;
  padding: 1px 8px;
  border: 1px solid transparent;
  border-radius: 4px;
  font-size: 12.5px;
  line-height: 20px;
  white-space: nowrap;
}
.method-tag.is-post {
  border-color: color-mix(in srgb, var(--el-color-success) 35%, var(--admin-card));
  background: color-mix(in srgb, var(--el-color-success) 10%, var(--admin-card));
  color: var(--el-color-success);
}
.method-tag.is-put {
  border-color: color-mix(in srgb, var(--el-color-warning) 35%, var(--admin-card));
  background: color-mix(in srgb, var(--el-color-warning) 10%, var(--admin-card));
  color: var(--el-color-warning);
}
.method-tag.is-delete {
  border-color: color-mix(in srgb, var(--el-color-danger) 35%, var(--admin-card));
  background: color-mix(in srgb, var(--el-color-danger) 10%, var(--admin-card));
  color: var(--el-color-danger);
}
.method-tag.is-get {
  border-color: color-mix(in srgb, var(--el-color-info) 35%, var(--admin-card));
  background: color-mix(in srgb, var(--el-color-info) 10%, var(--admin-card));
  color: var(--el-color-info);
}
.status-tag.is-success {
  border-color: color-mix(in srgb, var(--el-color-success) 35%, var(--admin-card));
  background: color-mix(in srgb, var(--el-color-success) 10%, var(--admin-card));
  color: var(--el-color-success);
}
.status-tag.is-danger {
  border-color: color-mix(in srgb, var(--el-color-danger) 35%, var(--admin-card));
  background: color-mix(in srgb, var(--el-color-danger) 10%, var(--admin-card));
  color: var(--el-color-danger);
}

.cost-text { color: var(--el-color-success); }
.cost-text--danger { color: var(--el-color-danger); }

/* 详情长字段：等宽字体 + 换行保留 */
.detail-pre {
  display: block;
  max-height: 180px;
  overflow: auto;
  font-family: Consolas, Monaco, monospace;
  font-size: 12.5px;
  white-space: pre-wrap;
  word-break: break-all;
}
.detail-pre--error { color: var(--el-color-danger); }
</style>
