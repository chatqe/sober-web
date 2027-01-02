<template>
  <div class="page-container">
    <ProTable
      :loading="loading"
      v-model:page="pagination.current"
      :page-size="pagination.size"
      :total="pagination.total"
      @page-change="handlePageChange"
    >
      <template #header>
        <div class="section-header">
          <el-icon size="16"><Grid /></el-icon>
          <span>资源聚合</span>
        </div>
      </template>
      <template #toolbar>
        <el-select clearable v-model="pagination.resourceType" placeholder="资源路径类型" class="filter-select">
          <el-option v-for="(item, i) in resourceTypes" :key="i" :label="item.label" :value="item.value" />
        </el-select>
        <el-select clearable v-model="pagination.status" placeholder="状态" class="filter-select">
          <el-option key="1" label="启用" :value="true"></el-option>
          <el-option key="2" label="禁用" :value="false"></el-option>
        </el-select>
        <el-button type="primary" @click="search">搜索</el-button>
      </template>
      <template #actions>
        <el-button type="primary" plain @click="openCreate">新增资源路径</el-button>
      </template>
      <ContentState v-if="loadFailed" retry text="资源列表加载失败" @retry="getResourcePaths" />
      <el-table v-else :data="resourcePaths" border class="table" stripe header-cell-class-name="table-header">
        <el-table-column prop="id" label="ID" width="80" align="center" />
        <el-table-column prop="title" label="标题" align="left" min-width="140" show-overflow-tooltip />
        <el-table-column prop="classify" label="分类" align="center" width="100" />
        <el-table-column prop="introduction" label="简介" align="left" min-width="180" show-overflow-tooltip />
        <el-table-column label="封面" align="center" width="70">
          <template #default="scope">
            <TableThumb class="table-td-thumb" :src="scope.row.cover" />
          </template>
        </el-table-column>
        <el-table-column prop="url" label="链接" align="left" min-width="180" show-overflow-tooltip />
        <el-table-column label="资源类型" align="center" width="100">
          <template #default="{ row }">{{ resourceTypes.find(item => item.value === row.type)?.label || row.type }}</template>
        </el-table-column>
        <el-table-column label="状态" align="center" width="104">
          <template #default="scope">
            <el-tag :type="!scope.row.status ? 'danger' : 'success'" disable-transitions size="small">
              {{ !scope.row.status ? '禁用' : '启用' }}
            </el-tag>
            <el-switch @change="changeStatus(scope.row)" v-model="scope.row.status" :disabled="updating.has(scope.row.id)" size="small" />
          </template>
        </el-table-column>
        <el-table-column prop="remark" label="备注" align="left" width="160" show-overflow-tooltip />
        <el-table-column label="创建时间" align="center" width="170">
          <template #default="{ row }">{{ formatDateTime(row.createTime) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="100" align="center" fixed="right">
          <template #default="scope">
            <TableActions :items="[
              { action: 'edit', onClick: () => handleEdit(scope.row) },
              { action: 'delete', onClick: () => handleDelete(scope.row) },
            ]" />
          </template>
        </el-table-column>
      </el-table>
    </ProTable>

    <el-dialog :title="isSponsor ? '上传赞赏码' : '上传封面'"
               v-model="coverDialog"
               width="420px"
               :append-to-body="true"
               :close-on-click-modal="false"
               destroy-on-close
               class="pro-dialog">
      <uploadPicture scope="admin" class="form-uploader" :prefix="'resource-cover'" @addPicture="addPicture" :maxSize="2"
                     :maxNumber="1" />
    </el-dialog>

    <el-dialog title="上传文件"
               v-model="uploadDialog"
               width="420px"
               :append-to-body="true"
               :close-on-click-modal="false"
               destroy-on-close
               class="pro-dialog">
      <uploadPicture scope="admin" class="form-uploader" prefix="media-audio" @addPicture="addFile" :maxSize="10"
                     :maxNumber="1" :listType="'text'" accept="audio/*" />
    </el-dialog>

    <el-dialog title="资源路径"
               v-model="addResourcePathDialog"
               width="min(560px, 94vw)"
               :before-close="clearDialog"
               :append-to-body="true"
               :close-on-click-modal="false"
               class="pro-dialog">
      <el-form :model="resourcePath" :disabled="saving" label-width="72px" class="pro-form">
        <el-form-item label="类型">
          <el-select v-model="resourcePath.type" @change="changeType" placeholder="资源路径类型">
            <el-option v-for="(item, i) in resourceTypes" :key="i" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item v-if="isMusic" label="来源">
          <el-select v-model="platform" @change="musicInput = ''">
            <el-option v-for="(label, key) in musicPlatforms" :key="key" :label="label" :value="key" />
          </el-select>
        </el-form-item>
        <el-form-item v-if="isAbout" label="分区">
          <el-select v-model="resourcePath.classify" placeholder="选择关于页分区">
            <el-option v-for="(label, key) in aboutSections" :key="key" :label="label" :value="key" />
          </el-select>
        </el-form-item>
        <el-form-item label="标题">
          <el-input maxlength="60" v-model="resourcePath.title" />
        </el-form-item>
        <el-form-item v-if="!isAbout" label="分类">
          <el-input :disabled="!['friendUrl', 'lovePhoto', 'funny', 'favorites'].includes(resourcePath.type)"
                    maxlength="30" v-model="resourcePath.classify" />
        </el-form-item>
        <el-form-item v-if="!isSponsor" label="简介">
          <el-input :disabled="!['friendUrl', 'favorites', 'funny', 'about'].includes(resourcePath.type)"
                    class="pro-field--full" :maxlength="isAbout ? 255 : 1000" v-model="resourcePath.introduction" />
        </el-form-item>
        <el-form-item v-if="!isAbout" label="封面">
          <div class="field-inline">
            <el-input v-model="resourcePath.cover" />
            <el-button type="primary" @click="addResourcePathCover">上传</el-button>
          </div>
        </el-form-item>
        <el-form-item v-if="isMusic" :label="platform === 'audio' ? '音频地址' : '歌单 ID'"
                      :error="musicInput && !musicSource ? musicError : ''">
          <div class="field-inline">
            <el-input v-model="musicInput" clearable
                      :placeholder="platform === 'audio' ? '自管音频网址或站内路径' : '粘贴歌单 ID 或完整歌单链接'" />
            <el-button v-if="platform === 'audio'" type="primary" @click="addResourcePathUrl">上传</el-button>
          </div>
          <div v-if="platform !== 'audio' && (!musicInput || musicSource)" class="music-hint">
            {{ platform === 'qq' ? '访客将在 QQ 音乐打开歌单' : '支持加载歌单播放器，也可跳转到原平台' }}
          </div>
        </el-form-item>
        <el-form-item v-else-if="isSponsor" label="赞赏码">
          <div class="field-inline sponsor-field">
            <el-input v-model="sponsorUrl" maxlength="255" placeholder="填写图片地址或上传赞赏码" />
            <el-button :aria-expanded="previewOpen" @click="togglePreview">
              {{ previewState === 'loading' ? '取消预览' : previewOpen ? '收起预览' : '预览' }}
            </el-button>
            <el-button type="primary" @click="addResourcePathCover">上传</el-button>
          </div>
          <span v-if="previewState === 'failed'" class="preview-error" role="status">图片加载失败，请核对地址或重新上传。</span>
          <img v-if="previewOpen" v-show="previewState === 'ready'" ref="previewImage" class="sponsor-preview"
               :src="aboutLink(sponsorUrl)" alt="赞赏码预览" @load="finishPreview" @error="finishPreview" />
          <div class="music-hint">请核对收款码。关于页优先使用最新创建的公开地址，图片不可用时隐藏入口。</div>
        </el-form-item>
        <el-form-item v-else-if="isAbout" label="链接">
          <el-input v-model="resourcePath.url" maxlength="255" placeholder="站内路径 /… 或 https://…" />
        </el-form-item>
        <el-form-item v-else label="链接">
          <el-input :disabled="!['friendUrl', 'favorites'].includes(resourcePath.type)" v-model="resourcePath.url" />
        </el-form-item>
        <el-form-item v-if="isMusic || isAbout" label="公开">
          <el-switch v-model="resourcePath.status" :active-text="isAbout ? '在关于页显示' : '在音乐页显示'" />
        </el-form-item>
        <el-form-item v-if="!isMusic && !isAbout" label="备注">
          <el-input disabled
                    maxlength="1000" v-model="resourcePath.remark" type="textarea" :rows="3" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button :disabled="saving" @click="clearDialog">取消</el-button>
        <el-button type="primary" :loading="saving" @click="addResourcePath">提交</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed, watch } from 'vue';
