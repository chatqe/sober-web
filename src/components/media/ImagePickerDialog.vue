<template>
  <el-dialog
    :model-value="modelValue"
    :title="title"
    width="min(880px, 94vw)"
    top="6vh"
    append-to-body
    destroy-on-close
    class="image-picker"
    @update:model-value="emit('update:modelValue', $event)">
    <!-- 工具栏：类型筛选 + 关键词搜索 + 上传 + 总数 -->
    <div class="toolbar" :class="{ 'pick-many': multiple }">
      <el-select v-if="!lockScene" v-model="scene" class="scene-select" placeholder="全部类型" @change="search">
        <el-option label="全部类型" value="" />
        <el-option v-for="s in FILE_SCENES" :key="s.value" :label="s.label" :value="s.value" />
      </el-select>
      <el-input
        v-model="keyword"
        class="search-input"
        placeholder="搜索图片..."
        clearable
        @keyup.enter="search"
        @clear="search">
        <template #prefix>
          <el-icon><Search /></el-icon>
        </template>
      </el-input>
      <el-button type="primary" plain @click="search">搜索</el-button>
      <template v-if="!multiple">
        <el-input
          v-model="uploadName"
          class="name-input"
          placeholder="上传命名(可选)"
          clearable />
        <el-tooltip
          :disabled="canUpload"
          content="请先选择图片类型再上传"
          placement="top">
          <el-upload
            class="upload-trigger"
            :class="{ 'is-ready': canUpload }"
            :disabled="!canUpload"
            :show-file-list="false"
            :accept="accept"
            :multiple="false"
            :before-upload="beforeUpload"
            :http-request="doUpload">
            <el-button :loading="uploading" :disabled="!canUpload" :class="{ 'is-ready': canUpload }">
              <el-icon class="mr-4"><Upload /></el-icon>上传
            </el-button>
          </el-upload>
        </el-tooltip>
        <!-- 批量上传入口：仅预留 UI，功能尚未接入 -->
        <el-tooltip content="批量上传功能即将上线，当前可逐张上传" placement="top">
          <el-button class="batch-trigger" @click="onBatchEntry">
            <el-icon class="mr-4"><Files /></el-icon>批量上传
            <span class="batch-badge">规划中</span>
          </el-button>
        </el-tooltip>
      </template>
      <span class="total-tip">共 {{ total }} 张</span>
    </div>

    <!-- 图片卡片网格 -->
    <div v-loading="loading" class="picker-body">
      <div v-if="list.length" class="pic-grid">
        <button
          type="button"
          v-for="item in list"
          :key="item.id"
          class="pic-card"
          :class="{ 'is-active': isSelected(item) }"
          :aria-pressed="isSelected(item)"
          :disabled="excludedIds?.includes(item.id)"
          @click="select(item)">
          <div class="pic-thumb">
            <el-image v-if="isImage(item)" :src="cardSrc(item)" fit="cover" lazy @error="onThumbError(item.id)">
              <template #error>
                <div class="thumb-error"><el-icon><Picture /></el-icon></div>
              </template>
            </el-image>
            <div v-else class="thumb-error"><el-icon><Document /></el-icon></div>
          </div>
          <div class="pic-name" :title="item.originalName || item.storagePath">{{ item.originalName || item.storagePath }}</div>
          <span v-if="isSelected(item)" class="pic-check">
            <el-icon><Check /></el-icon>
          </span>
        </button>
      </div>
      <el-empty v-else :description="multiple ? '暂无可选图片' : '没有匹配的图片，可点击右上角上传'" :image-size="80" />
    </div>

    <div class="pager">
      <el-pagination
        v-model:current-page="current"
        v-model:page-size="pageSize"
        background
        :layout="multiple ? 'prev, pager, next' : 'sizes, prev, pager, next'"
        :pager-count="multiple ? 5 : 7"
        :page-sizes="[12, 24, 48]"
        :total="total"
        @current-change="load"
        @size-change="search" />
    </div>

    <template #footer>
      <div class="picker-footer">
        <span class="picked-tip">
          <template v-if="multiple">已选 {{ selected.length }} / {{ multipleLimit }}</template>
          <template v-else-if="selected[0]">
            已选：<b>{{ selected[0].originalName || selected[0].storagePath }}</b>
          </template>
          <template v-else>未选择图片</template>
        </span>
        <div>
          <el-button @click="emit('update:modelValue', false)">取消</el-button>
          <el-button type="primary" :disabled="!selected.length" @click="confirm">{{ multiple ? '添加图片' : '使用该图片' }}</el-button>
        </div>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
