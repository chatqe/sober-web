<template>
  <div class="page-container">
    <ProTable
      v-model:page="query.current"
      v-model:page-size="query.size"
      :page-sizes="[20, 40, 60]"
      :total="total"
      @page-change="load"
      @size-change="search"
    >
      <template #header>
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
      </template>

      <template #toolbar>
        <el-input v-model="query.keyword" placeholder="按文件名搜索" clearable class="filter-input"
                  @keyup.enter="search" @clear="search" />
        <el-select v-model="query.scene" placeholder="业务场景" clearable class="filter-select" @change="search">
          <el-option v-for="item in FILE_SCENES" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
        <el-button type="primary" @click="search">搜索</el-button>
        <el-segmented v-model="viewMode" :options="viewOptions" size="small" class="view-switch"
                      aria-label="视图切换" @change="onViewChange">
          <template #default="{ item }">
            <el-tooltip :content="item.label" placement="top">
              <!-- 内联 SVG 对齐设计稿：卡片=四宫格窗口，列表=点线列表（EP 无同形图标） -->
              <svg v-if="item.value === 'card'" class="view-switch__svg" viewBox="0 0 16 16"
                   role="img" :aria-label="item.label">
                <rect x="2.2" y="2.2" width="11.6" height="11.6" rx="2.4" />
                <path d="M8 2.2v11.6M2.2 8h11.6" />
              </svg>
              <svg v-else class="view-switch__svg" viewBox="0 0 16 16" role="img" :aria-label="item.label">
                <circle cx="3" cy="4" r="1.2" /><circle cx="3" cy="8" r="1.2" /><circle cx="3" cy="12" r="1.2" />
                <path d="M6.8 4h7M6.8 8h7M6.8 12h7" />
              </svg>
            </el-tooltip>
          </template>
        </el-segmented>
      </template>
      <template #actions>
        <el-button type="primary" class="upload-btn" :icon="UploadFilled" @click="openUpload">上传文件</el-button>
      </template>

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

            <el-tooltip v-if="isLegacyQiniu(row)" placement="top"
                        content="域名已切换图床，七牛旧直链失效，待迁移后恢复">
              <span class="legacy-badge">待迁移</span>
            </el-tooltip>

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
        <el-table-column prop="id" label="ID" width="80" align="center" />
        <el-table-column label="预览" width="72" align="center">
          <template #default="{ row }">
            <el-image v-if="canPreview(row)" :src="thumbSrc(row, 120)" fit="cover" class="thumb"
                      :preview-src-list="[fileUrl(row)]" preview-teleported @error="onThumbError(row.id)">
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
        <el-table-column label="存储" width="110" align="center">
          <template #default="{ row }">
            {{ storageLabel(row.thirdPartyName) }}
            <el-tooltip v-if="isLegacyQiniu(row)" placement="top"
                        content="域名已切换图床，七牛旧直链失效，待迁移后恢复">
              <el-icon class="legacy-warn"><WarningFilled /></el-icon>
            </el-tooltip>
          </template>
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
        <el-table-column label="创建时间" width="170" align="center">
          <template #default="{ row }">{{ formatTime(row.createTime) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="130" align="center" fixed="right">
          <template #default="{ row }">
            <TableActions :items="[
              { action: 'view', onClick: () => openDetail(row) },
              { action: 'edit', onClick: () => openEdit(row) },
              { action: 'delete', onClick: () => handleDelete(row) },
            ]" />
          </template>
        </el-table-column>
      </el-table>
    </ProTable>

    <el-dialog v-model="uploadVisible" title="上传文件" width="min(560px, 92vw)"
               class="pro-dialog upload-dialog" :append-to-body="true"
               :close-on-click-modal="false" destroy-on-close>
      <p class="upload-lead">选择业务场景与存储平台后拖拽或点击添加文件；场景决定存储路径与引用归属。</p>
      <el-form label-position="top" class="pro-form upload-form" @submit.prevent>
        <div class="upload-row">
          <el-form-item label="业务场景" required>
            <el-select v-model="uploadScene" placeholder="请选择业务场景" class="pro-field--full">
              <el-option v-for="item in UPLOAD_SCENES" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
          </el-form-item>
          <el-form-item label="存储平台">
            <el-select v-model="storeType" placeholder="存储平台" class="pro-field--full">
              <el-option label="cfbed 图床" value="cfbed" />
              <el-option label="七牛云" value="qiniu" />
              <el-option label="服务器" value="local" />
            </el-select>
          </el-form-item>
        </div>
        <el-form-item label="上传命名">
          <el-input class="pro-field--full" v-model="uploadName" maxlength="255" clearable
                    placeholder="可选，仅单文件上传生效" />
          <div class="pro-form-tip">命名仅作列表展示名；多文件批量上传保留各自原名。</div>
        </el-form-item>
        <el-form-item label="上传文件" required>
          <!-- 场景未选时不渲染上传器：后端 scene 必填，前置引导避免无效请求 -->
          <UploadPicture v-if="uploadScene" :key="uploadScene" scope="admin" class="form-uploader"
                         :prefix="uploadScene" :storeType="storeType" :list-type="'text'"
                         :accept="'image/*, video/*, audio/*'" :max-size="100" :max-number="10"
                         :file-name="uploadName"
                         @addPicture="onUploaded" />
          <div v-else class="upload-gate">
            <el-icon :size="22"><UploadFilled /></el-icon>
            <span>请先选择业务场景，再添加上传文件</span>
          </div>
        </el-form-item>
      </el-form>
    </el-dialog>

    <FileDetailDrawer v-model="detailVisible" :file-id="detailId" />

    <el-dialog v-model="editVisible" title="编辑文件信息" width="520px" class="pro-dialog" :append-to-body="true"
               :close-on-click-modal="false" destroy-on-close>
      <el-form label-width="96px" class="pro-form" @submit.prevent>
        <el-form-item label="文件名">
          <el-input class="pro-field--full" v-model="editForm.originalName" maxlength="255" show-word-limit
                    placeholder="输入文件名" @keyup.enter="submitEdit" />
        </el-form-item>
        <el-form-item label="业务场景">
          <el-select v-model="editForm.scene" placeholder="选择业务场景">
            <el-option v-for="item in FILE_SCENES" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <div class="pro-form-tip">存储路径、文件类型与归属由上传链路决定，不支持修改。</div>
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
import { Check, CopyDocument, Delete, Document, Edit, FolderOpened, Link, UploadFilled, View, WarningFilled } from '@element-plus/icons-vue';
import UploadPicture from '@/components/media/UploadPicture.vue';
import FileDetailDrawer from './components/FileDetailDrawer.vue';
import FilePageHeader from './components/FilePageHeader.vue';
import { fileApi } from '@/api/index';
import { FILE_SCENES } from '@/api/types';
import type { FileItem } from '@/api/types';
import { fileUrl, formatBytes, formatTime, isImageFile, sceneLabel, storageLabel, thumbUrl } from '@/utils/file/fileFormat';
import { UPLOAD_SCENES, initialUploadScene } from '@/utils/file/uploadScene';

