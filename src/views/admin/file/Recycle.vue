<template>
  <div class="page-container">
    <div class="page-card">
      <FilePageHeader
        title="回收站"
        description="移入回收站的文件仍占用存储；恢复后重新出现在文件库，永久删除不可恢复。"
        :icon="Delete"
      >
        <template #actions>
          <el-button link type="primary" @click="router.push('/admin/file/list')">返回文件库</el-button>
        </template>
      </FilePageHeader>

      <div class="toolbar">
        <el-input v-model="query.keyword" placeholder="按文件名搜索" clearable class="filter-input"
                  @keyup.enter="search" @clear="search" />
        <el-select v-model="query.scene" placeholder="业务场景" clearable class="filter-select" @change="search">
          <el-option v-for="item in FILE_SCENES" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
        <el-button type="primary" @click="search">搜索</el-button>
        <el-button @click="load">刷新</el-button>
      </div>

      <el-table v-loading="loading" :data="files" border stripe header-cell-class-name="table-header"
                empty-text="回收站为空">
        <el-table-column prop="id" label="ID" width="70" align="center" />
        <el-table-column prop="originalName" label="名称" min-width="180" show-overflow-tooltip />
        <el-table-column label="场景" width="110" align="center">
          <template #default="{ row }">{{ sceneLabel(row.scene) }}</template>
        </el-table-column>
        <el-table-column label="大小" width="100" align="center">
          <template #default="{ row }">{{ formatBytes(row.fileSize) }}</template>
        </el-table-column>
        <el-table-column label="存储" width="90" align="center">
          <template #default="{ row }">{{ storageLabel(row.thirdPartyName) }}</template>
        </el-table-column>
        <el-table-column label="进入回收站" width="160" align="center">
          <template #default="{ row }">{{ formatTime(row.deletedAt) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="150" align="center" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="handleRestore(row)">恢复</el-button>
            <el-button type="danger" link size="small" @click="handlePurge(row)">永久删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination">
        <el-pagination background layout="total, sizes, prev, pager, next" :total="total"
                       v-model:current-page="query.current" v-model:page-size="query.size"
                       :page-sizes="[10, 20, 50]" @current-change="load" @size-change="search" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Delete } from '@element-plus/icons-vue';
import FilePageHeader from './components/FilePageHeader.vue';
import { fileApi } from '@/api/index';
import { FILE_SCENES } from '@/api/types';
import type { FileItem } from '@/api/types';
import { formatBytes, formatTime, sceneLabel, storageLabel } from '@/utils/file/fileFormat';

const router = useRouter();

const loading = ref(false);
const files = ref<FileItem[]>([]);
const total = ref(0);
const query = reactive({ current: 1, size: 10, keyword: '', scene: '' });

const load = async (): Promise<void> => {
  loading.value = true;
  try {
    const page = await fileApi.listRecycleFiles({ ...query });
    files.value = page.list ?? [];
    total.value = page.total ?? 0;
  } catch {
    // 请求失败由响应拦截器统一提示
  } finally {
    loading.value = false;
  }
};

const search = (): void => {
  query.current = 1;
  load();
};

const handleRestore = async (row: FileItem): Promise<void> => {
  try {
    await ElMessageBox.confirm(`确认恢复「${row.originalName || row.id}」？`, '恢复文件', {
      confirmButtonText: '恢复', cancelButtonText: '取消', type: 'warning'
    });
  } catch {
    return;
  }
  try {
    await fileApi.restoreFile(row.id);
    ElMessage.success('已恢复');
    await load();
  } catch {
    // 422/409 等由拦截器提示
  }
};

const handlePurge = async (row: FileItem): Promise<void> => {
  try {
    await ElMessageBox.confirm(`「${row.originalName || row.id}」将被永久删除且无法恢复，是否继续？`, '永久删除', {
      confirmButtonText: '永久删除', cancelButtonText: '取消', type: 'error'
    });
  } catch {
    return;
  }
  try {
    await fileApi.deleteFile({ id: row.id, force: true });
    ElMessage.success('已永久删除');
    await load();
  } catch {
    // 被引用时后端返回 409，由拦截器提示
  }
};

onMounted(load);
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
.toolbar { display: flex; align-items: center; gap: 10px; margin-bottom: 14px; flex-wrap: wrap; }
.filter-input { width: 220px; }
.filter-select { width: 150px; }
.pagination { margin-top: 16px; text-align: right; }
</style>
