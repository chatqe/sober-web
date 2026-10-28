<template>
  <div class="page-container">
    <div class="page-card">
      <div class="toolbar">
        <div class="toolbar-row">
          <el-select v-model="filters.visibility" placeholder="可见性" clearable class="filter-select" @change="search">
            <el-option label="公开" :value="2" />
            <el-option label="仅好友" :value="1" />
            <el-option label="私密" :value="0" />
          </el-select>
          <el-select v-model="filters.status" placeholder="状态" clearable class="filter-select" @change="search">
            <el-option label="草稿" :value="0" />
            <el-option label="正常" :value="1" />
            <el-option label="审核中" :value="2" />
            <el-option label="违规下架" :value="3" />
          </el-select>
          <el-button type="primary" @click="search">搜索</el-button>
          <el-button @click="clearSearch">清除</el-button>
          <el-button type="primary" plain class="toolbar-right" @click="openCreate">新增动态</el-button>
        </div>
      </div>

      <el-table :data="moments" border class="table" stripe header-cell-class-name="table-header">
        <el-table-column prop="id" label="ID" width="70" align="center" />
        <el-table-column prop="authorName" label="作者" width="130" align="center" show-overflow-tooltip />
        <el-table-column prop="contentSummary" label="内容" align="left" show-overflow-tooltip />
        <el-table-column label="可见性" width="90" align="center">
          <template #default="scope">
            <el-tag :type="visibilityTag(scope.row.visibility).type" size="small">
              {{ visibilityTag(scope.row.visibility).label }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="90" align="center">
          <template #default="scope">
            <el-tag :type="statusTag(scope.row.status).type" size="small">
              {{ statusTag(scope.row.status).label }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="赞/评/看" width="110" align="center">
          <template #default="scope">
            {{ scope.row.likesCount ?? 0 }} / {{ scope.row.commentsCount ?? 0 }} / {{ scope.row.viewsCount ?? 0 }}
          </template>
        </el-table-column>
        <el-table-column prop="createTime" label="创建时间" width="170" align="center" />
        <el-table-column label="操作" width="130" align="center" fixed="right">
          <template #default="scope">
            <el-button type="primary" link @click="openEdit(scope.row)">编辑</el-button>
            <el-button type="danger" link @click="handleDelete(scope.row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination">
        <el-pagination
          background
          layout="total, sizes, prev, pager, next, jumper"
          v-model:current-page="pagination.current"
          v-model:page-size="pagination.size"
          :page-sizes="sizeOptions"
          :total="pagination.total"
          @current-change="handlePageChange"
          @size-change="handleSizeChange"
        />
      </div>
    </div>

    <el-dialog
      v-model="dialogVisible"
      :title="form.id ? '编辑动态' : '新增动态'"
      width="560px"
      :close-on-click-modal="false"
      destroy-on-close
    >
      <el-form label-width="80px">
        <el-form-item label="内容">
          <el-input
            v-model="form.content"
            type="textarea"
            :rows="5"
            :maxlength="500"
            show-word-limit
            placeholder="动态内容"
          />
        </el-form-item>
        <el-form-item label="可见性">
          <el-radio-group v-model="form.visibility">
            <el-radio :label="2">公开</el-radio>
            <el-radio :label="1">仅好友</el-radio>
            <el-radio :label="0">私密</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="form.status" class="status-select">
            <el-option label="草稿" :value="0" />
            <el-option label="正常" :value="1" />
            <el-option label="审核中" :value="2" />
            <el-option label="违规下架" :value="3" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleSubmit">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import * as weiYanApi from '@/api/modules/weiYan'
import type { AdminMomentItem } from '@/api/modules/weiYan'

const moments = ref<AdminMomentItem[]>([])
const sizeOptions = [10, 20, 50, 100]
const pagination = reactive({ current: 1, size: 10, total: 0 })
const filters = reactive<{ visibility?: number; status?: number }>({})

const dialogVisible = ref(false)
const submitting = ref(false)
const form = reactive({
  // 动态主键：后端 Long，全局字符串契约下统一用 string
  id: undefined as string | undefined,
  content: '',
  visibility: 2,
  status: 1
})

const visibilityTag = (value?: number) => {
  if (value === 0) return { label: '私密', type: 'info' as const }
  if (value === 1) return { label: '仅好友', type: 'warning' as const }
  return { label: '公开', type: 'success' as const }
}

const statusTag = (value?: number) => {
  if (value === 0) return { label: '草稿', type: 'info' as const }
  if (value === 2) return { label: '审核中', type: 'warning' as const }
  if (value === 3) return { label: '违规下架', type: 'danger' as const }
  return { label: '正常', type: 'success' as const }
}

const getMoments = async (): Promise<void> => {
  try {
    const res = await weiYanApi.adminPageMoments({
      pageNum: pagination.current,
      pageSize: pagination.size,
      visibility: filters.visibility,
      status: filters.status
    })
    moments.value = (res.list || []) as AdminMomentItem[]
    pagination.total = res.total ?? 0
  } catch (error: any) {
    ElMessage.error(error.message || '获取动态列表失败')
  }
}

const search = (): void => {
  pagination.current = 1
  getMoments()
}

const clearSearch = (): void => {
  filters.visibility = undefined
  filters.status = undefined
  pagination.current = 1
  getMoments()
}

const handlePageChange = (val: number): void => {
  pagination.current = val
  getMoments()
}

const handleSizeChange = (val: number): void => {
  pagination.size = val
  pagination.current = 1
  getMoments()
}

const openCreate = (): void => {
  form.id = undefined
  form.content = ''
  form.visibility = 2
  form.status = 1
  dialogVisible.value = true
}

const openEdit = (row: AdminMomentItem): void => {
  form.id = row.id
  form.content = row.contentSummary || ''
  form.visibility = row.visibility ?? 2
  form.status = row.status ?? 1
  dialogVisible.value = true
}

const handleSubmit = async (): Promise<void> => {
  if (!form.content.trim()) {
    ElMessage.warning('请输入动态内容')
    return
  }
  submitting.value = true
  try {
    const payload = {
      id: form.id,
      content: form.content,
      visibility: form.visibility,
      status: form.status,
      hasText: true
    }
    if (form.id) {
      await weiYanApi.adminUpdateMoment(payload)
      ElMessage.success('更新成功')
    } else {
      await weiYanApi.adminSaveMoment(payload)
      ElMessage.success('新增成功')
    }
    dialogVisible.value = false
    getMoments()
  } catch (error: any) {
    ElMessage.error(error.message || '保存失败')
  } finally {
    submitting.value = false
  }
}

const handleDelete = async (row: AdminMomentItem): Promise<void> => {
  try {
    await ElMessageBox.confirm('确认删除该动态？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
      center: true
    })
    await weiYanApi.adminDeleteMoment(row.id)
    getMoments()
    ElMessage.success('删除成功！')
  } catch (error: any) {
    if (error !== 'cancel') ElMessage.error(error.message || '删除失败')
  }
}

onMounted((): void => {
  getMoments()
})
</script>

<style scoped>
.page-container { display: flex; flex-direction: column; gap: 16px; }
.page-card {
  background: #fff;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
  border: 1px solid #e2e8f0;
}
.toolbar {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: 16px;
}
.toolbar-row {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.filter-select { width: 140px; }
.toolbar-right { margin-left: auto; }
.table { width: 100%; font-size: 13.5px; }
.pagination { margin-top: 16px; text-align: right; }
.status-select { width: 160px; }
</style>