const router = useRouter();
const goTo = (path: string): void => { router.push(path); };

const loading = ref(false);
const files = ref<FileItem[]>([]);
const total = ref(0);
const query = reactive({ current: 1, size: 20, keyword: '', scene: '' });
const selectedIds = ref<string[]>([]);
const tableRef = ref<any>(null);

const uploadVisible = ref(false);
const uploadName = ref('');
// 弹框内独立选择场景：不再依赖列表筛选，打开时仅继承仍可用的筛选值
const uploadScene = ref('');
const storeType = ref<string>(localStorage.getItem('defaultStoreType') || 'qiniu');

const openUpload = (): void => {
  uploadScene.value = initialUploadScene(query.scene);
  uploadName.value = '';
  uploadVisible.value = true;
};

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

// 预览可用性与"能否拿到可解析地址"对齐：绝对 URL 可直接预览，
// 仅在彻底没有可用 URL 时才降级为文件图标（不再单纯依赖 cdnDomain 非空）
const canPreview = (row: FileItem): boolean => isImageFile(row) && !!fileUrl(row);
// 七牛存量行：下载域已交 cfbed Workers，旧直链实测返回 HTML 占位页，标记待迁移（迁移改 thirdPartyName 后自消）
const isLegacyQiniu = (row: FileItem): boolean => row.thirdPartyName === 3;
const displayName = (row: FileItem): string => row.originalName || row.storedName || row.id;
const extLabel = (row: FileItem): string =>
  (row.fileExt || row.mimeType?.split('/')[1] || 'file').replace(/^\./, '').slice(0, 6).toUpperCase();
