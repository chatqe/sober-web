<template>
  <div class="page-container">
    <div class="page-card">
      <FilePageHeader
        title="文件库"
        description="所有已登记文件；删除后进入回收站，可恢复或永久删除。"
        :icon="FolderOpened"
      >
        <template #actions>
          <el-button link type="primary" @click="goTo('/admin/file/recycle')">回收站</el-button>
          <el-button link type="primary" @click="goTo('/admin/file/governance')">治理工具</el-button>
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
        <el-segmented v-model="viewMode" :options="viewOptions" size="small" @change="onViewChange" />
        <div class="spacer" />
        <el-tooltip content="上传前需先选择业务场景" :disabled="!!query.scene" placement="top">
          <span>
            <el-button type="primary" :disabled="!query.scene" @click="uploadVisible = true">上传文件</el-button>
          </span>
        </el-tooltip>
      </div>

      <div v-if="selectedIds.length" class="bulk">
        <span class="hint">已选 {{ selectedIds.length }} 项</span>
        <el-button size="small" @click="handleBulk(false)">移入回收站</el-button>
        <el-button size="small" type="danger" @click="handleBulk(true)">永久删除</el-button>
        <el-button size="small" link @click="clearSelection">清空选择</el-button>
      </div>

      <div v-if="viewMode === 'card'" v-loading="loading" class="file-grid">
        <div v-for="row in files" :key="row.id" class="file-card"
             :class="{ 'is-selected': isSelected(row.id) }">
          <div class="cover" @click="openDetail(row)">
            <el-image v-if="canPreview(row)" class="cover-img" :src="cardSrc(row)" fit="cover" lazy
                      @error="onThumbError(row.id)">
              <template #error>
                <div class="cover-fallback">
                  <el-icon :size="28"><Document /></el-icon>
                  <span class="ext">{{ extLabel(row) }}</span>
                </div>
              </template>
            </el-image>
            <div v-else class="cover-fallback">
              <el-icon :size="28"><Document /></el-icon>
              <span class="ext">{{ extLabel(row) }}</span>
            </div>

            <button class="check" :class="{ 'is-on': isSelected(row.id) }" type="button"
                    :title="isSelected(row.id) ? '取消选择' : '选择'" @click.stop="toggleSelect(row.id)">
              <el-icon v-if="isSelected(row.id)"><Check /></el-icon>
            </button>

            <div class="ref-badge" :class="{ 'is-active': (row.refCount ?? 0) > 0 }"
                 :title="`被引用 ${row.refCount ?? 0} 次`">
              <el-icon><Link /></el-icon>
              <span>{{ row.refCount ?? 0 }}</span>
            </div>

            <div class="hover-actions">
              <button class="act" type="button" title="详情" @click.stop="openDetail(row)">
                <el-icon><View /></el-icon>
              </button>
              <button class="act" type="button" title="复制链接" @click.stop="copyLink(row)">
                <el-icon><CopyDocument /></el-icon>
              </button>
              <button class="act" type="button" title="编辑信息" @click.stop="openEdit(row)">
                <el-icon><Edit /></el-icon>
              </button>
              <button class="act is-danger" type="button" title="移入回收站"
                      @click.stop="handleDelete(row)">
                <el-icon><Delete /></el-icon>
              </button>
            </div>
          </div>

          <div class="meta" @click="openDetail(row)">
            <el-tooltip :content="displayName(row)" placement="top" :show-after="400">
              <div class="name">{{ displayName(row) }}</div>
            </el-tooltip>
            <div class="sub">
              <span class="scene">{{ sceneLabel(row.scene) }}</span>
              <span class="size">{{ formatBytes(row.fileSize) }}</span>
            </div>
          </div>
        </div>

        <el-empty v-if="!loading && !files.length" class="grid-empty" :description="emptyText" />
      </div>

      <el-table v-else ref="tableRef" v-loading="loading" :data="files" border stripe
                header-cell-class-name="table-header" :empty-text="emptyText"
                @selection-change="onSelect">
        <el-table-column type="selection" width="46" />
        <el-table-column prop="id" label="ID" width="70" align="center" />
        <el-table-column label="预览" width="72" align="center">
          <template #default="{ row }">
            <el-image v-if="canPreview(row)" :src="fileUrl(row)" fit="cover" class="thumb"
                      :preview-src-list="[fileUrl(row)]" preview-teleported>
              <template #error><el-icon class="thumb-icon"><Document /></el-icon></template>
            </el-image>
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
        <el-table-column label="操作" width="170" align="center" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="openDetail(row)">详情</el-button>
            <el-button link type="primary" size="small" @click="openEdit(row)">编辑</el-button>
            <el-button link type="danger" size="small" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination">
        <el-pagination background layout="total, sizes, prev, pager, next" :total="total"
                       v-model:current-page="query.current" v-model:page-size="query.size"
                       :page-sizes="[20, 40, 60]" @current-change="load" @size-change="search" />
      </div>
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

    <el-dialog v-model="editVisible" title="编辑文件信息" width="460px" :append-to-body="true"
               :close-on-click-modal="false" destroy-on-close center>
      <el-form label-width="84px" @submit.prevent>
        <el-form-item label="文件名">
          <el-input v-model="editForm.originalName" maxlength="255" show-word-limit
                    placeholder="输入文件名" @keyup.enter="submitEdit" />
        </el-form-item>
        <el-form-item label="业务场景">
          <el-select v-model="editForm.scene" placeholder="选择业务场景" style="width: 100%">
            <el-option v-for="item in FILE_SCENES" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <div class="form-tip">存储路径、文件类型与归属由上传链路决定，不支持修改。</div>
      </el-form>
      <template #footer>
        <el-button @click="editVisible = false">取消</el-button>
        <el-button type="primary" :loading="editSaving" @click="submitEdit">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Check, CopyDocument, Delete, Document, Edit, FolderOpened, Link, View } from '@element-plus/icons-vue';