/**
 * 通用图片选择容器：从已有素材中挑一张，或在没有合适素材时当场上传一张。
 *
 * 供文章封面、站点 logo、用户头像等场景复用；列表来源分两种：
 * - library：后台媒体库（/file/admin/list，站长专属）
 * - mine：当前登录账号自己上传的图片（/file/my/list，C 端可用）
 */
import { computed, inject, onUnmounted, ref, watch } from 'vue';
import { ElMessage } from 'element-plus';
import type { UploadRequestOptions } from 'element-plus';
import { Check, Document, Files, Picture, Search, Upload } from '@element-plus/icons-vue';
import { fileApi } from '@/api/modules';
import { uploadApi } from '@/api/index.js';
import { FILE_SCENES } from '@/api/types/file';
import type { FileItem } from '@/api/types/file';
import { fileUrl, isImageFile, thumbUrl } from '@/utils/file/fileFormat';
import type { SessionScope } from '@/auth/types';

interface PickerProps {
  modelValue: boolean;
  title?: string;
  /** 会话域：同时决定上传走后台还是 C 端 */
  scope?: SessionScope;
  /** 列表来源 */
  source?: 'library' | 'mine';
  /** 初始业务场景筛选，空为全部类型 */
  scene?: string;
  /** 锁定场景：隐藏类型下拉，只允许在当前场景内挑选 */
  lockScene?: boolean;
  /** 上传落库用的业务前缀，由它映射 scene */
  uploadPrefix?: string;
  accept?: string;
  maxSize?: number;
  /** 传入剩余张数时启用跨页多选。批量上传由调用方处理。 */
  multipleLimit?: number;
  excludedIds?: string[];
}

const props = withDefaults(defineProps<PickerProps>(), {
  title: '选择图片',
  scope: 'admin',
  source: 'library',
  scene: '',
  lockScene: false,
  uploadPrefix: 'article-cover',
  accept: 'image/*',
  maxSize: 5,
});

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void;
  (e: 'confirm', file: FileItem, url: string): void;
  (e: 'confirmMany', files: FileItem[]): void;
}>();

interface AppConstants {
  qiniuUrl: string;
  qiniuDownload: string;
}

const $constant = inject<AppConstants>('$constant')!;

const loading = ref(false);
const uploading = ref(false);
const list = ref<FileItem[]>([]);
const total = ref(0);
const current = ref(1);
const pageSize = ref(24);
const scene = ref(props.scene);
const keyword = ref('');
const uploadName = ref('');
const selected = ref<FileItem[]>([]);
const multiple = computed(() => props.multipleLimit !== undefined);
const isSelected = (item: FileItem) => selected.value.some(file => file.id === item.id);
const failedThumbs = ref(new Set<string>());

/**
 * 上传前置校验：必须先选定一个具体图片类型（“全部类型”空值不放行）。
 * scene 在弹窗打开时即同步为 props.scene，故锁定场景（如头像=avatar）
 * 与已预置类型（如文章封面=article-cover、站点素材=system）都会自动放行，
 * 而未预置类型的场景则要求用户显式选择后才可上传。
 */
const canUpload = computed(() => !!scene.value);

/** 无 mimeType 的历史数据不能当成非图片直接丢掉，保留到加载失败再降级 */
const isImage = (row: FileItem): boolean => !row.mimeType || isImageFile(row);

/** 缩略图优先走七牛变换，加载失败时回退原图，避免未启用变换时裂图 */
const cardSrc = (row: FileItem): string =>
  failedThumbs.value.has(row.id) ? fileUrl(row) : thumbUrl(row, 320);

const onThumbError = (id: string): void => {
  failedThumbs.value = new Set(failedThumbs.value).add(id);
};

