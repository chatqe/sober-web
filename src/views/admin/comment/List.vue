<template>
  <div class="page-container">
    <ProTable
      :loading="loading"
      v-model:page="pagination.current"
      :page-size="pagination.size"
      :total="pagination.total"
      @page-change="handlePageChange"
    >
      <template #toolbar>
        <el-select v-if="isAdmin" v-model="pagination.commentType" placeholder="评论类型" clearable class="filter-select">
          <el-option label="文章评论" value="1" />
          <el-option label="树洞留言" value="2" />
          <el-option label="表白墙留言" value="3" />
          <el-option label="动态评论" value="4" />
        </el-select>
        <el-input v-model="pagination.bizId" placeholder="来源ID(bizId)" class="filter-input" clearable />
        <el-checkbox v-if="isAdmin" v-model="pagination.reportedOnly" @change="searchComments">只看待处理举报</el-checkbox>
        <el-button type="primary" @click="searchComments()">搜索</el-button>
        <el-button @click="clearSearch()">清除</el-button>
      </template>
      <ContentState v-if="failed" retry text="评论加载失败" @retry="getComments" />
      <el-table v-else :data="comments" border class="table" stripe header-cell-class-name="table-header">
        <el-table-column prop="id" label="ID" width="106" align="center" show-overflow-tooltip />
        <el-table-column label="评论者" width="130" align="left" show-overflow-tooltip>
          <template #default="{ row }">{{ row.authorName || row.username || '-' }}</template>
        </el-table-column>
        <el-table-column label="类型" align="center" width="100">
          <template #default="{ row }">{{ bizTypeLabel(row.bizType) }}</template>
        </el-table-column>
        <el-table-column prop="bizId" label="来源ID" align="center" width="120" show-overflow-tooltip />
        <el-table-column label="点赞" align="center" width="80">
          <template #default="{ row }">{{ row.likeCnt ?? row.likeCount ?? 0 }}</template>
        </el-table-column>
        <el-table-column v-if="isAdmin" label="待处理举报" align="center" width="108">
          <template #default="{ row }">
            <el-tag v-if="row.reportCount" type="warning">{{ row.reportCount }} 人</el-tag>
            <span v-else>—</span>
          </template>
        </el-table-column>
        <el-table-column prop="content" label="评论内容" min-width="220" align="left" show-overflow-tooltip />
        <el-table-column prop="ipLocation" label="来源地" width="110" align="center" show-overflow-tooltip />
        <el-table-column label="创建时间" align="center" width="170">
          <template #default="{ row }">{{ formatDateTime(row.createTime) }}</template>
        </el-table-column>
        <el-table-column label="操作" :width="isAdmin ? 142 : 80" align="center" fixed="right">
          <template #default="scope">
            <el-button v-if="isAdmin && scope.row.reportCount" link type="primary"
                       :disabled="pending.has(scope.row.id)" @click="moderate(scope.row, 'dismiss')">忽略举报</el-button>
            <el-button link type="danger" :disabled="pending.has(scope.row.id)" @click="moderate(scope.row, 'delete')">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </ProTable>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, reactive, computed } from 'vue'
import { useRoute } from 'vue-router'
import type { Ref } from 'vue'
import { useAuthStore } from '@/stores'
import ContentState from '@/components/base/ContentState.vue'

import { ElMessage, ElMessageBox } from "element-plus";
import { commentApi } from "@/api/index.js";
import { formatDateTime } from '@/utils/time/timeFormat'

// 评论管理数据来源为后端 Comment 实体（原始 POJO 字段：bizId/bizType/authorId/authorName/content/likeCnt/ipLocation/createTime）
// ID 全链路字符串：id/bizId/authorId 后端为 Long，全局序列化为字符串，按字符串消费
interface Comment {
  id: string;
  bizId?: string;
  bizType?: number;
  authorId?: string;
  authorName?: string;
  username?: string;
  likeCnt?: number;
  likeCount?: number;
  reportCount?: number;
  content: string;
  ipLocation?: string;
  createTime: string;
  [key: string]: any;
}