import { musicPlatforms, parseMusicSource } from '@/utils/musicSource';
import { aboutSections, aboutLink } from '@/utils/aboutResources';
import ContentState from '@/components/base/ContentState.vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Grid } from '@element-plus/icons-vue';
import * as resourceApi from '@/api/modules/resource';
import { formatDateTime } from '@/utils/time/timeFormat';

// 响应式数据
const resourceTypes = ref([
  {label: "友链", value: "friendUrl"},
  {label: "恋爱图片", value: "lovePhoto"},
  {label: "音乐", value: "funny"},
  {label: "关于页", value: "about"},
  {label: "收藏夹", value: "favorites"}
]);

const pagination = reactive({
  current: 1,
  size: 10,
  total: 0,
  resourceType: "",
  status: null
});

const resourcePaths = ref([]);
const loading = ref(false);
const loadFailed = ref(false);
let requestId = 0;
const saving = ref(false);
const updating = reactive(new Set());
const platform = ref('netease');
const musicInput = ref('');
const isMusic = computed(() => resourcePath.type === 'funny');
const isAbout = computed(() => resourcePath.type === 'about');
const isSponsor = computed(() => isAbout.value && resourcePath.classify === 'sponsorship');
const musicSource = computed(() => parseMusicSource(musicInput.value, platform.value));
const musicError = computed(() => platform.value === 'audio'
  ? '请填写有效的自管音频地址'
  : `请填写${musicPlatforms[platform.value]}的歌单 ID 或完整链接`);
