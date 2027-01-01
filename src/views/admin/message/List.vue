<template>
  <div class="page-container">
    <ProTable
      :loading="loading"
      v-model:page="pagination.current"
      v-model:page-size="pagination.size"
      :page-sizes="sizeOptions"
      :total="pagination.total"
      @page-change="handlePageChange"
      @size-change="handleSizeChange"
    >
      <template #toolbar>
        <el-input v-model="pagination.keyword" placeholder="留言内容关键字" class="filter-input" clearable>
          <template #prefix><el-icon size="14"><Search /></el-icon></template>
        </el-input>
        <el-select v-model="pagination.isTop" placeholder="置顶状态" clearable class="filter-select">
          <el-option label="已置顶" :value="true" />
          <el-option label="未置顶" :value="false" />
        </el-select>
        <el-select v-model="pagination.status" placeholder="审核状态" clearable class="filter-select">
          <el-option v-for="(label, code) in statusNames" :key="code" :label="label" :value="Number(code)" />
        </el-select>
        <el-button type="primary" @click="search">搜索</el-button>
        <el-button @click="clearSearch">清除</el-button>
      </template>

      <!-- 后台留言管理对应后端 Message 实体（前台 /message 页面产生的留言） -->
      <ContentState v-if="failed" retry text="留言加载失败" @retry="getMessages" />
      <el-table v-else :data="messages" border class="table" stripe header-cell-class-name="table-header">
        <el-table-column prop="id" label="ID" width="106" align="center" show-overflow-tooltip />
        <el-table-column prop="nickname" label="留言者" width="120" align="left" show-overflow-tooltip />
        <el-table-column prop="content" label="留言内容" min-width="220" align="left" show-overflow-tooltip />
        <el-table-column label="状态" width="90" align="center">
          <template #default="scope">
            <el-tag :type="statusTag(scope.row.status).type" size="small">{{ statusTag(scope.row.status).label }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="ipLocation" label="来源地" width="100" align="center" show-overflow-tooltip />
        <el-table-column label="赞/踩/回复" width="110" align="center">
          <template #default="scope">
            {{ scope.row.likeCount ?? 0 }} / {{ scope.row.dislikeCount ?? 0 }} / {{ scope.row.replyCount ?? 0 }}
          </template>
        </el-table-column>
        <el-table-column label="创建时间" align="center" width="170">
          <template #default="{ row }">{{ formatDateTime(row.createTime) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="230" align="center" fixed="right">
          <template #default="scope">
            <div class="op-cell">
              <el-button v-if="scope.row.status !== 1" size="small" type="success" plain @click="handleAudit(scope.row, 'pass')">通过</el-button>
              <el-button v-if="scope.row.status !== 3" size="small" type="warning" plain @click="handleAudit(scope.row, 'reject')">拒绝</el-button>
              <el-button size="small" type="primary" plain @click="handleToggleTop(scope.row)">{{ scope.row.isTop ? '取消置顶' : '置顶' }}</el-button>
              <TableActions :items="[
                { action: 'view', tooltip: '回复', onClick: () => openReply(scope.row) },
                { action: 'delete', onClick: () => handleDelete(scope.row) },
              ]" />
            </div>
          </template>
        </el-table-column>
      </el-table>
    </ProTable>

    <!-- 回复管理抽屉 -->
    <el-dialog v-model="replyVisible" title="留言回复" width="min(92vw, 600px)" class="pro-dialog" destroy-on-close @close="closeReply">
      <div class="reply-current" v-if="current">
        <span class="reply-current-name">{{ current.nickname }}：</span>
        <span class="reply-current-content">{{ current.content }}</span>
      </div>
      <div class="reply-list">
        <ContentState v-if="replyLoading" loading compact text="正在加载回复…" />
        <ContentState v-else-if="replyFailed" compact retry text="回复加载失败" @retry="loadReplies" />
        <el-empty v-else-if="!replies.length" description="暂无回复" :image-size="60" />
        <div v-for="r in replies" :key="r.id" class="reply-item">
          <div class="reply-item-main">
            <span class="reply-item-name">{{ r.nickname }}</span>
            <span v-if="r.replyToName" class="reply-item-to">回复 @{{ r.replyToName }}</span>
            <span class="reply-item-content">{{ r.content }}</span>
          </div>
          <span class="reply-item-time">{{ formatDateTime(r.createTime) }}</span>
          <el-button size="small" type="danger" plain :disabled="replySubmitting" @click="handleDeleteReply(r)">删除</el-button>
        </div>
      </div>
      <div class="reply-add">
        <el-input v-model="replyContent" :disabled="replySubmitting" type="textarea" :rows="3" maxlength="2000" show-word-limit placeholder="输入回复内容" />
        <el-button type="primary" :loading="replySubmitting" @click="handleAddReply">发布回复</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, onBeforeUnmount } from 'vue'