/** 本地存储仅对已验证的站长后台开放，C 端固定走七牛 */
const storeType = computed(() => {
  if (props.scope !== 'admin') return 'qiniu';
  return localStorage.getItem('defaultStoreType') || 'qiniu';
});

let loadVersion = 0;
onUnmounted(() => { loadVersion += 1; });

const load = async (): Promise<void> => {
  const version = ++loadVersion;
  loading.value = true;
  try {
    const params = {
      current: current.value,
      size: pageSize.value,
      scene: scene.value || undefined,
      keyword: keyword.value.trim() || undefined,
    };
    const page = props.source === 'mine'
      ? await fileApi.listMyFiles(params)
      : await fileApi.listFiles(params);
    if (version !== loadVersion || !props.modelValue) return;
    // 选图容器只展示图片：媒体库里可能混有音视频
    list.value = (page.list || []).filter(file => isImage(file)
      && (!multiple.value || (file.status === 1 && isImageFile(file))));
    total.value = page.total || 0;
  } catch {
    if (version === loadVersion) {
      list.value = [];
      total.value = 0;
    }
  } finally {
    if (version === loadVersion) loading.value = false;
  }
};

const search = (): void => {
  current.value = 1;
  load();
};

/** 批量上传入口暂只预留 UI：给出明确反馈，不做任何上传行为 */
const onBatchEntry = (): void => {
  ElMessage.info('批量上传功能即将上线，当前可逐张上传');
};

// 兼容父组件在已打开状态下条件挂载；不依赖弹窗过渡的 open 事件。
watch(() => props.modelValue, visible => {
  if (!visible) {
    loadVersion += 1;
    selected.value = [];
    return;
  }
  scene.value = props.scene;
  keyword.value = '';
  uploadName.value = '';
  selected.value = [];
  list.value = [];
  total.value = 0;
  failedThumbs.value = new Set();
  current.value = 1;
  void load();
}, { immediate: true });

const select = (item: FileItem): void => {
  if (isSelected(item)) {
    selected.value = selected.value.filter(file => file.id !== item.id);
  } else if (!multiple.value) {
    selected.value = [item];
  } else if (selected.value.length >= props.multipleLimit!) {
    ElMessage.warning(`最多还能选择 ${props.multipleLimit} 张图片`);
  } else {
    selected.value.push(item);
  }
};

const confirm = (): void => {
  const first = selected.value[0];
  if (!first) return;
  if (multiple.value) emit('confirmMany', selected.value);
  else emit('confirm', first, fileUrl(first));
  emit('update:modelValue', false);
};

const beforeUpload = (file: File): boolean => {
  if (props.accept === 'image/*' && file.type && !file.type.startsWith('image/')) {
    ElMessage.warning('仅支持图片文件');
    return false;
  }
  if (file.size > props.maxSize * 1024 * 1024) {
    ElMessage.warning(`图片最大为 ${props.maxSize}M！`);
    return false;
  }
  return true;
};

/** 复用上传链：凭证 → 直传 → 登记，成功后刷新列表，新图立即可选 */
const doUpload = async (options: UploadRequestOptions): Promise<void> => {
  if (!canUpload.value) {
    ElMessage.warning('请先选择图片类型再上传');
    return;
  }
  uploading.value = true;
  try {
    const result = await uploadApi.uploadMedia(
      options.file,
      props.scope,
      props.uploadPrefix,
      storeType.value,
      $constant.qiniuUrl,
      $constant.qiniuDownload,
      { fileName: uploadName.value.trim() || undefined },
    );
    if (result.registered) {
      ElMessage.success('上传成功，可直接选用');
    } else {
      // 文件已落到对象存储，但未能登记到媒体库：如实告知，避免“成功却选不到”的误导
      ElMessage.warning('文件已上传，但未登记到媒体库，可能不会出现在列表中');
    }
    uploadName.value = '';
    search();
  } catch {
    /* 拦截器与上传链统一提示 */
  } finally {
    uploading.value = false;
  }
};
</script>

<style scoped>
.image-picker :deep(.el-dialog__body) {
  padding-top: 12px;
}

.toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 14px;
}

.scene-select {
  width: 120px;
  flex: none;
}

.search-input {
  width: 200px;
  flex: none;
}

.name-input {
  width: 140px;
  flex: none;
}

.upload-trigger {
  display: inline-flex;
}

/* 选定图片类型后，上传按钮给出柔和高亮，暗示可点击 */
.upload-trigger.is-ready :deep(.el-button.is-ready) {
  border-color: var(--el-color-primary);
  color: var(--el-color-primary);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--el-color-primary) 22%, transparent);
  transition: box-shadow 0.2s ease, border-color 0.2s ease, color 0.2s ease;
}

.upload-trigger.is-ready :deep(.el-button.is-ready:hover) {
  box-shadow: 0 0 0 4px color-mix(in srgb, var(--el-color-primary) 32%, transparent);
}

/* 未选定类型时保持禁用观感 */
.upload-trigger :deep(.el-button.is-disabled) {
  cursor: not-allowed;
}

/* 批量上传入口：虚线弱化观感 + 「规划中」徽标，表明尚未开放 */
.batch-trigger {
  border: 1px dashed var(--el-border-color);
  background: var(--el-fill-color-lighter);
  color: var(--el-text-color-secondary);
  transition: color 0.15s ease, border-color 0.15s ease, background 0.15s ease;
}

.batch-trigger:hover,
.batch-trigger:focus {
  border-color: var(--el-color-primary);
  color: var(--el-color-primary);
  background: var(--el-fill-color-light);
}

.batch-badge {
  margin-left: 6px;
  padding: 1px 6px;
  border-radius: 999px;
  font-size: 10px;
  line-height: 1.5;
  color: var(--el-color-primary);
  background: color-mix(in srgb, var(--el-color-primary) 12%, transparent);
}

.mr-4 {
  margin-right: 4px;
}

.total-tip {
  margin-left: auto;
  font-size: 13px;
  color: var(--el-text-color-secondary);
}

.picker-body {
  min-height: 320px;
  max-height: 46vh;
  overflow-y: auto;
  padding: 2px;
}

.pic-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 12px;
}

.pic-card {
  padding: 0;
  min-width: 0;
  position: relative;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
  overflow: hidden;
  cursor: pointer;
  background: var(--el-bg-color-overlay);
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.pic-card:disabled { opacity: .45; cursor: default; }
.pic-card:not(:disabled):hover {
  border-color: var(--el-color-primary-light-5);
  box-shadow: var(--el-box-shadow-light);
}

.pic-card.is-active {
  border-color: var(--el-color-primary);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--el-color-primary) 28%, transparent);
}

.pic-thumb {
  aspect-ratio: 4 / 3;
  background: var(--el-fill-color-lighter);
}

.pic-thumb :deep(.el-image) {
  width: 100%;
  height: 100%;
}

.thumb-error {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--el-text-color-placeholder);
  font-size: 20px;
  background: var(--el-fill-color-light);
}

.pic-name {
  padding: 6px 8px;
  font-size: 12px;
  color: var(--el-text-color-regular);
  line-height: 1.4;
  background: var(--el-bg-color-overlay);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.pic-check {
  position: absolute;
  top: 6px;
  right: 6px;
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: var(--el-color-primary);
  color: var(--el-color-white);
  font-size: 12px;
}

.pager {
  display: flex;
  justify-content: center;
  margin-top: 14px;
}

.picker-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.picked-tip {
  font-size: 13px;
  color: var(--el-text-color-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.picked-tip b {
  color: var(--el-text-color-regular);
  font-weight: 500;
}

.pick-many .search-input { flex: 1 1 135px; min-width: 0; }

@media (max-width: 520px) {
  .pick-many .scene-select { width: 100%; }
  .pick-many .total-tip { display: none; }
  .picker-footer { flex-wrap: wrap; gap: 8px; }
  .picker-body { min-height: 140px; max-height: 38vh; }
  .pager { max-width: 100%; overflow-x: auto; justify-content: flex-start; }
}

@media (max-width: 960px) {
  .pic-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .toolbar {
    flex-wrap: wrap;
  }
}
</style>