const onThumbError = (id: string): void => {
  if (failedThumbs.value.has(id)) return;
  failedThumbs.value = new Set(failedThumbs.value).add(id);
};

/** 派生缩略图：命中失败集则回退原图，再失败由 el-image 的 error 插槽兜底 */
const thumbSrc = (row: FileItem, width: number): string =>
  failedThumbs.value.has(row.id) ? fileUrl(row) : thumbUrl(row, width);
const cardSrc = (row: FileItem): string => thumbSrc(row, 480);

const isSelected = (id: string): boolean => selectedIds.value.includes(id);
const toggleSelect = (id: string): void => {
  selectedIds.value = isSelected(id)
    ? selectedIds.value.filter(item => item !== id)
    : [...selectedIds.value, id];
};
const emptyText = computed(() =>
  query.scene || query.keyword ? '没有符合条件的文件' : '暂无文件，点击上传文件按钮添加'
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
.filter-input { width: 220px; }
.filter-select { width: 150px; }
.hint { font-size: 12px; color: var(--admin-text-muted); }
.bulk {
  display: flex; align-items: center; gap: 10px;
  padding: 8px 12px; margin-bottom: 12px;
  background: var(--admin-subtle); border: 1px solid var(--admin-border); border-radius: 8px;
}
.thumb { width: 36px; height: 36px; border-radius: 6px; display: block; margin: auto; }
.thumb-icon { color: var(--admin-text-muted); }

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
  border: 1px solid var(--admin-border);
  border-radius: 10px;
  background: var(--admin-card);
  overflow: hidden;
  transition: box-shadow 0.18s ease, border-color 0.18s ease, transform 0.18s ease;
}
.file-card:hover {
  border-color: var(--admin-border-hover);
  box-shadow: 0 6px 18px rgba(79, 70, 229, 0.12);
  transform: translateY(-1px);
}
.file-card.is-selected {
  border-color: var(--admin-accent);
  box-shadow: 0 0 0 2px rgba(99, 102, 241, 0.18);
}
.cover {
  position: relative;
  aspect-ratio: 4 / 3;
  background: var(--admin-subtle);
  cursor: pointer;
}
.cover-img { width: 100%; height: 100%; display: block; }
.cover-fallback {
  width: 100%; height: 100%;
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px;
  color: var(--admin-text-muted);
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
/* 七牛存量待迁移标记：warning 色混入卡片底色，亮暗主题均安全 */
.legacy-badge {
  position: absolute; top: 8px; right: 8px; z-index: 2;
  padding: 2px 8px; border-radius: 999px;
  border: 1px solid color-mix(in srgb, var(--el-color-warning) 35%, var(--admin-card));
  background: color-mix(in srgb, var(--el-color-warning) 14%, var(--admin-card));
  color: var(--el-color-warning);
  font-size: 11px; line-height: 16px; cursor: default;
}
.legacy-warn { margin-left: 4px; vertical-align: -2px; color: var(--el-color-warning); }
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
  font-size: 13px; font-weight: 500; color: var(--admin-text);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.sub {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  margin-top: 4px; font-size: 12px; color: var(--admin-text-muted);
}
.scene { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.size { flex-shrink: 0; }
.grid-empty { grid-column: 1 / -1; }

/* 视图切换：圆角外框 + 等宽纯图标段，选中段为浅色圆角方块；全部走主题变量，暗色自动适配 */
.view-switch {
  --el-segmented-color: var(--admin-text-muted);
  --el-segmented-bg-color: var(--admin-card);
  --el-segmented-item-selected-bg-color: color-mix(in srgb, var(--admin-accent) 14%, var(--admin-card));
  --el-segmented-item-selected-color: var(--admin-accent);
  --el-segmented-item-hover-bg-color: var(--admin-subtle);
  --el-segmented-item-hover-color: var(--admin-text);
  --el-segmented-item-active-bg-color: var(--admin-subtle);
  --el-segmented-padding: 4px;
  border: 1px solid var(--admin-border);
  border-radius: 14px;
}
/* 等宽固定段 + 显式居中：游标宽度由 JS 取段宽，等宽即对称 */
.view-switch :deep(.el-segmented__item) {
  flex: none; width: 34px; height: 30px; padding: 0;
  justify-content: center; border-radius: 10px;
}
.view-switch :deep(.el-segmented__item-label) {
  display: flex; align-items: center; justify-content: center;
}
.view-switch :deep(.el-segmented__item-selected) { border-radius: 10px; }
.view-switch__svg {
  width: 16px; height: 16px; display: block;
  fill: none; stroke: currentColor; stroke-width: 1.7;
  stroke-linecap: round; stroke-linejoin: round;
}
.view-switch__svg circle { fill: currentColor; stroke: none; }

/* 上传入口：常可点，渐变胶囊 + 图标，悬停微浮起；渐变走主题变量，暗色自动适配 */
.upload-btn {
  height: 34px; padding: 0 18px; border-radius: 9px;
  --el-button-border-color: transparent;
  --el-button-hover-border-color: transparent;
  --el-button-active-border-color: transparent;
  background-image: linear-gradient(135deg, var(--admin-accent), color-mix(in srgb, var(--admin-accent) 55%, var(--el-color-primary)));
  /* 字色取卡片面色：亮主题=白字配靛蓝，暗主题=深字配浅靛蓝，两态对比均达标 */
  color: var(--admin-card);
  font-weight: 600; letter-spacing: 0.2px;
  box-shadow: 0 2px 8px color-mix(in srgb, var(--admin-accent) 28%, transparent);
  transition: transform 0.15s ease, box-shadow 0.15s ease, filter 0.15s ease;
}
.upload-btn:hover, .upload-btn:focus {
  filter: brightness(1.08);
  color: var(--admin-card);
  transform: translateY(-1px);
  box-shadow: 0 4px 14px color-mix(in srgb, var(--admin-accent) 36%, transparent);
}
.upload-btn:active { transform: translateY(0); filter: brightness(0.96); }
</style>

<!-- 上传弹框 append-to-body 脱离组件树，scoped 不生效，用 .upload-dialog 限定非 scoped 块 -->
<style>
.upload-dialog .el-dialog__body { padding-bottom: 20px; }
.upload-dialog .upload-lead {
  margin: 0 0 14px;
  font-size: 12.5px; line-height: 1.6; color: var(--admin-text-muted);
}
/* 顶置 label + 双列行：场景/平台并排，弹框更紧凑 */
.upload-dialog .upload-form .el-form-item__label {
  padding-bottom: 6px; font-size: 13px; color: var(--admin-text-muted);
}
.upload-dialog .upload-row {
  display: grid; grid-template-columns: 1fr 1fr; gap: 0 14px;
}
.upload-dialog .upload-form .el-select { max-width: none; }
/* 上传区撑满内容区：拖拽框底色/边框走主题变量，悬停 accent 提示可交互 */
.upload-dialog .form-uploader { max-width: none; margin-top: 0; }
.upload-dialog .form-uploader .el-upload-dragger {
  padding: 22px 16px;
  background: var(--admin-subtle);
  border: 1px dashed var(--admin-border);
  border-radius: 10px;
  transition: border-color 0.15s ease, background 0.15s ease;
}
.upload-dialog .form-uploader .el-upload-dragger:hover {
  border-color: var(--admin-accent);
  background: color-mix(in srgb, var(--admin-accent) 6%, var(--admin-subtle));
}
.upload-dialog .form-uploader .el-upload__text,
.upload-dialog .form-uploader .el-upload__tip { color: var(--admin-text-muted); }
/* 提交按钮与入口同款渐变，整行宽降低寻找成本 */
.upload-dialog .form-uploader > div:last-child { margin-top: 12px !important; }
.upload-dialog .form-uploader .el-button {
  width: 100%; height: 36px; border: none; border-radius: 9px;
  --el-button-border-color: transparent;
  --el-button-hover-border-color: transparent;
  background-image: linear-gradient(135deg, var(--admin-accent), color-mix(in srgb, var(--admin-accent) 55%, var(--el-color-primary)));
  color: var(--admin-card); font-size: 13px; font-weight: 600;
}
.upload-dialog .form-uploader .el-button:hover,
.upload-dialog .form-uploader .el-button:focus {
  filter: brightness(1.08); color: var(--admin-card);
}
/* 场景未选占位：与拖拽框同形，引导先选场景 */
.upload-dialog .upload-gate {
  width: 100%; padding: 26px 16px;
  display: flex; flex-direction: column; align-items: center; gap: 8px;
  border: 1px dashed var(--admin-border); border-radius: 10px;
  background: var(--admin-subtle);
  color: var(--admin-text-muted); font-size: 12.5px;
}
@media (max-width: 640px) {
  .upload-dialog .upload-row { grid-template-columns: 1fr; }
}
</style>
