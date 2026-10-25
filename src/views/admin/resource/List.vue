<template>
  <div class="page-container">
    <div class="page-card">
      <div class="section-header">
        <el-icon size="16"><Paperclip /></el-icon>
        <span>资源管理</span>
      </div>
      <div class="toolbar">
        <el-select clearable v-model="pagination.scene" placeholder="业务场景" class="filter-select">
          <el-option v-for="item in sceneOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
        <el-button type="primary" @click="search()">搜索</el-button>
        <el-button type="primary" @click="addResources()">新增资源</el-button>
      </div>
      <el-table :data="resources" border class="table" stripe header-cell-class-name="table-header">
        <el-table-column prop="id" label="ID" width="55" align="center" />
        <el-table-column prop="originalName" label="名称" align="center" />
        <el-table-column prop="ownerId" label="拥有者ID" align="center" width="90" />
        <el-table-column prop="scene" label="场景" align="center" width="130" />
        <el-table-column label="状态" align="center" width="90">
          <template #default="scope">
            <el-tag :type="scope.row.status === 0 ? 'danger' : 'success'" disable-transitions size="small">
              {{scope.row.status === 0 ? '禁用' : '启用'}}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="路径" align="center">
          <template #default="scope">
            <el-image v-if="canPreview(scope.row)" lazy :preview-src-list="[mediaUrl(scope.row)]" class="table-td-thumb" :src="mediaUrl(scope.row)" fit="cover" />
            <span v-else class="path-text">{{scope.row.storagePath}}</span>
          </template>
        </el-table-column>
        <el-table-column label="大小(KB)" align="center" width="90">
          <template #default="scope">
            {{Math.round((scope.row.fileSize || 0) / 1024)}}
          </template>
        </el-table-column>
        <el-table-column prop="mimeType" label="MIME类型" align="center" width="140" />
        <el-table-column label="存储平台" align="center" width="100">
          <template #default="scope">{{storageLabel(scope.row)}}</template>
        </el-table-column>
        <el-table-column label="创建时间" align="center" width="155">
          <template #default="scope">{{formatTime(scope.row.createTime)}}</template>
        </el-table-column>
        <el-table-column label="操作" width="80" align="center" fixed="right">
          <template #default="scope">
            <el-button type="danger" link size="small" @click="handleDelete(scope.row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
      <div class="pagination">
        <el-pagination background layout="total, prev, pager, next"
                       v-model:current-page="pagination.current"
                       :page-size="pagination.size"
                       :total="pagination.total"
                       @current-change="handlePageChange">
        </el-pagination>
      </div>
    </div>

    <el-dialog title="上传资源"
               v-model="resourceDialog"
               width="480px"
               :append-to-body="true"
               :close-on-click-modal="false"
               destroy-on-close
               center>
      <div class="dialog-section">
        <div class="form-row">
          <span class="form-label">存储平台：</span>
          <el-select v-model="storeType" placeholder="存储平台" style="width: 140px">
            <el-option v-for="(item, i) in storeTypes" :key="i" :label="item.label" :value="item.value" />
          </el-select>
        </div>
        <uploadPicture scope="admin" :prefix="pagination.scene" @addPicture="addFile"
                       :storeType="storeType"
                       :listType="'text'" :accept="'image/*, video/*, audio/*'"
                       :maxSize="100" :maxNumber="10"></uploadPicture>
      </div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, inject } from 'vue';
import type { Ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Paperclip } from '@element-plus/icons-vue'
import uploadPicture from '../../../components/media/UploadPicture.vue';
import { resourceApi } from '@/api/index.js';
import type { CommonUtils } from '@/types'
import type { _DeleteParams } from '@/types/modules/_deleteParams'

// 定义接口（对齐 file_info 字段）
interface Resource {
  id: number;
  originalName: string;
  ownerId: number | null;
  scene: string;
  status: number;
  storagePath: string;
  cdnDomain?: string;
  mimeType: string;
  fileSize: number;
  thirdPartyName: number;
  createTime: string;
  [key: string]: any;
}

interface Pagination {
  current: number;
  size: number;
  total: number;
  scene: string;
}

interface StoreType {
  label: string;
  value: string;
}

const $common = inject<CommonUtils>('$common')!