const coverDialog = ref(false);
const uploadDialog = ref(false);
const addResourcePathDialog = ref(false);
const isUpdate = ref(false);
const resourcePath = reactive({
  title: "",
  classify: "",
  introduction: "",
  cover: "",
  url: "",
  type: "",
  remark: ""
});

// 单独保存收款码草稿，避免切换分区时把项目链接当作图片，或把收款码当作项目。
const sponsorUrl = ref('');
const previewState = ref('idle');
const previewImage = ref(null);
const previewOpen = computed(() => previewState.value === 'loading' || previewState.value === 'ready');
watch([isSponsor, sponsorUrl], () => { previewState.value = 'idle'; });

const validatedAboutLink = (raw) => {
  const url = aboutLink(raw);
  if (url && url.length <= 255) return url;
  ElMessage.warning('请填写有效的站内路径或 HTTP(S) 地址，最长 255 个字符');
  return '';
};

const togglePreview = () => {
  if (previewOpen.value) previewState.value = 'idle';
  else if (validatedAboutLink(sponsorUrl.value)) previewState.value = 'loading';
};

const finishPreview = (event) => {
  // 换地址、收起或关闭弹窗后，忽略已移除图片的迟到事件。
  if (event.currentTarget !== previewImage.value) return;
  previewState.value = event.type === 'load' ? 'ready' : 'failed';
};

const addPicture = (res) => {
  if (isSponsor.value) sponsorUrl.value = res;
  else resourcePath.cover = res;
  coverDialog.value = false;
};

const addFile = (res) => {
  musicInput.value = res;
  uploadDialog.value = false;
};

const addResourcePathUrl = () => {
  if (addResourcePathDialog.value === false) {
    return;
  }
  if (!['funny'].includes(resourcePath.type)) {
    ElMessage({
      message: "请选择有效资源类型！",
      type: "error"
    });
    return;
  }
  uploadDialog.value = true;
};

const addResourcePathCover = () => {
  if (addResourcePathDialog.value === false) {
    return;
  }
  if (!resourcePath.type) {
    ElMessage({
      message: "请选择资源类型！",
      type: "error"
    });
    return;
  }
  coverDialog.value = true;
};

const changeType = () => {
  if (isAbout.value) resourcePath.classify = 'Programs';
  else if (Object.hasOwn(aboutSections, resourcePath.classify)) resourcePath.classify = '';
  if (!isUpdate.value) resourcePath.status = isMusic.value || isAbout.value ? false : undefined;
};

const openCreate = () => {
  clearDialog();
  resourcePath.type = pagination.resourceType || '';
  changeType();
  addResourcePathDialog.value = true;
};

const addResourcePath = async () => {
  if (saving.value) return;
  if (!resourcePath.title?.trim() || !resourcePath.type) {
    ElMessage.warning('标题和资源类型不能为空！');
    return;
  }
  if (isMusic.value && !musicSource.value) {
    ElMessage.warning(musicError.value);
    return;
  }
  const payload = { ...resourcePath, title: resourcePath.title.trim() };
  if (isMusic.value) payload.url = musicSource.value.url;
  if (isAbout.value) {
    if (!Object.hasOwn(aboutSections, payload.classify)) {
      ElMessage.warning('请选择关于页分区');
      return;
    }
    payload.url = validatedAboutLink(isSponsor.value ? sponsorUrl.value : payload.url);
    if (!payload.url) return;
    if (isSponsor.value) payload.introduction = '';
  }
  saving.value = true;
  try {
    if (isUpdate.value) {
      await resourceApi.updateResourcePath(payload);
    } else {
      await resourceApi.saveResourcePath(payload);
    }
    ElMessage.success('保存成功！');
  } catch {
    // 保留表单，出错提示由请求拦截器统一处理。
    return;
  } finally {
    saving.value = false;
  }
  const wasUpdate = isUpdate.value;
  clearDialog();
  if (!wasUpdate) pagination.current = 1;
  await getResourcePaths();
};

