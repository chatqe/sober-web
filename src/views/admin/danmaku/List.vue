<template>
  <div class="page-container">
    <ProTable
      v-model:page="pagination.current"
      v-model:page-size="pagination.size"
      :page-sizes="sizeOptions"
      :total="pagination.total"
      @page-change="handlePageChange"
      @size-change="handleSizeChange"
    >
      <template #toolbar>
        <el-input v-model="pagination.keyword" placeholder="搜索弹幕内容" class="filter-input" clearable>
          <template #prefix><el-icon size="14"><Search /></el-icon></template>
        </el-input>
        <el-button type="primary" @click="search">搜索</el-button>
        <el-button @click="clearSearch">清除</el-button>
      </template>

      <el-table :data="danmakus" border class="table" stripe header-cell-class-name="table-header">
        <el-table-column prop="id" label="ID" min-width="90" align="center" show-overflow-tooltip />
        <el-table-column label="头像" align="center" width="70">
          <template #default="scope">
            <TableThumb class="table-td-avatar" :src="scope.row.avatar" :preview="false" />
          </template>
        </el-table-column>
        <el-table-column prop="message" label="留言内容" min-width="220" align="left" show-overflow-tooltip />
        <el-table-column label="创建时间" align="center" width="170">
          <template #default="{ row }">{{ formatDateTime(row.createTime) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="80" align="center" fixed="right">
          <template #default="scope">
            <TableActions :items="[
              { action: 'delete', onClick: () => handleDelete(scope.row) },
            ]" />
          </template>
        </el-table-column>
      </el-table>
    </ProTable>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { Search } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { danmakuApi } from '@/api/modules'
import type { Danmaku } from '@/types/modules/danmaku'
import { formatDateTime } from '@/utils/time/timeFormat'

const danmakus = ref<Danmaku[]>([])
const sizeOptions = [10, 20, 50, 100]
const pagination = reactive({
  current: 1,
  size: 10,
  total: 0,
  keyword: ''
})

const getDanmakus = async (): Promise<void> => {
  try {
    const res = await danmakuApi.adminList({
      pageNum: pagination.current,
      pageSize: pagination.size,
      keyword: pagination.keyword || undefined
    })
    const records = res.list ?? []
    pagination.total = res.total ?? 0
    danmakus.value = records as Danmaku[]
  } catch (error: any) {
    ElMessage.error(error.message || '获取弹幕列表失败')
  }
}

const search = (): void => {
  pagination.current = 1
  getDanmakus()
}

const clearSearch = (): void => {
  pagination.keyword = ''
  pagination.current = 1
  getDanmakus()
}

const handlePageChange = (val: number): void => {
  pagination.current = val
  getDanmakus()
}

const handleSizeChange = (val: number): void => {
  pagination.size = val
  pagination.current = 1
  getDanmakus()
}

const handleDelete = async (item: Danmaku): Promise<void> => {
  try {
    await ElMessageBox.confirm('确认删除该弹幕？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
      center: true
    })
    await danmakuApi.delete(item.id!)
    getDanmakus()
    ElMessage.success('删除成功！')
  } catch (error: any) {
    if (error !== 'cancel') ElMessage.error(error.message || '删除失败')
  }
}

onMounted((): void => {
  getDanmakus()
})
</script>

<style scoped>
.page-container { display: flex; flex-direction: column; gap: 16px; }
.filter-input { width: 220px; }

/* 头像统一圆形展示，尺寸对齐用户管理列表的缩略图规范 */
.table-td-avatar {
  display: block;
  margin: auto;
  width: 36px;
  height: 36px;
  border-radius: 50%;
}
</style>