interface Pagination {
  current: number;
  size: number;
  total: number;
  bizId: string;
  commentType: string;
  reportedOnly: boolean;
}

const pending = reactive(new Set<string>())
const authStore = useAuthStore();
const route = useRoute();

// 站长与管理员都走后台全量评论接口
const isAdmin = computed(() => {
  const role = authStore.admin.session?.user.userType
  return authStore.admin.status === 'verified' && (role === 0 || role === 1)
});
const pagination: Ref<Pagination> = ref({
  current: 1,
  size: 10,
  total: 0,
  bizId: '',
  commentType: "",
  reportedOnly: isAdmin.value && route.query.reportedOnly === '1'
});
const comments: Ref<Comment[]> = ref([]);
const loading = ref(false);
const failed = ref(false);
let requestId = 0;

const bizTypeLabel = (value?: number): string => {
  if (value === 1) return '文章评论'
  if (value === 2) return '树洞留言'
  if (value === 3) return '表白墙留言'
  if (value === 4) return '动态评论'
  return value == null ? '-' : String(value)
}

// 生命周期钩子
onMounted((): void => {
  getComments();
});

// 方法
const clearSearch = (): void => {
  pagination.value = {
    current: 1,
    size: 10,
    total: 0,
    bizId: '',
    commentType: "",
    reportedOnly: false
  };
  getComments();
};

/**
 * 获取评论列表
 */
const getComments = async (): Promise<void> => {
  const version = ++requestId;
  loading.value = true;
  failed.value = false;
  try {
    const params = {
      pageNum: pagination.value.current,
      pageSize: pagination.value.size,
      current: pagination.value.current,
      size: pagination.value.size,
      bizId: pagination.value.bizId || undefined,
      commentType: pagination.value.commentType || undefined,
      reportedOnly: isAdmin.value && pagination.value.reportedOnly
    }
    let res: any = {};
    if (isAdmin.value) {
      res = await commentApi.bossCommentList(params);
    } else {
      res = await commentApi.userCommentList(params);
    }

    if (version === requestId) {
      comments.value = res.list ?? [];
      pagination.value.total = res.total ?? 0;
      pagination.value.current = res.pageNum || 1;
    }
  } catch {
    if (version === requestId) failed.value = true;
  } finally {
    if (version === requestId) loading.value = false;
  }
};

const handlePageChange = (val: number): void => {
  pagination.value.current = val;
  getComments();
};

const searchComments = (): void => {
  pagination.value.total = 0;
  pagination.value.current = 1;
  getComments();
};

async function moderate(item: Comment, action: 'dismiss' | 'delete') {
  const dismiss = action === 'dismiss'
  if (pending.has(item.id) || (dismiss && !isAdmin.value)) return
  const version = requestId
  pending.add(item.id)
  try {
    await ElMessageBox.confirm(
      dismiss ? '保留这条评论并忽略当前举报。其他用户的新举报仍会显示。' : '删除后这条评论及其所有回复将从前台隐藏。',
      dismiss ? '忽略举报' : '删除评论',
      { confirmButtonText: dismiss ? '忽略举报' : '删除', cancelButtonText: '取消', type: 'warning' },
    )
    if (version !== requestId) return
    if (dismiss) await commentApi.dismissCommentReports(item.id)
    else if (isAdmin.value) await commentApi.delAdminComment({ id: item.id })
    else await commentApi.delUserComment({ id: item.id })
    ElMessage.success(dismiss ? '已忽略举报' : '评论已删除')
    if (requestId === version && comments.value.length === 1 && (!dismiss || pagination.value.reportedOnly)) {
      pagination.value.current = Math.max(1, pagination.value.current - 1)
    }
    await getComments()
  } catch {
    // 取消时不改变列表，请求错误由拦截器提示。
  } finally {
    pending.delete(item.id)
  }
}
</script>

<style scoped>
.page-container { display: flex; flex-direction: column; gap: 16px; }
.filter-select { width: 130px; }
.filter-input { width: 160px; }
:deep(.el-input__inner)::-webkit-inner-spin-button { appearance: none; }
</style>
