<template>
  <div class="page-container">
    <FilePageHeader
      title="治理工具"
      description="扫描未登记对象、补登记与清理未引用文件；所有写操作默认仅预演，确认后再执行。"
      :icon="Tools"
    >
      <template #actions>
        <el-button link type="primary" @click="router.push('/admin/file/list')">返回文件库</el-button>
        <el-button link type="primary" @click="router.push('/admin/file/recycle')">回收站</el-button>
      </template>
    </FilePageHeader>

    <el-card shadow="never" class="panel">
      <template #header>
        <div class="panel-header">
          <span>孤儿扫描</span>
          <span class="hint">按 key 前缀比对对象存储与登记表，扫描只读；补登记默认仅预演</span>
        </div>
      </template>

      <div class="toolbar">
        <el-input v-model="scanQuery.prefix" placeholder="key 前缀，如 avatar/；留空表示整个 bucket" class="prefix" />
        <el-input-number v-model="scanQuery.limit" :min="1" :max="5000" :step="100" />
        <el-button type="primary" :loading="scanning" :disabled="scanUnsupported" @click="handleScan">扫描</el-button>
      </div>

      <el-alert v-if="scanUnsupported" type="warning" :closable="false" show-icon class="summary"
                :title="scanResult?.unsupportedReason || '当前存储不支持孤儿扫描/补登记'" />

      <el-alert v-if="scanResult" type="info" :closable="false" show-icon class="summary"
                :title="`存储=${scanResult.storeType} 扫描=${scanResult.scanned} 已登记=${scanResult.registered} 未登记=${scanResult.orphanCount}${scanResult.truncated ? '（结果被 limit 截断）' : ''}`" />

      <el-table v-if="scanResult" :data="scanResult.list" border size="small" max-height="300"
                empty-text="该前缀下没有未登记对象" @selection-change="onOrphanSelect">
        <el-table-column type="selection" width="46" />
        <el-table-column prop="key" label="key" min-width="240" show-overflow-tooltip />
        <el-table-column label="大小" width="100" align="center">
          <template #default="{ row }">{{ formatBytes(row.size) }}</template>
        </el-table-column>
        <el-table-column prop="mimeType" label="MIME" width="160" show-overflow-tooltip />
        <el-table-column label="上传时间" width="170" align="center">
          <template #default="{ row }">{{ formatPutTime(row.putTime) }}</template>
        </el-table-column>
      </el-table>

      <div v-if="scanResult" class="actions">
        <span class="hint">已选 {{ selectedKeys.length }} 个 key</span>
        <el-switch v-model="backfillDryRun" />
        <span class="hint">{{ backfillDryRun ? '仅预演，不写库' : '真实写入' }}</span>
        <el-button type="primary" :disabled="!selectedKeys.length || scanUnsupported" :loading="backfilling" @click="handleBackfill">
          补登记
        </el-button>
      </div>

      <el-table v-if="backfillResult" :data="backfillResult.list" border size="small" max-height="240" class="result-table">
        <el-table-column prop="key" label="key" min-width="200" show-overflow-tooltip />
        <el-table-column label="结果" width="80" align="center">
          <template #default="{ row }">
            <el-tag :type="row.skipped ? 'info' : row.ok ? 'success' : 'danger'" size="small">
              {{ row.skipped ? '跳过' : row.ok ? '成功' : '失败' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="reason" label="原因" min-width="140" show-overflow-tooltip />
        <el-table-column label="场景" width="110" align="center">
          <template #default="{ row }">{{ row.scene ? sceneLabel(row.scene) : '-' }}</template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-card shadow="never" class="panel">
      <template #header>
        <div class="panel-header">
          <span>封面引用回填</span>
          <span class="hint">为存量文章补齐缺失的封面引用（已绑定幂等跳过）；未登记/外链封面只报告不处理</span>
        </div>
      </template>

      <div class="toolbar">
        <el-switch v-model="coverDryRun" />
        <span class="hint">{{ coverDryRun ? '仅预演，不写库' : '真实回填引用' }}</span>
        <el-button type="primary" :loading="coverBackfilling" @click="handleCoverBackfill">回填封面引用</el-button>
      </div>

      <el-alert v-if="coverResult" type="info" :closable="false" show-icon class="summary"
                :title="`${coverResult.dryRun ? '预演' : '已执行'}：扫描 ${coverResult.scanned} 篇，新绑定 ${coverResult.bound}，已存在 ${coverResult.alreadyBound}，未登记 ${coverResult.unresolved}`" />

      <el-table v-if="coverResult" :data="coverResult.list" border size="small" max-height="300"
                empty-text="没有带封面的文章">
        <el-table-column prop="articleId" label="文章ID" width="90" align="center" />
        <el-table-column prop="cover" label="封面" min-width="240" show-overflow-tooltip />
        <el-table-column label="文件ID" width="90" align="center">
          <template #default="{ row }">{{ row.fileId ?? '-' }}</template>
        </el-table-column>
        <el-table-column label="动作" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="coverActionTag(row.action)" size="small">{{ coverBackfillActionLabel(row.action) }}</el-tag>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-card shadow="never" class="panel">
      <template #header>
        <div class="panel-header">
          <span>未引用清单</span>
          <span class="hint">仅统计 ref_count=0 且创建超过 N 天的文件，批量操作默认仅预演</span>
        </div>
      </template>

      <div class="toolbar">
        <el-input v-model="unrefQuery.keyword" placeholder="按文件名搜索" clearable class="prefix"
                  @keyup.enter="searchUnreferenced" />
        <el-select v-model="unrefQuery.scene" placeholder="业务场景" clearable class="scene" @change="searchUnreferenced">
          <el-option v-for="item in FILE_SCENES" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
        <span class="hint">创建超过</span>
        <el-input-number v-model="unrefQuery.days" :min="0" :max="365" />
        <span class="hint">天</span>
        <el-button type="primary" :loading="loadingUnref" @click="searchUnreferenced">查询</el-button>
      </div>

      <el-table v-loading="loadingUnref" :data="unreferenced" border size="small" max-height="360"
                empty-text="没有符合条件的未引用文件" @selection-change="onUnrefSelect">
        <el-table-column type="selection" width="46" />
        <el-table-column prop="id" label="ID" width="80" align="center" />
        <el-table-column prop="originalName" label="名称" min-width="180" show-overflow-tooltip />
        <el-table-column label="场景" width="110" align="center">
          <template #default="{ row }">{{ sceneLabel(row.scene) }}</template>
        </el-table-column>
        <el-table-column label="大小" width="100" align="center">
          <template #default="{ row }">{{ formatBytes(row.fileSize) }}</template>
        </el-table-column>
        <el-table-column label="引用数" width="80" align="center">
          <template #default="{ row }">{{ row.refCount ?? 0 }}</template>
        </el-table-column>
        <el-table-column label="创建时间" width="170" align="center">
          <template #default="{ row }">{{ formatTime(row.createTime) }}</template>
        </el-table-column>
      </el-table>

      <div class="pagination">
        <el-pagination background layout="total, prev, pager, next" :total="unrefTotal"
                       v-model:current-page="unrefQuery.current" :page-size="unrefQuery.size"
                       @current-change="loadUnreferenced" />
      </div>

      <div class="actions danger-zone">
        <span class="hint">已选 {{ selectedIds.length }} 个文件</span>
        <el-switch v-model="batchDryRun" />
        <span class="hint">{{ batchDryRun ? '仅预演，不改数据' : '真实执行' }}</span>
        <el-switch v-model="batchForce" />
        <span class="hint">{{ batchForce ? '永久删除' : '移入回收站' }}</span>
        <el-button type="danger" :disabled="!selectedIds.length" :loading="batching" @click="handleBatch">
          批量清理
        </el-button>
      </div>

      <el-alert v-if="batchResult" type="warning" :closable="false" show-icon class="summary"
                :title="`${batchResult.dryRun ? '预演' : '已执行'}：共 ${batchResult.total} 条，处理 ${batchResult.deleted} 条，跳过 ${batchResult.skipped} 条`" />

      <el-table v-if="batchResult" :data="batchResult.list" border size="small" max-height="240" class="result-table">
        <el-table-column prop="id" label="ID" width="80" align="center" />
        <el-table-column label="结果" width="90" align="center">
          <template #default="{ row }">
            <el-tag :type="row.skipped ? 'info' : 'success'" size="small">
              {{ row.skipped ? '跳过' : row.action || 'ok' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="reason" label="原因" min-width="180" show-overflow-tooltip />
      </el-table>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Tools } from '@element-plus/icons-vue';
import FilePageHeader from './components/FilePageHeader.vue';
import { fileApi } from '@/api/index';
import { FILE_SCENES } from '@/api/types';
import type {
  FileBatchResult,
  FileCoverBackfillResult,
  FileItem,
  FileOrphanBackfillResult,
  FileOrphanScanResult
} from '@/api/types';
import { formatBytes, formatTime, sceneLabel, coverBackfillActionLabel } from '@/utils/file/fileFormat';

const router = useRouter();

const scanning = ref(false);
const backfilling = ref(false);
const loadingUnref = ref(false);
const batching = ref(false);

const scanQuery = reactive({ prefix: '', limit: 1000 });
const scanResult = ref<FileOrphanScanResult | null>(null);
/** 后端明确降级（cfbed/本地无对象列表接口）时禁用扫描/补登记 */
const scanUnsupported = computed(() => scanResult.value?.supported === false);
const selectedKeys = ref<string[]>([]);
const backfillDryRun = ref(true);
const backfillResult = ref<FileOrphanBackfillResult | null>(null);

const unrefQuery = reactive({ current: 1, size: 10, keyword: '', scene: '', days: 7 });
const unreferenced = ref<FileItem[]>([]);
const unrefTotal = ref(0);
const selectedIds = ref<string[]>([]);
const batchDryRun = ref(true);
const batchForce = ref(false);
const batchResult = ref<FileBatchResult | null>(null);

const coverBackfilling = ref(false);
const coverDryRun = ref(true);
const coverResult = ref<FileCoverBackfillResult | null>(null);

/** 回填动作标签色：新绑定绿、待绑定黄、未登记灰、已存在蓝 */
const coverActionTag = (action: string): 'success' | 'warning' | 'info' | 'primary' =>
  action === 'bound' ? 'success' : action === 'would-bind' ? 'warning' : action === 'unresolved' ? 'info' : 'primary';

/** 七牛 putTime 以 100ns 为单位，本地存储可能为空 */
const formatPutTime = (value?: string): string =>
  value ? new Date(Number(String(value).slice(0, -4))).toLocaleString() : '-';

const handleScan = async (): Promise<void> => {
  scanning.value = true;
  try {
    scanResult.value = await fileApi.scanFileOrphans({ ...scanQuery, dryRun: true });
    backfillResult.value = null;
    selectedKeys.value = [];
    if (scanResult.value.supported === false) {
      ElMessage.warning(scanResult.value.unsupportedReason || '当前存储不支持孤儿扫描');
    } else if (!scanResult.value.list?.length) {
      ElMessage.info('该前缀下没有可扫描对象');
    }
  } catch {
    // 拦截器统一提示
  } finally {
    scanning.value = false;
  }
};

const onOrphanSelect = (rows: Array<{ key: string }>): void => {
  selectedKeys.value = rows.map(row => row.key);
};

const handleBackfill = async (): Promise<void> => {
  if (backfillDryRun.value) {
    backfilling.value = true;
    try {
      backfillResult.value = await fileApi.backfillFileOrphans({ keys: selectedKeys.value, dryRun: true });
      ElMessage.info('预演完成，未写入数据');
    } catch {
      // 拦截器统一提示
    } finally {
      backfilling.value = false;
    }
    return;
  }
  try {
    await ElMessageBox.confirm(`将 ${selectedKeys.value.length} 个对象登记为 system 资源，是否继续？`, '补登记', {
      confirmButtonText: '写入', cancelButtonText: '取消', type: 'warning'
    });
  } catch {
    return;
  }
  backfilling.value = true;
  try {
    backfillResult.value = await fileApi.backfillFileOrphans({ keys: selectedKeys.value, dryRun: false });
    ElMessage.success('补登记完成');
  } catch {
    // 拦截器统一提示
  } finally {
    backfilling.value = false;
  }
};

const loadUnreferenced = async (): Promise<void> => {
  loadingUnref.value = true;
  try {
    const page = await fileApi.listUnreferencedFiles({ ...unrefQuery });
    unreferenced.value = page.list ?? [];
    unrefTotal.value = page.total ?? 0;
  } catch {
    // 拦截器统一提示
  } finally {
    loadingUnref.value = false;
  }
};

const searchUnreferenced = (): void => {
  unrefQuery.current = 1;
  loadUnreferenced();
};

const onUnrefSelect = (rows: FileItem[]): void => {
  selectedIds.value = rows.map(row => row.id);
};

const handleBatch = async (): Promise<void> => {
  try {
    await ElMessageBox.confirm(
      `将对 ${selectedIds.value.length} 个文件执行${batchForce.value ? '永久删除' : '移入回收站'}${batchDryRun.value ? '（仅预演）' : ''}，是否继续？`,
      '批量清理',
      { confirmButtonText: '执行', cancelButtonText: '取消', type: batchForce.value ? 'error' : 'warning' }
    );
  } catch {
    return;
  }
  batching.value = true;
  try {
    batchResult.value = await fileApi.batchFiles({
      ids: selectedIds.value,
      dryRun: batchDryRun.value,
      force: batchForce.value
    });
    ElMessage.success(batchDryRun.value ? '预演完成，未改动数据' : '批量清理完成');
    if (!batchDryRun.value) await loadUnreferenced();
  } catch {
    // 拦截器统一提示
  } finally {
    batching.value = false;
  }
};

const handleCoverBackfill = async (): Promise<void> => {
  if (!coverDryRun.value) {
    try {
      await ElMessageBox.confirm('将为存量文章补齐缺失的封面引用（已绑定的幂等跳过），是否继续？', '封面引用回填', {
        confirmButtonText: '回填', cancelButtonText: '取消', type: 'warning'
      });
    } catch {
      return;
    }
  }
  coverBackfilling.value = true;
  try {
    coverResult.value = await fileApi.backfillArticleCovers({ dryRun: coverDryRun.value });
    ElMessage.success(coverDryRun.value ? '预演完成，未写入数据' : '封面引用回填完成');
    // 真实回填会改变 ref_count，未引用清单需同步刷新
    if (!coverDryRun.value) await loadUnreferenced();
  } catch {
    // 拦截器统一提示
  } finally {
    coverBackfilling.value = false;
  }
};

onMounted(loadUnreferenced);
</script>

<style scoped>
.page-container { display: flex; flex-direction: column; gap: 16px; }
.panel { border: 1px solid #e2e8f0; border-radius: 10px; }
.panel-header { display: flex; align-items: baseline; gap: 10px; font-weight: 600; color: #1a1d2e; flex-wrap: wrap; }
.toolbar { display: flex; align-items: center; gap: 10px; margin-bottom: 12px; flex-wrap: wrap; }
.prefix { width: 300px; }
.scene { width: 150px; }
.hint { font-size: 12px; color: #94a3b8; }
.summary { margin-bottom: 12px; }
.actions { display: flex; align-items: center; gap: 14px; margin-top: 12px; flex-wrap: wrap; }
.danger-zone { padding-top: 12px; border-top: 1px dashed #e2e8f0; }
.result-table { margin-top: 12px; }
.pagination { margin-top: 12px; text-align: right; }
</style>
