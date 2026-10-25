<template>
  <div class="page-container">
    <div class="page-card">
      <div class="section-header">
        <el-icon size="16"><FolderOpened /></el-icon>
        <span>文件管理</span>
      </div>

      <el-tabs v-model="activeTab" @tab-change="onTabChange">
        <el-tab-pane label="文件库" name="library">
          <div class="toolbar">
            <el-input v-model="query.keyword" placeholder="按文件名搜索" clearable class="filter-input"
                      @keyup.enter="search" @clear="search" />
            <el-select v-model="query.scene" placeholder="业务场景" clearable class="filter-select" @change="search">
              <el-option v-for="item in FILE_SCENES" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
            <el-button type="primary" @click="search">搜索</el-button>
            <el-button @click="load">刷新</el-button>
            <div class="spacer" />
            <el-button type="primary" :disabled="!query.scene" @click="uploadVisible = true">上传文件</el-button>
          </div>

          <div v-if="selectedIds.length" class="bulk">
            <span class="hint">已选 {{ selectedIds.length }} 项</span>
            <el-button size="small" @click="handleBulk(false)">移入回收站</el-button>
            <el-button size="small" type="danger" @click="handleBulk(true)">永久删除</el-button>
            <el-button size="small" link @click="clearSelection">清空选择</el-button>
          </div>

          <el-table ref="tableRef" v-loading="loading" :data="files" border stripe
                    header-cell-class-name="table-header" @selection-change="onSelect">
            <el-table-column type="selection" width="46" />
            <el-table-column prop="id" label="ID" width="70" align="center" />
            <el-table-column label="预览" width="72" align="center">
              <template #default="{ row }">
                <el-image v-if="canPreview(row)" :src="fileUrl(row)" fit="cover" class="thumb"
                          :preview-src-list="[fileUrl(row)]" preview-teleported />
                <el-icon v-else class="thumb-icon"><Document /></el-icon>
              </template>
            </el-table-column>
            <el-table-column label="名称" min-width="190" show-overflow-tooltip>
              <template #default="{ row }">
                <el-button link type="primary" @click="openDetail(row)">
                  {{ row.originalName || row.storedName || row.id }}
                </el-button>
              </template>
            </el-table-column>
            <el-table-column label="场景" width="110" align="center">
              <template #default="{ row }">{{ sceneLabel(row.scene) }}</template>
            </el-table-column>
            <el-table-column label="大小" width="96" align="center">
              <template #default="{ row }">{{ formatBytes(row.fileSize) }}</template>
            </el-table-column>
            <el-table-column prop="mimeType" label="MIME" width="150" show-overflow-tooltip />
            <el-table-column label="存储" width="88" align="center">
              <template #default="{ row }">{{ storageLabel(row.thirdPartyName) }}</template>
            </el-table-column>
            <el-table-column label="引用" width="76" align="center">
              <template #default="{ row }">
                <el-tag :type="row.refCount ? 'primary' : 'info'" size="small">{{ row.refCount ?? 0 }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="状态" width="82" align="center">
              <template #default="{ row }">
                <el-tag :type="statusTag(row.status)" size="small">{{ statusLabel(row.status) }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="创建时间" width="160" align="center">
              <template #default="{ row }">{{ formatTime(row.createTime) }}</template>
            </el-table-column>
            <el-table-column label="操作" width="130" align="center" fixed="right">
              <template #default="{ row }">
                <el-button link type="primary" size="small" @click="openDetail(row)">详情</el-button>
                <el-button link type="danger" size="small" @click="handleDelete(row)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>

          <div class="pagination">
            <el-pagination background layout="total, sizes, prev, pager, next" :total="total"
                           v-model:current-page="query.current" v-model:page-size="query.size"
                           :page-sizes="[10, 20, 50]" @current-change="load" @size-change="search" />
          </div>
        </el-tab-pane>

        <el-tab-pane label="回收站" name="recycle" lazy>
          <RecyclePanel />
        </el-tab-pane>

        <el-tab-pane label="治理" name="governance" lazy>
          <GovernancePanel />
        </el-tab-pane>
      </el-tabs>
    </div>

    <el-dialog v-model="uploadVisible" title="上传文件" width="520px" :append-to-body="true"
               :close-on-click-modal="false" destroy-on-close center>
      <div class="dialog-section">
        <div class="form-row">
          <span class="form-label">业务场景：</span>
          <span>{{ sceneLabel(query.scene) }}</span>
        </div>
        <div class="form-row">
          <span class="form-label">存储平台：</span>
          <el-select v-model="storeType" placeholder="存储平台" style="width: 150px">
            <el-option label="七牛云" value="qiniu" />
            <el-option label="服务器" value="local" />
          </el-select>
        </div>
        <UploadPicture scope="admin" :prefix="query.scene" :storeType="storeType" :list-type="'text'"
                       :accept="'image/*, video/*, audio/*'" :max-size="100" :max-number="10"
                       @addPicture="onUploaded" />
      </div>
    </el-dialog>

    <FileDetailDrawer v-model="detailVisible" :file-id="detailId" />
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Document, FolderOpened } from '@element-plus/icons-vue';
import UploadPicture from '@/components/media/UploadPicture.vue';
import FileDetailDrawer from './components/FileDetailDrawer.vue';
import RecyclePanel from './components/RecyclePanel.vue';
import GovernancePanel from './components/GovernancePanel.vue';
import { fileApi } from '@/api/index';
import { FILE_SCENES } from '@/api/types';
import type { FileItem } from '@/api/types';
import { fileUrl, formatBytes, formatTime, isImageFile, sceneLabel, storageLabel } from '@/utils/file/fileFormat';

const activeTab = ref<'library' | 'recycle' | 'governance'>('library');
const loading = ref(false);
const files = ref<FileItem[]>([]);
const total = ref(0);
const query = reactive({ current: 1, size: 10, keyword: '', scene: '' });
const selectedIds = ref<string[]>([]);
const tableRef = ref<any>(null);

const uploadVisible = ref(false);
const storeType = ref<string>(localStorage.getItem('defaultStoreType') || 'qiniu');

const detailVisible = ref(false);
const detailId = ref<string | null>(null);

const canPreview = (row: FileItem): boolean => isImageFile(row) && !!row.cdnDomain;
const statusLabel = (status?: number): string => status === 0 ? '禁用' : status === 2 ? '审核中' : '正常';
const statusTag = (status?: number): 'success' | 'info' | 'warning' => status === 0 ? 'info' : status === 2 ? 'warning' : 'success';

const load = async (): Promise<void> => {
  loading.value = true;
  try {
    const page = await fileApi.listFiles({ ...query });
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

const onSelect = (rows: FileItem[]): void => {
  selectedIds.value = rows.map(row => row.id);
};

const clearSelection = (): void => {
  tableRef.value?.clearSelection();
  selectedIds.value = [];
};

const openDetail = (row: FileItem): void => {
  detailId.value = row.id;
  detailVisible.value = true;
};

const handleDelete = async (row: FileItem): Promise<void> => {
  try {
    await ElMessageBox.confirm(`将「${row.originalName || row.id}」移入回收站？`, '删除文件', {
      confirmButtonText: '移入回收站', cancelButtonText: '取消', type: 'warning'
    });
  } catch {
    return;
  }
  try {
    await fileApi.deleteFile({ id: row.id });
    ElMessage.success('已移入回收站');
    await load();
  } catch {
    // 拦截器统一提示
  }
};

const handleBulk = async (force: boolean): Promise<void> => {
  const action = force ? '永久删除' : '移入回收站';
  try {
    await ElMessageBox.confirm(`确认将 ${selectedIds.value.length} 个文件${action}？${force ? '该操作不可恢复。' : ''}`, '批量操作', {
      confirmButtonText: action, cancelButtonText: '取消', type: force ? 'error' : 'warning'
    });
  } catch {
    return;
  }
  try {
    const result = await fileApi.batchFiles({ ids: selectedIds.value, dryRun: false, force });
    const skipped = result.skipped ?? 0;
    ElMessage.success(skipped ? `已处理 ${result.deleted} 条，${skipped} 条被跳过` : `已处理 ${result.deleted} 条`);
    clearSelection();
    await load();
  } catch {
    // 拦截器统一提示
  }
};

const onUploaded = (): void => {
  uploadVisible.value = false;
  load();
};

const onTabChange = (name: string | number): void => {
  if (name === 'library') load();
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
.section-header {
  display: flex; align-items: center; gap: 8px;
  font-size: 15px; font-weight: 600; color: #1a1d2e;
  margin-bottom: 12px; padding-bottom: 12px;
  border-bottom: 1px solid #f0f0f0;
}
.toolbar { display: flex; align-items: center; gap: 10px; margin-bottom: 14px; flex-wrap: wrap; }
.filter-input { width: 220px; }
.filter-select { width: 150px; }
.spacer { flex: 1; }
.hint { font-size: 12px; color: #94a3b8; }
.bulk {
  display: flex; align-items: center; gap: 10px;
  padding: 8px 12px; margin-bottom: 12px;
  background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px;
}
.thumb { width: 36px; height: 36px; border-radius: 6px; display: block; margin: auto; }
.thumb-icon { color: #94a3b8; }
.pagination { margin-top: 16px; text-align: right; }
.dialog-section { padding: 4px 0; }
.form-row { display: flex; align-items: center; gap: 8px; margin-bottom: 12px; }
.form-label { font-size: 14px; color: #475569; white-space: nowrap; }
</style>