import UploadPicture from '@/components/media/UploadPicture.vue';
import FileDetailDrawer from './components/FileDetailDrawer.vue';
import FilePageHeader from './components/FilePageHeader.vue';
import { fileApi } from '@/api/index';
import { FILE_SCENES } from '@/api/types';
import type { FileItem } from '@/api/types';
import { fileUrl, formatBytes, formatTime, isImageFile, sceneLabel, storageLabel, thumbUrl } from '@/utils/file/fileFormat';

const router = useRouter();
const goTo = (path: string): void => { router.push(path); };

const loading = ref(false);
const files = ref<FileItem[]>([]);
const total = ref(0);
const query = reactive({ current: 1, size: 20, keyword: '', scene: '' });
const selectedIds = ref<string[]>([]);
const tableRef = ref<any>(null);

const uploadVisible = ref(false);
const storeType = ref<string>(localStorage.getItem('defaultStoreType') || 'qiniu');

const detailVisible = ref(false);
const detailId = ref<string | null>(null);

const editVisible = ref(false);
const editSaving = ref(false);
const editForm = reactive({ id: '', originalName: '', scene: '' });

// 视图偏好：卡片便于认图，列表便于排查字段，选择记忆到本地
const viewMode = ref<string>(localStorage.getItem('fileViewMode') || 'card');
const viewOptions = [
  { label: '卡片', value: 'card' },
  { label: '列表', value: 'list' }
];

// 缩略图加载失败后回退原图，再失败由 el-image 的 error 插槽兜底
const failedThumbs = ref<Set<string>>(new Set());

const canPreview = (row: FileItem): boolean => isImageFile(row) && !!row.cdnDomain;
const displayName = (row: FileItem): string => row.originalName || row.storedName || row.id;
const extLabel = (row: FileItem): string =>
  (row.fileExt || row.mimeType?.split('/')[1] || 'file').replace(/^\./, '').slice(0, 6).toUpperCase();
const cardSrc = (row: FileItem): string =>
  failedThumbs.value.has(row.id) ? fileUrl(row) : thumbUrl(row, 480);
const onThumbError = (id: string): void => {
  if (failedThumbs.value.has(id)) return;
  failedThumbs.value = new Set(failedThumbs.value).add(id);
};

const isSelected = (id: string): boolean => selectedIds.value.includes(id);
const toggleSelect = (id: string): void => {
  selectedIds.value = isSelected(id)
    ? selectedIds.value.filter(item => item !== id)
    : [...selectedIds.value, id];
};
const emptyText = computed(() =>
  query.scene || query.keyword ? '没有符合条件的文件' : '暂无文件，选择业务场景后可上传'
);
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

