<template>
  <div class="page-container">
    <ProTable
      v-model:page="pagination.current"
      :page-size="pagination.size"
      :total="pagination.total"
      @page-change="handlePageChange"
      @refresh="getMessages"
    >
      <template #toolbar>
        <el-input v-model="pagination.keyword" placeholder="留言内容" class="filter-input" clearable>
          <template #prefix><el-icon size="14"><Search /></el-icon></template>
        </el-input>
        <el-button type="primary" @click="search">搜索</el-button>
        <el-button @click="clearSearch">清除</el-button>
      </template>

      <el-table :data="comments" border class="table" stripe header-cell-class-name="table-header">
        <el-table-column prop="id" label="ID" min-width="90" align="center" show-overflow-tooltip />
        <el-table-column prop="authorName" label="留言者" width="120" align="left" show-overflow-tooltip />
        <el-table-column prop="content" label="留言内容" min-width="220" align="left" show-overflow-tooltip />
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
import { commentApi } from '@/api/modules'
import { formatDateTime } from '@/utils/time/timeFormat'

// ID 全链路字符串：留言走评论体系（Comment.id 是 Long，序列化为字符串），按字符串消费
// 字段对齐后端原始 Comment 实体：content=留言内容、authorName=留言者冗余字段
interface Comment {
  id: string;
  authorName?: string;
  content: string;
  createTime: string;
  [key: string]: any;
}

interface Pagination {
  current: number;
  size: number;
  total: number;
  keyword: string;
}

const comments = ref<Comment[]>([])
const pagination = reactive<Pagination>({
  current: 1,
  size: 10,
  total: 0,
  keyword: ''
})

const getMessages = async (): Promise<void> => {
  try {
    const res = await commentApi.bossCommentList({
      pageNum: pagination.current,
      pageSize: pagination.size,
      commentType: 'message',
      searchKey: pagination.keyword || undefined
    })
    if (res && res.list) {
      comments.value = res.list as unknown as Comment[]
      pagination.total = res.total ?? 0
    }
  } catch (error: any) {
    ElMessage.error(error.message || '获取留言列表失败')
  }
}

const search = (): void => {
  pagination.current = 1
  getMessages()
}

const clearSearch = (): void => {
  pagination.keyword = ''
  pagination.current = 1
  getMessages()
}

const handlePageChange = (val: number): void => {
  pagination.current = val
  getMessages()
}

const handleDelete = async (item: Comment): Promise<void> => {
  try {
    await ElMessageBox.confirm('确认删除该条留言？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
      center: true
    })
    await commentApi.delAdminComment({ id: item.id })
    getMessages()
    ElMessage.success('删除成功！')
  } catch (error: any) {
    if (error !== 'cancel') ElMessage.error(error.message || '删除失败')
  }
}

onMounted((): void => {
  getMessages()
})
</script>

<style scoped>
.page-container { display: flex; flex-direction: column; gap: 16px; }
.filter-input { width: 220px; }
</style>