import { useRoute } from 'vue-router'
import ContentState from '@/components/base/ContentState.vue'
import { Search } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { messageApi } from '@/api/modules'
import type { AdminMessageVO } from '@/types/modules/adminMessageVO'
import type { MessageReplyVO } from '@/types/modules/messageReplyVO'
import { formatDateTime } from '@/utils/time/timeFormat'

// 后台留言管理：数据来源为后端 Message 实体（/admin/message/*），非评论 Comment 实体
interface Pagination {
  current: number;
  size: number;
  total: number;
  keyword: string;
  isTop?: boolean;
  status?: number;
}

const messages = ref<AdminMessageVO[]>([])
const route = useRoute()
const statusNames: Record<number, string> = { 1: '正常', 2: '审核中', 3: '已拒绝', 4: '已隐藏' }
const loading = ref(false)
const failed = ref(false)
let requestId = 0
const sizeOptions = [10, 20, 50, 100]
const pagination = reactive<Pagination>({
  current: 1,
  size: 10,
  total: 0,
  keyword: '',
  isTop: undefined,
  status: route.query.status === '2' ? 2 : undefined
})


const statusTag = (value?: number) => ({
  label: statusNames[value ?? 0] || '未知',
  type: value === 2 ? 'warning' as const : value === 3 ? 'danger' as const
    : value === 1 ? 'success' as const : 'info' as const,
})

const getMessages = async (): Promise<void> => {
  const version = ++requestId
  loading.value = true
  failed.value = false
  try {
    const res = await messageApi.adminList({
      pageNum: pagination.current,
      pageSize: pagination.size,
      keyword: pagination.keyword.trim() || undefined,
      isTop: pagination.isTop,
      status: pagination.status,
    })
    if (version !== requestId) return
    if (!Array.isArray(res?.list)) throw new Error('留言响应格式不正确')
    messages.value = res.list
    pagination.total = res.total ?? 0
    pagination.current = res.pageNum || 1
  } catch {
    if (version === requestId) failed.value = true
  } finally {
    if (version === requestId) loading.value = false
  }
}

const search = (): void => {
  pagination.current = 1
  getMessages()
}

const clearSearch = (): void => {
  pagination.keyword = ''
  pagination.isTop = undefined
  pagination.status = undefined
  pagination.current = 1
  getMessages()
}

const handlePageChange = (val: number): void => {
  pagination.current = val
  getMessages()
}

const handleSizeChange = (val: number): void => {
  pagination.size = val
  pagination.current = 1
  getMessages()
}

const handleAudit = async (item: AdminMessageVO, action: 'pass' | 'reject'): Promise<void> => {
  try {
    await ElMessageBox.confirm(`确认${action === 'pass' ? '通过' : '拒绝'}该留言？`, '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
      center: true
    })
    if (action === 'pass') await messageApi.adminAuditPass(item.id!)
    else await messageApi.adminAuditReject(item.id!)
    if (pagination.status && messages.value.length === 1 && pagination.current > 1) pagination.current--
    await getMessages()
    ElMessage.success('操作成功！')
  } catch {
    // 取消确认框静默；API 错误提示由请求拦截器统一发出
  }
}

const handleToggleTop = async (item: AdminMessageVO): Promise<void> => {
  try {
    await messageApi.adminToggleTop(item.id!)
    getMessages()
    ElMessage.success(item.isTop ? '已取消置顶' : '已置顶')
  } catch {
    // 错误提示由请求拦截器统一发出
  }
}

const handleDelete = async (item: AdminMessageVO): Promise<void> => {
  try {
    await ElMessageBox.confirm('确认删除该留言？其下所有回复将不可见。', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
      center: true
    })
    await messageApi.adminDelete(item.id!)
    if (messages.value.length === 1 && pagination.current > 1) pagination.current--
    await getMessages()
    ElMessage.success('删除成功！')
  } catch {
    // 取消确认框静默；API 错误提示由请求拦截器统一发出
  }
}