const onViewChange = (): void => {
  localStorage.setItem('fileViewMode', viewMode.value);
  clearSelection();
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

const copyLink = async (row: FileItem): Promise<void> => {
  const url = fileUrl(row);
  if (!url) {
    ElMessage.warning('该文件暂无可用地址');
    return;
  }
  try {
    await navigator.clipboard.writeText(url);
    ElMessage.success('链接已复制');
  } catch {
    ElMessage.warning('复制失败，请手动复制');
  }
};

const openEdit = (row: FileItem): void => {
  editForm.id = row.id;
  editForm.originalName = displayName(row);
  editForm.scene = row.scene || '';
  editVisible.value = true;
};

const submitEdit = async (): Promise<void> => {
  const name = editForm.originalName.trim();
  if (!name) {
    ElMessage.warning('文件名不能为空');
    return;
  }
  editSaving.value = true;
  try {
    await fileApi.updateFile({ id: editForm.id, originalName: name, scene: editForm.scene || undefined });
    ElMessage.success('已保存');
    editVisible.value = false;
    await load();
  } catch {
    // 拦截器统一提示
  } finally {
    editSaving.value = false;
  }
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
.spacer { flex: 1; }
.hint { font-size: 12px; color: #94a3b8; }
.bulk {
  display: flex; align-items: center; gap: 10px;
  padding: 8px 12px; margin-bottom: 12px;
  background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px;
}
.thumb { width: 36px; height: 36px; border-radius: 6px; display: block; margin: auto; }
.thumb-icon { color: #94a3b8; }

/* 卡片视图：宽屏固定 6 列，窄屏逐级降列 */
.file-grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 16px;
  min-height: 200px;
}
@media (max-width: 1400px) { .file-grid { grid-template-columns: repeat(5, minmax(0, 1fr)); } }
@media (max-width: 1200px) { .file-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
@media (max-width: 960px) { .file-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
@media (max-width: 680px) { .file-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
.file-card {
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  background: #fff;
  overflow: hidden;
  transition: box-shadow 0.18s ease, border-color 0.18s ease, transform 0.18s ease;
}
.file-card:hover {
  border-color: #c7d2fe;
  box-shadow: 0 6px 18px rgba(79, 70, 229, 0.12);
  transform: translateY(-1px);
}
.file-card.is-selected {
  border-color: #6366f1;
  box-shadow: 0 0 0 2px rgba(99, 102, 241, 0.18);
}
.cover {
  position: relative;
  aspect-ratio: 4 / 3;
  background: #f8fafc;
  cursor: pointer;
}
.cover-img { width: 100%; height: 100%; display: block; }
.cover-fallback {
  width: 100%; height: 100%;
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px;
  color: #94a3b8;
}
.ext { font-size: 12px; font-weight: 600; letter-spacing: 0.4px; }
.check {
  position: absolute; top: 8px; right: 8px; z-index: 4;
  width: 22px; height: 22px; padding: 0;
  display: flex; align-items: center; justify-content: center;
  border: 1px solid #cbd5e1; border-radius: 6px;
  background: rgba(255, 255, 255, 0.92); color: #fff;
  cursor: pointer; opacity: 0;
  transition: opacity 0.15s ease, background 0.15s ease, border-color 0.15s ease;
}
.file-card:hover .check, .check.is-on { opacity: 1; }
.check.is-on { background: #6366f1; border-color: #6366f1; }
.ref-badge {
  position: absolute; right: 8px; bottom: 8px; z-index: 2;
  display: inline-flex; align-items: center; gap: 3px;
  padding: 2px 8px; border-radius: 999px;
  background: rgba(15, 23, 42, 0.55); color: #fff;
  font-size: 11px; line-height: 16px;
}
.ref-badge.is-active { background: rgba(79, 70, 229, 0.85); }
/* 悬停操作组：默认隐藏，移入卡片后浮于缩略图左上角 */
.hover-actions {
  position: absolute; top: 8px; left: 8px; z-index: 3;
  display: flex; align-items: center; gap: 6px;
  opacity: 0; transition: opacity 0.15s ease;
}
.file-card:hover .hover-actions { opacity: 1; }
.act {
  width: 26px; height: 26px; padding: 0;
  display: flex; align-items: center; justify-content: center;
  border: none; border-radius: 6px;
  background: rgba(51, 65, 85, 0.72); color: #fff;
  font-size: 14px; cursor: pointer;
  transition: background 0.15s ease;
}
.act:hover { background: rgba(30, 41, 59, 0.92); }
.act.is-danger:hover { background: #dc2626; }
/* 触屏无悬停，操作组常驻 */
@media (hover: none) { .hover-actions { opacity: 1; } }
.meta { padding: 8px 10px 10px; cursor: pointer; }
.name {
  font-size: 13px; font-weight: 500; color: #1a1d2e;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.sub {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  margin-top: 4px; font-size: 12px; color: #94a3b8;
}
.scene { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.size { flex-shrink: 0; }
.grid-empty { grid-column: 1 / -1; }
.pagination { margin-top: 16px; text-align: right; }
.dialog-section { padding: 4px 0; }
.form-tip { padding-left: 84px; font-size: 12px; color: #94a3b8; line-height: 1.6; }
.form-row { display: flex; align-items: center; gap: 8px; margin-bottom: 12px; }
.form-label { font-size: 14px; color: #475569; white-space: nowrap; }
</style>