const search = () => {
  pagination.total = 0;
  pagination.current = 1;
  getResourcePaths();
};

const getResourcePaths = async () => {
  const version = ++requestId;
  loading.value = true;
  loadFailed.value = false;
  try {
    const res = await resourceApi.listResourcePath(pagination);
    if (version !== requestId) return;
    resourcePaths.value = res?.list ?? [];
    pagination.total = res?.total ?? 0;
    if (pagination.current > 1 && (pagination.current - 1) * pagination.size >= pagination.total) {
      pagination.current = Math.max(1, Math.ceil(pagination.total / pagination.size));
      return getResourcePaths();
    }
  } catch {
    if (version === requestId) loadFailed.value = true;
  } finally {
    if (version === requestId) loading.value = false;
  }
};

const changeStatus = async (item) => {
  if (updating.has(item.id)) return;
  updating.add(item.id);
  try {
    await resourceApi.updateResourcePath(item);
    ElMessage.success('修改成功！');
    if (typeof pagination.status === 'boolean') {
      if (resourcePaths.value.length === 1 && pagination.current > 1) pagination.current--;
      await getResourcePaths();
    }
  } catch {
    item.status = !item.status;
  } finally {
    updating.delete(item.id);
  }
};

const handlePageChange = (val) => {
  pagination.current = val;
  getResourcePaths();
};

const handleDelete = async (item) => {
  try {
    await ElMessageBox.confirm('确认删除？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'success',
      center: true
    });

    await resourceApi.deleteResourcePath(item.id);
    ElMessage.success('删除成功！');
    await getResourcePaths();
  } catch {
    // 取消删除不提示，请求异常统一处理。
  }
};

const handleEdit = (item) => {
  clearDialog();
  Object.assign(resourcePath, item);
  if (isSponsor.value) {
    sponsorUrl.value = item.url || '';
    resourcePath.url = '';
  }
  if (isMusic.value) {
    const source = parseMusicSource(item.url);
    platform.value = source?.platform ?? 'audio';
    musicInput.value = source?.playlistId ?? item.url ?? '';
  }
  addResourcePathDialog.value = true;
  isUpdate.value = true;
};

const clearDialog = () => {
  if (saving.value) return;
  platform.value = 'netease';
  musicInput.value = '';
  sponsorUrl.value = '';
  isUpdate.value = false;
  addResourcePathDialog.value = false;
  Object.assign(resourcePath, {
    id: undefined,
    status: undefined,
    createTime: undefined,
    title: "",
    classify: "",
    introduction: "",
    cover: "",
    url: "",
    type: "",
    remark: ""
  });
};

// 组件挂载时获取数据
onMounted(() => {
  getResourcePaths();
});
</script>

<style scoped>
.page-container { display: flex; flex-direction: column; gap: 16px; }
.section-header {
  display: flex; align-items: center; gap: 8px;
  font-size: 15px; font-weight: 600; color: #1a1d2e;
  margin-bottom: 16px; padding-bottom: 12px;
  border-bottom: 1px solid #f0f0f0;
}
.music-hint { color: var(--el-text-color-secondary); line-height: 1.5; margin-top: 5px; font-size: 12px; }
.sponsor-field .el-button + .el-button { margin-left: 0; }
@media (max-width: 540px) {
  .sponsor-field { flex-wrap: wrap; }
  .sponsor-field .el-input { flex-basis: 100%; }
}
.preview-error { color: var(--el-color-danger); font-size: 12px; }
.sponsor-preview {
  display: block;
  box-sizing: border-box;
  width: min(216px, 100%);
  max-height: min(260px, 35vh);
  margin-top: 8px;
  object-fit: contain;
  background: #fff;
  padding: 8px;
  border: 1px solid var(--el-border-color);
  border-radius: 8px;
}
.filter-select { width: 160px; }
.table-td-thumb {
  display: block; margin: auto;
  width: 36px; height: 36px;
  border-radius: 6px;
}
.el-switch { margin: 5px; }
</style>