// ===== 回复管理 =====
const replyVisible = ref(false)
const replySubmitting = ref(false)
const replyContent = ref('')
const current = ref<AdminMessageVO | null>(null)
const replies = ref<MessageReplyVO[]>([])

const replyLoading = ref(false)
const replyFailed = ref(false)
let dialogVersion = 0
let replyRequest = 0

async function loadReplies() {
  const id = current.value?.id
  if (!id || !replyVisible.value) return
  const version = ++replyRequest
  replyLoading.value = true
  replyFailed.value = false
  try {
    const rows = await messageApi.adminGetReplies(id)
    if (version !== replyRequest) return
    if (!Array.isArray(rows)) throw new Error('回复列表不完整')
    replies.value = rows
    const row = messages.value.find(item => item.id === id)
    if (row) row.replyCount = rows.length
  } catch {
    if (version === replyRequest) replyFailed.value = true
  } finally {
    if (version === replyRequest) replyLoading.value = false
  }
}

function closeReply() {
  dialogVersion++
  replyRequest++
  replySubmitting.value = false
  replyLoading.value = false
}

onBeforeUnmount(closeReply)

function openReply(item: AdminMessageVO) {
  if (!item.id) return
  closeReply()
  current.value = item
  replyContent.value = ''
  replies.value = []
  replyVisible.value = true
  void loadReplies()
}

async function handleAddReply() {
  const id = current.value?.id
  if (!id || replySubmitting.value) return
  const content = replyContent.value.trim()
  if (!content) {
    ElMessage.warning('请输入回复内容')
    return
  }
  const version = dialogVersion
  replySubmitting.value = true
  try {
    await messageApi.adminReply({ messageId: id, parentId: '0', content })
    if (version !== dialogVersion) return
    replyContent.value = ''
    ElMessage.success('回复成功！')
    await loadReplies()
  } catch {
    // 请求失败时保留正在编辑的回复。
  } finally {
    if (version === dialogVersion) replySubmitting.value = false
  }
}

async function handleDeleteReply(reply: MessageReplyVO) {
  if (!reply.id || replySubmitting.value) return
  const version = dialogVersion
  replySubmitting.value = true
  try {
    await ElMessageBox.confirm('确认删除该回复？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
      center: true
    })
    if (version !== dialogVersion) return
    await messageApi.adminDeleteReply(reply.id)
    if (version !== dialogVersion) return
    replies.value = replies.value.filter(item => item.id !== reply.id)
    ElMessage.success('删除成功！')
    await loadReplies()
  } catch {
    // 取消确认框静默，API 错误提示由请求拦截器统一发出。
  } finally {
    if (version === dialogVersion) replySubmitting.value = false
  }
}

onMounted((): void => {
  getMessages()
})
</script>

<style scoped>
.page-container { display: flex; flex-direction: column; gap: 16px; }
.filter-input { width: 200px; }
.filter-select { width: 130px; }
.op-cell { display: inline-flex; align-items: center; flex-wrap: wrap; justify-content: center; gap: 6px; }
.op-cell .el-button + .el-button { margin-left: 0; }
.reply-current { overflow-wrap: anywhere; padding: 10px 12px; margin-bottom: 12px; border-radius: 8px; background: var(--comment-day-bg); }
.reply-current-name { font-weight: 600; color: var(--orangeRed); }
.reply-current-content { color: var(--articleFontColor); }
.reply-list { max-height: 260px; overflow-y: auto; }
.reply-item { display: flex; align-items: center; gap: 8px; padding: 8px 0; border-bottom: 1px solid rgba(0, 0, 0, 0.06); }
.reply-item-main { flex: 1; min-width: 0; }
.reply-item-name { font-weight: 600; color: var(--orangeRed); margin-right: 6px; }
.reply-item-to { font-size: 12px; color: var(--blue); margin-right: 6px; }
.reply-item-content { white-space: pre-wrap; color: var(--articleFontColor); word-break: break-word; }
.reply-item-time { font-size: 12px; color: var(--greyFont); flex-shrink: 0; }
.reply-add { margin-top: 16px; display: flex; flex-direction: column; gap: 8px; align-items: flex-end; }
</style>
