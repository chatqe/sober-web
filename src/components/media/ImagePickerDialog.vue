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
      <el-select v-if="!lockScene" v-model="scene" :disabled="uploading" class="scene-select" placeholder="全部类型" @change="search">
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
          :disabled="uploading"
          class="name-input"
          placeholder="单张命名（可选）"
          clearable />
        <input ref="singleInput" type="file" hidden :accept="accept" @change="chooseFiles" />
        <input ref="batchInput" type="file" multiple hidden :accept="accept" @change="chooseFiles" />
        <el-button class="upload-trigger" :disabled="!canUpload || uploading" @click="singleInput?.click()">
          <el-icon class="mr-4"><Upload /></el-icon>上传
        </el-button>
        <el-button class="batch-trigger" :disabled="!canUpload || uploading" @click="batchInput?.click()">
          <el-icon class="mr-4"><Files /></el-icon>批量上传
        </el-button>
      </template>
      <span class="total-tip">共 {{ total }} 张</span>
    </div>

    <template v-if="!multiple">
      <p v-if="interrupted" class="upload-hint" role="status">账号或上传目标已变更，后续上传已停止。</p>
      <div v-else-if="entries.length" class="upload-result">
        <div role="status" aria-live="polite">
          <template v-if="uploading">正在处理 {{ processed + 1 }} / {{ entries.length }}，关闭弹窗将停止后续上传</template>
          <template v-else>已入库 {{ completed }} / {{ entries.length }} 张{{ completed ? '，请在下方选择' : '' }}</template>
        </div>
        <ul v-if="problems.length" class="upload-problems">
          <li v-for="(row, i) in problems" :key="i">
            <span>{{ row.file.name }} · {{ row.message }}</span>
            <el-button v-if="row.status === 'failed'" size="small" :disabled="uploading" @click="retry(row)">重试</el-button>
          </li>
        </ul>
      </div>
      <p v-else class="upload-hint">
        {{ canUpload ? '上传至' + uploadLabel + '，每张最多 ' + maxSize + ' MB。批量上传保留各自原名。' : '请先选择图片类型再上传' }}
      </p>
    </template>

    <!-- 图片卡片网格 -->
    <div v-loading="loading" class="picker-body">
      <ContentState v-if="loadFailed" retry text="图库加载失败" @retry="load" />
      <div v-else-if="list.length" class="pic-grid">
        <button
          type="button"
          v-for="item in list"
          :key="item.id"
          class="pic-card"
          :class="{ 'is-active': isSelected(item) }"
          :aria-pressed="isSelected(item)"
          :disabled="uploading || excludedIds?.includes(item.id)"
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
      <el-empty v-else-if="!loading && !interrupted" :description="multiple ? '暂无可选图片' : '没有匹配的图片，可在上方上传'" :image-size="80" />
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
          <el-button type="primary" :disabled="uploading || !selected.length" @click="confirm">{{ multiple ? '添加图片' : '使用该图片' }}</el-button>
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
import { computed, onUnmounted, ref, watch } from 'vue';
import { ElMessage } from 'element-plus';
import { Check, Document, Files, Picture, Search, Upload } from '@element-plus/icons-vue';
import { fileApi } from '@/api/modules';
import { usePickerUploads } from './usePickerUploads';
import ContentState from '@/components/base/ContentState.vue';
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

const singleInput = ref<HTMLInputElement>();
const batchInput = ref<HTMLInputElement>();
const loading = ref(false);
const loadFailed = ref(false);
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

const canUpload = computed(() => !!scene.value && !!props.uploadPrefix);
const uploadLabel = computed(() => FILE_SCENES.find(item => item.value === props.uploadPrefix)?.label ?? '图库');

/** 无 mimeType 的历史数据不能当成非图片直接丢掉，保留到加载失败再降级 */
const isImage = (row: FileItem): boolean => !row.mimeType || isImageFile(row);

/** 缩略图优先走七牛变换，加载失败时回退原图，避免未启用变换时裂图 */
const cardSrc = (row: FileItem): string =>
  failedThumbs.value.has(row.id) ? fileUrl(row) : thumbUrl(row, 320);

const onThumbError = (id: string): void => {
  failedThumbs.value = new Set(failedThumbs.value).add(id);
};

let loadVersion = 0;
onUnmounted(() => { loadVersion += 1; });

const load = async (): Promise<void> => {
  const version = ++loadVersion;
  loading.value = true;
  loadFailed.value = false;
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
    if (!Array.isArray(page?.list)) throw new Error('图库返回数据格式不正确');
    list.value = page.list.filter(file => isImage(file)
      && (!multiple.value || (file.status === 1 && isImageFile(file))));
    total.value = page.total || 0;
  } catch {
    if (version === loadVersion) {
      loadFailed.value = true;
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

const { entries, completed, processed, problems, uploading, interrupted, start, retry, clearUploads } =
  usePickerUploads(props, () => {
    // 上传始终使用调用页的目标分类，成功后切回该分类以便立即找到新图。
    scene.value = props.uploadPrefix;
    keyword.value = '';
    uploadName.value = '';
    search();
  });

watch(interrupted, stopped => {
  if (!stopped) return;
  loadVersion++;
  selected.value = [];
  list.value = [];
  total.value = 0;
  loading.value = false;
  loadFailed.value = false;
});

function chooseFiles(event: Event) {
  const input = event.target as HTMLInputElement;
  const files = Array.from(input.files ?? []);
  input.value = '';
  if (!canUpload.value || multiple.value || uploading.value) return;
  start(files, uploadName.value);
}

// 兼容父组件在已打开状态下条件挂载；不依赖弹窗过渡的 open 事件。
watch(() => props.modelValue, visible => {
  if (!visible) {
    clearUploads();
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
  if (!first || uploading.value) return;
  if (multiple.value) emit('confirmMany', selected.value);
  else emit('confirm', first, fileUrl(first));
  emit('update:modelValue', false);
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

.toolbar .batch-trigger { margin-left: 0; }
.upload-hint, .upload-result {
  margin: 0 0 12px;
  font-size: 13px;
  line-height: 1.5;
  color: var(--el-text-color-secondary);
}
.upload-problems {
  padding: 0;
  margin: 5px 0 0;
  list-style: none;
  max-height: 100px;
  overflow: auto;
  color: var(--el-color-danger);
}
.upload-problems li {
  display: flex;
  justify-content: space-between;
  align-items: center;
  overflow-wrap: anywhere;
  gap: 8px;
  padding: 3px 0;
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
  .toolbar { gap: 8px; }
  .scene-select, .name-input { width: 100%; }
  .search-input { flex: 1 1 130px; min-width: 0; }
  .total-tip { display: none; }
  .picker-footer { flex-wrap: wrap; gap: 8px; }
  .picker-footer > div { display: flex; flex-wrap: wrap; gap: 6px; }
  .picker-footer .el-button { margin-left: 0; }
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
