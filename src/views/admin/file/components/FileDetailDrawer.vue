<template>
  <el-drawer :model-value="modelValue" title="文件详情" size="680px" destroy-on-close
             @update:model-value="emit('update:modelValue', $event)">
    <div v-loading="loading" class="detail">
      <template v-if="detail">
        <el-descriptions :column="1" border size="small">
          <el-descriptions-item label="ID">{{ detail.id }}</el-descriptions-item>
          <el-descriptions-item label="名称">{{ detail.originalName || '-' }}</el-descriptions-item>
          <el-descriptions-item label="场景">{{ sceneLabel(detail.scene) }}</el-descriptions-item>
          <el-descriptions-item label="类型">{{ detail.mimeType || '-' }}</el-descriptions-item>
          <el-descriptions-item label="大小">{{ formatBytes(detail.fileSize) }}</el-descriptions-item>
          <el-descriptions-item label="尺寸">
            {{ detail.width && detail.height ? `${detail.width} × ${detail.height}` : '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="存储">{{ storageLabel(detail.thirdPartyName) }}</el-descriptions-item>
          <el-descriptions-item label="拥有者">
            {{ detail.ownerType || '-' }} / {{ detail.ownerId ?? '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="引用数">{{ detail.refCount ?? 0 }}</el-descriptions-item>
          <el-descriptions-item label="创建时间">{{ formatTime(detail.createTime) }}</el-descriptions-item>
          <el-descriptions-item label="回收站时间">
            {{ detail.deletedAt ? formatTime(detail.deletedAt) : '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="ETag">{{ detail.etag || '-' }}</el-descriptions-item>
        </el-descriptions>

        <div class="block">
          <div class="block-title">访问地址</div>
          <el-input :model-value="detail.visitPath || ''" readonly>
            <template #append>
              <el-button :disabled="!detail.visitPath" @click="copy(detail.visitPath)">复制</el-button>
            </template>
          </el-input>
        </div>

        <div class="block">
          <div class="block-title">派生图（{{ detail.variantMode || 'none' }}）</div>
          <div v-if="variantList.length" class="variants">
            <div v-for="item in variantList" :key="item.label" class="variant">
              <el-image :src="item.url" fit="cover" :preview-src-list="[item.url]" />
              <span>{{ item.label }}</span>
            </div>
          </div>
          <el-empty v-else description="无派生图" :image-size="56" />
        </div>

        <div class="block">
          <div class="block-title">引用（{{ refTotal }}）</div>
          <el-table :data="refs" size="small" border>
            <el-table-column label="业务类型" width="90" align="center">
              <template #default="{ row }">{{ bizTypeLabel(row.bizType) }}</template>
            </el-table-column>
            <el-table-column prop="bizId" label="业务ID" width="90" align="center" />
            <el-table-column label="主体" min-width="120" show-overflow-tooltip>
              <template #default="{ row }">{{ row.bizTitle || '-' }}</template>
            </el-table-column>
            <el-table-column prop="bizField" label="字段" width="70" align="center" />
            <el-table-column label="创建时间" width="150" align="center">
              <template #default="{ row }">{{ formatTime(row.createTime) }}</template>
            </el-table-column>
            <el-table-column label="操作" width="70" align="center">
              <template #default="{ row }">
                <el-tooltip v-if="refTarget(row.bizType, row.bizId)"
                            :content="row.bizAvailable === false ? '引用主体已删除或不可用' : refTarget(row.bizType, row.bizId)?.label"
                            placement="top">
                  <el-button link type="primary" :disabled="row.bizAvailable === false" @click="jumpRef(row)">来源</el-button>
                </el-tooltip>
              </template>
            </el-table-column>
          </el-table>
          <el-pagination
            v-if="refTotal > refSize"
            class="ref-pager"
            layout="prev, pager, next"
            :total="refTotal"
            :page-size="refSize"
            :current-page="refPage"
            @current-change="onRefPage"
          />
        </div>
      </template>
    </div>
  </el-drawer>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { fileApi } from '@/api/index';
import type { FileDetail, FileRefItem } from '@/api/types';
import { formatBytes, formatTime, sceneLabel, storageLabel, bizTypeLabel } from '@/utils/file/fileFormat';
import { refTarget } from '@/utils/file/fileRefTarget';

const router = useRouter();

const props = defineProps<{ modelValue: boolean; fileId: string | null }>();
const emit = defineEmits<{ (e: 'update:modelValue', value: boolean): void }>();

const loading = ref(false);
const detail = ref<FileDetail | null>(null);
const refs = ref<FileRefItem[]>([]);
const refTotal = ref(0);
const refPage = ref(1);
const refSize = ref(10);

const variantList = computed(() => {
  const variants = detail.value?.variants;
  if (!variants) return [];
  return [
    { label: '缩略图 320', url: variants.thumb },
    { label: '卡片图 800', url: variants.card },
    { label: '详情大图 1600', url: variants.hero }
  ].filter(item => !!item.url) as Array<{ label: string; url: string }>;
});

const loadRefs = async (id: string, page: number): Promise<void> => {
  const res = await fileApi.listFileRefs({ fileId: id, current: page, size: refSize.value }).catch(() => null);
  refs.value = res?.list ?? [];
  refTotal.value = res?.total ?? 0;
  refPage.value = page;
};

const onRefPage = (page: number): void => {
  if (props.fileId) void loadRefs(props.fileId, page);
};

// 引用溯源：新标签页打开主体管理页，保留抽屉现场；主体不可用时按钮已禁用兜底
const jumpRef = (row: FileRefItem): void => {
  const target = refTarget(row.bizType, row.bizId);
  if (!target || row.bizAvailable === false) return;
  window.open(router.resolve({ path: target.path, query: target.query }).href, '_blank', 'noopener');
};

const load = async (id: string): Promise<void> => {
  loading.value = true;
  detail.value = null;
  refs.value = [];
  refTotal.value = 0;
  try {
    const [info] = await Promise.all([
      fileApi.getFileDetail(id),
      loadRefs(id, 1)
    ]);
    detail.value = info;
  } catch {
    // 错误提示由请求拦截器统一发出（见 README 错误提示唯一来源契约）
  } finally {
    loading.value = false;
  }
};

const copy = async (value?: string): Promise<void> => {
  if (!value) return;
  try {
    await navigator.clipboard.writeText(value);
    ElMessage.success('已复制访问地址');
  } catch {
    ElMessage.warning('浏览器不允许自动复制，请手动选择');
  }
};

watch(() => [props.modelValue, props.fileId], ([visible, id]) => {
  if (visible && id) load(id as string);
});
</script>

<style scoped>
.detail { min-height: 200px; }
.block { margin-top: 18px; }
.block-title { font-size: 14px; font-weight: 600; color: var(--admin-text); margin-bottom: 8px; }
.variants { display: flex; gap: 12px; flex-wrap: wrap; }
.variant { display: flex; flex-direction: column; align-items: center; gap: 6px; font-size: 12px; color: var(--admin-text-secondary); }
.variant :deep(.el-image) { width: 140px; height: 96px; border-radius: 8px; background: var(--admin-active-bg); }
.ref-pager { margin-top: 8px; justify-content: flex-end; }
</style>