// 响应式数据
const resources: Ref<Resource[]> = ref([]);
const resourceDialog: Ref<boolean> = ref(false);
const storeType: Ref<string | null> = ref(localStorage.getItem("defaultStoreType"));
const pagination: Pagination = reactive({
  current: 1,
  size: 10,
  total: 0,
  scene: ""
});

const sceneOptions: StoreType[] = [
  {label: "用户头像", value: "avatar"},
  {label: "动态图片", value: "moment"},
  {label: "评论图片", value: "comment"},
  {label: "文章封面", value: "article-cover"},
  {label: "文章正文", value: "article-content"},
  {label: "站点素材", value: "system"},
  {label: "未知场景", value: "unknown"}
];

const storeTypes: StoreType[] = [
  {label: "服务器", value: "local"},
  {label: "七牛云", value: "qiniu"}
];

const isImage = (row: Resource): boolean => !!row.mimeType && row.mimeType.includes('image');

// cdnDomain 为空时退回存储相对路径，避免拼出双斜杠
const mediaUrl = (row: Resource): string => {
  const path = (row.storagePath || '').replace(/^\/+/, '');
  const base = (row.cdnDomain || '').replace(/\/+$/, '');
  return base ? `${base}/${path}` : path;
};

// 无 CDN 前缀时相对路径浏览器无法直接访问，不渲染缩略图以免出现破图
const canPreview = (row: Resource): boolean => isImage(row) && !!row.cdnDomain;

const formatTime = (value: string): string => (value || '').replace('T', ' ').slice(0, 19);

const storageLabel = (row: Resource): string =>
  row.thirdPartyName === 3 ? '七牛云' : row.thirdPartyName === 1 ? '服务器' : '-';

// 获取资源列表
const getResources = async (): Promise<void> => {
  try {
    const res = await resourceApi.listResource(pagination);
    if ($common.isEmpty(res)) {
      ElMessage({
        message: '获取数据失败',
        type: "error"
      });
      return;
    }
    resources.value = res.list ?? [];
    pagination.total = res.total ?? 0;
  } catch (error: any) {
    ElMessage({
      message: error.message || '请求失败',
      type: "error"
    });
  }
};

// 删除资源
const handleDelete = async (item: Resource): Promise<void> => {
  try {
    await ElMessageBox.confirm('确认删除资源？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'success',
      center: true
    });
    
    const deleteRequest: _DeleteParams = {id: item.id};
    await resourceApi.deleteResource(deleteRequest);
    pagination.current = 1;
    await getResources();
    ElMessage({
      message: "删除成功！",
      type: "success"
    });
  } catch (error: any) {
    if (error === 'cancel') {
      ElMessage({
        type: 'info',
        message: '已取消删除!'
      });
    } else {
      ElMessage({
        message: error.message || '请求失败',
        type: "error"
      });
    }
  }
};

// 上传完成后刷新列表
const addFile = (): void => {
  getResources();
};

// 新增资源
const addResources = (): void => {
  if ($common.isEmpty(pagination.scene)) {
    ElMessage({
      message: "请先选择业务场景！",
      type: "error"
    });
    return;
  }
  resourceDialog.value = true;
};

// 搜索
const search = (): void => {
  pagination.total = 0;
  pagination.current = 1;
  getResources();
};

// 分页变化
const handlePageChange = (val: number): void => {
  pagination.current = val;
  getResources();
};

// 组件挂载时获取数据
onMounted((): void => {
  getResources();
});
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
  margin-bottom: 16px; padding-bottom: 12px;
  border-bottom: 1px solid #f0f0f0;
}
.toolbar { display: flex; align-items: center; gap: 10px; margin-bottom: 16px; flex-wrap: wrap; }
.filter-select { width: 160px; }
.table { width: 100%; font-size: 13.5px; }
.pagination { margin-top: 16px; text-align: right; }
.table-td-thumb {
  display: block; margin: auto;
  width: 36px; height: 36px;
  border-radius: 6px;
}
.path-text {
  font-family: 'Courier New', monospace;
  font-size: 12px;
  color: #64748b;
  max-width: 200px;
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dialog-section { padding: 4px 0; }
.form-row {
  display: flex; align-items: center; gap: 8px;
  margin-bottom: 12px;
}
.form-label { font-size: 14px; color: #475569; white-space: nowrap; }
</style>
