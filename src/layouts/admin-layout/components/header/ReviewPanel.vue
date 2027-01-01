<template>
  <button type="button" class="review-trigger" title="审核待办" aria-label="审核待办"
          aria-haspopup="dialog" :aria-expanded="visible" @click="visible = true">
    <el-icon><Bell /></el-icon>
  </button>
  <el-dialog v-model="visible" title="审核待办" width="min(92vw, 400px)"
             append-to-body @open="load" @close="invalidate">
    <div class="review-list" aria-live="polite" :aria-busy="loading">
      <button type="button" @click="open('/admin/comment/list?reportedOnly=1')">
        <el-icon><Warning /></el-icon>待处理举报
        <strong>{{ countLabel(reports) }}</strong>
        <el-icon><ArrowRight /></el-icon>
      </button>
      <button type="button" @click="open('/admin/message/list?status=2')">
        <el-icon><ChatLineSquare /></el-icon>待审核留言
        <strong>{{ countLabel(messages) }}</strong>
        <el-icon><ArrowRight /></el-icon>
      </button>
    </div>
    <template #footer>
      <el-button :loading="loading" @click="load">刷新数量</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowRight, Bell, ChatLineSquare, Warning } from '@element-plus/icons-vue'
import { bossCommentList } from '@/api/modules/comment'
import { messageApi } from '@/api/modules/message'
import { useUiStore } from '@/stores'

const router = useRouter()
const route = useRoute()
const ui = useUiStore()
const visible = ref(false)
const loading = ref(false)
const reports = ref<number>()
const messages = ref<number>()
let version = 0

function invalidate() {
  version++
  loading.value = false
  reports.value = messages.value = undefined
}
onBeforeUnmount(invalidate)
watch(() => route.fullPath, () => { visible.value = false })

function countLabel(value?: number) {
  if (loading.value) return '加载中…'
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value + ' 条' : '读取失败'
}

async function load() {
  const request = ++version
  loading.value = true
  // 沿用列表的总数和相同筛选条件。弹窗关闭时不轮询，不把读取失败显示为零。
  const [comments, pending] = await Promise.allSettled([
    bossCommentList({ current: 1, size: 1, reportedOnly: true }),
    messageApi.adminList({ pageNum: 1, pageSize: 1, status: 2 }),
  ])
  if (version !== request) return
  reports.value = comments.status === 'fulfilled' ? comments.value?.total : undefined
  messages.value = pending.status === 'fulfilled' ? pending.value?.total : undefined
  loading.value = false
}

function open(destination: string) {
  visible.value = false
  if (destination === route.fullPath) ui.refreshContent()
  else void router.push(destination)
}
</script>

<style scoped>
.review-trigger {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border: 0;
  border-radius: 8px;
  color: var(--admin-text-secondary);
  background: transparent;
  cursor: pointer;
  font-size: 17px;
}
.review-trigger:hover { background: var(--admin-hover-bg); color: var(--admin-accent); }
.review-list { display: grid; gap: 8px; }
.review-list button {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 14px 10px;
  border: 1px solid var(--el-border-color-lighter);
  background: var(--el-fill-color-blank);
  border-radius: 8px;
  color: var(--el-text-color-primary);
  cursor: pointer;
  font: inherit;
}
.review-list button:hover { background: var(--el-fill-color-light); }
.review-list strong { margin-left: auto; color: var(--el-color-primary); }
</style>
