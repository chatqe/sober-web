<template>
  <div class="moment-page">
    <!-- 封面 Hero：透出 FrontLayout 背景，站长信息悬浮右下角（朋友圈风格） -->
    <div class="moment-hero">
      <div class="hero-owner">
        <span class="hero-owner-name">{{ ownerInfo.username || '随笔作者' }}</span>
        <el-avatar
          :src="ownerInfo.avatar || defaultAvatar"
          :size="64"
          class="hero-owner-avatar"
        />
      </div>
    </div>

    <!-- 白色动态流：全宽铺满，内容居中限宽 -->
    <div class="moment-feed">
      <!-- Tab 切换：右上角胶囊分段 -->
      <div class="moment-tabs">
        <span
          class="tab-item"
          :class="{ active: activeTab === 'public' }"
          @click="switchTab('public')"
        >公开动态</span>
        <span
          v-if="isOwner"
          class="tab-item"
          :class="{ active: activeTab === 'my' }"
          @click="switchTab('my')"
        >我的动态</span>
      </div>

      <!-- 加载中 -->
      <div v-if="loading && !moments.length" class="moment-loading">
        <span class="loading-dot"></span>
        <span class="loading-dot"></span>
        <span class="loading-dot"></span>
      </div>

      <!-- 空状态 -->
      <div v-else-if="!loading && !moments.length" class="moment-empty">
        <div class="empty-icon">📝</div>
        <p>暂无动态</p>
        <p v-if="isOwner" class="empty-hint">快来发布第一条动态吧</p>
      </div>

      <!-- 动态列表 -->
      <div v-else class="moment-list">
        <MomentCard
          v-for="moment in moments"
          :key="moment.id"
          :moment="moment"
          @deleted="handleDeleted"
          @login="handleLogin"
        />
      </div>

      <!-- 分页 -->
      <div v-if="pagination.total > pagination.pageSize" class="moment-pagination">
        <proPage
          :current="pagination.pageNum"
          :size="pagination.pageSize"
          :total="pagination.total"
          :button-size="3"
          :color="$constant?.pageColor || '#ee7752'"
          @toPage="handlePageChange"
        />
      </div>
    </div>

    <!-- 发布按钮（浮动，仅站长可见） -->
    <el-button
      v-if="isOwner"
      class="moment-publish-btn"
      aria-label="发布动态"
      title="发布动态"
      circle
      size="large"
      @click="showPublish = true"
    >
      <el-icon><Plus /></el-icon>
    </el-button>

    <!-- 发布弹窗 -->
    <el-dialog
      v-if="isOwner"
      v-model="showPublish"
      title="发布动态"
      width="520px"
      :close-on-click-modal="false"
      destroy-on-close
      class="moment-publish-dialog"
    >
      <div class="publish-box">
        <div class="publish-visible">
          <span>可见范围</span>
          <el-radio-group v-model="publishForm.visibility">
            <el-radio :label="2">公开</el-radio>
            <el-radio :label="1">仅好友</el-radio>
            <el-radio :label="0">私密</el-radio>
          </el-radio-group>
        </div>
        <el-input
          v-model="publishForm.content"
          type="textarea"
          :rows="4"
          placeholder="分享此刻..."
          :maxlength="500"
          show-word-limit
        />
      </div>
      <template #footer>
        <el-button @click="showPublish = false">取消</el-button>
        <el-button type="primary" :loading="publishing" @click="handlePublish">发布</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, inject, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import { useAuthStore, useUiStore, useUserStore } from '@/stores'
import * as momentApi from '@/api/modules/moment'
import { getPortalOwner } from '@/api/modules/portal'
import type { MomentItem } from '@/api/modules/moment'
import type { PortalOwner } from '@/api/modules/portal'
import MomentCard from './MomentCard.vue'
import proPage from '@/components/base/ProPage.vue'

const userStore = useUserStore()
const authStore = useAuthStore()
const uiStore = useUiStore()
const $constant = inject('$constant') as any
const isOwner = computed(() => authStore.webIsBoss)

// 头部展示的站长信息，匿名也可见
const ownerInfo = ref<PortalOwner>({})

const defaultAvatar = 'https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png'

// Tab
const activeTab = ref<'public' | 'my'>('public')

// 数据
const moments = ref<MomentItem[]>([])
const loading = ref(false)
const pagination = reactive({ pageNum: 1, pageSize: 10, total: 0 })

// 发布
const showPublish = ref(false)
const publishing = ref(false)
const publishForm = reactive({ content: '', visibility: 2 })

// 会话失效或站长角色变更时，立即收起发布弹窗并清除草稿。
watch(isOwner, (allowed) => {
  if (!allowed) {
    showPublish.value = false
    publishForm.content = ''
  }
})

function switchTab(tab: 'public' | 'my') {
  activeTab.value = tab
  pagination.pageNum = 1
  moments.value = []
  loadMoments()
}

async function loadMoments() {
  if (loading.value) return
  loading.value = true
  try {
    const params = { pageNum: pagination.pageNum, pageSize: pagination.pageSize }
    const result = activeTab.value === 'my'
      ? await momentApi.getMyTimeline(params)
      : await momentApi.getTimeline(params)

    moments.value = (result.list || []) as MomentItem[]
    pagination.total = result.total ?? 0
  } catch (e: any) {
    ElMessage.error(e.message || '加载失败')
  } finally {
    loading.value = false
  }
}

function handlePageChange(page: number) {
  pagination.pageNum = page
  loadMoments()
  window.scrollTo({ top: 200, behavior: 'smooth' })
}

async function handlePublish() {
  if (!isOwner.value) {
    showPublish.value = false
    ElMessage.warning('仅 Boss 可发布动态')
    return
  }
  if (!publishForm.content.trim()) {
    ElMessage.warning('请输入内容')
    return
  }
  publishing.value = true
  try {
    await momentApi.publishMoment({
      content: publishForm.content,
      visibility: publishForm.visibility
    })
    publishForm.content = ''
    showPublish.value = false
    ElMessage.success('发布成功')
    pagination.pageNum = 1
    loadMoments()
  } catch (e: any) {
    ElMessage.error(e.message || '发布失败')
  } finally {
    publishing.value = false
  }
}

// 动态主键是字符串（后端 Long → 全局字符串契约），事件与过滤都不得按数字处理
function handleDeleted(id: string) {
  moments.value = moments.value.filter(m => m.id !== id)
  pagination.total--
}

function handleLogin() {
  uiStore.openAuthModal()
}

async function loadOwner() {
  try {
    ownerInfo.value = (await getPortalOwner()) || {}
  } catch {
    // 站长信息仅用于头部展示，失败时保留默认头像与名称
    ownerInfo.value = {}
  }
}

onMounted(() => {
  loadOwner()
  loadMoments()
})
</script>

<style scoped>
/* ── 页面容器：不遮挡 FrontLayout 背景 ── */
.moment-page {
  width: 100%;
  min-height: calc(100vh - 120px);
}

/* ── Hero 封面：透出 FrontLayout 背景图，站长信息悬浮右下角 ── */
.moment-hero {
  position: relative;
  height: 38vh;
  min-height: 260px;
}

.hero-owner {
  position: absolute;
  right: 24px;
  bottom: 20px;
  display: flex;
  align-items: center;
  gap: 14px;
}

.hero-owner-name {
  font-size: 20px;
  font-weight: 600;
  color: #fff;
  letter-spacing: 1px;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.45);
}

.hero-owner-avatar {
  border: 2px solid #fff;
  border-radius: 10px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.3);
  flex-shrink: 0;
}

/* ── 动态流：内容底色全宽背景（与页脚遮罩同源 token，明暗主题自动对齐），内容居中限宽 ── */
.moment-feed {
  background: var(--background);
  min-height: 50vh;
  padding-bottom: 40px;
}

.moment-feed > .moment-tabs,
.moment-feed > .moment-list,
.moment-feed > .moment-loading,
.moment-feed > .moment-empty,
.moment-feed > .moment-pagination {
  width: min(720px, calc(100% - 32px));
  margin-left: auto;
  margin-right: auto;
}

/* Tabs：右上角胶囊分段 */
.moment-tabs {
  display: flex;
  justify-content: flex-end;
  gap: 4px;
  padding: 16px 0 4px;
}

.tab-item {
  padding: 6px 16px;
  font-size: 13px;
  color: var(--articleGreyFontColor);
  cursor: pointer;
  border-radius: 6px;
  background: var(--maxLightGray);
  font-weight: 500;
  transition: background 0.2s, color 0.2s;
  user-select: none;
}

.tab-item:hover {
  background: var(--lightGray);
}

.tab-item.active {
  background: var(--lightGray);
  color: var(--articleFontColor);
  font-weight: 600;
}

/* Loading */
.moment-loading {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 8px;
  padding: 60px 0;
}

.loading-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--articleGreyFontColor);
  animation: dot-pulse 1.4s infinite ease-in-out;
}

.loading-dot:nth-child(1) { animation-delay: -0.32s; }
.loading-dot:nth-child(2) { animation-delay: -0.16s; }

@keyframes dot-pulse {
  0%, 80%, 100% { transform: scale(0.6); opacity: 0.4; }
  40% { transform: scale(1); opacity: 1; }
}

/* Empty state */
.moment-empty {
  text-align: center;
  padding: 80px 24px;
  margin-top: 16px;
  color: var(--greyFont);
}

.empty-icon {
  font-size: 52px;
  margin-bottom: 16px;
  opacity: 0.5;
}

.moment-empty p {
  margin: 0 0 8px;
  font-size: 15px;
  color: var(--articleGreyFontColor);
}

.empty-hint {
  font-size: 13px !important;
  color: var(--articleGreyFontColor) !important;
}

/* 动态列表：条目间用细分割线（样式在 MomentCard 内） */
.moment-list {
  display: flex;
  flex-direction: column;
  width: 100%;
  padding: 8px 0 0;
  animation: list-fade-in 0.3s ease;
}

@keyframes list-fade-in {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}

/* Pagination */
.moment-pagination {
  display: flex;
  justify-content: center;
  margin-top: 20px;
  padding: 16px 0;
}

/* Floating publish button */
.moment-publish-btn {
  position: fixed;
  bottom: 80px;
  right: 24px;
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: linear-gradient(135deg, #ee7752, #e73c7e);
  color: #fff;
  box-shadow: 0 4px 16px rgba(238, 119, 82, 0.4);
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.moment-publish-btn:hover {
  transform: scale(1.1) rotate(90deg);
  box-shadow: 0 6px 24px rgba(238, 119, 82, 0.55);
}

/* Publish dialog */
.publish-box {
  padding: 8px 4px;
}

.publish-visible {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
  font-size: 13px;
  color: #888;
}

.publish-visible :deep(.el-radio-group) {
  font-size: 13px;
}

:deep(.moment-publish-dialog .el-dialog) {
  border-radius: 12px;
  overflow: hidden;
}

:deep(.moment-publish-dialog .el-dialog__header) {
  padding: 16px 20px 12px;
  border-bottom: 1px solid #f0f0f0;
}

:deep(.moment-publish-dialog .el-dialog__body) {
  padding: 16px 20px;
}

:deep(.moment-publish-dialog .el-dialog__footer) {
  padding: 12px 20px 16px;
  border-top: 1px solid #f0f0f0;
}

/* ── 响应式 ── */
@media (max-width: 768px) {
  .moment-hero {
    height: 28vh;
    min-height: 190px;
  }

  .hero-owner {
    right: 16px;
    bottom: 16px;
  }

  .hero-owner-name {
    font-size: 17px;
  }

  .hero-owner-avatar {
    --el-avatar-size: 52px;
  }

  .moment-feed > .moment-tabs,
  .moment-feed > .moment-list,
  .moment-feed > .moment-loading,
  .moment-feed > .moment-empty,
  .moment-feed > .moment-pagination {
    width: calc(100% - 24px);
  }

  .moment-publish-btn {
    bottom: 60px;
    right: 16px;
    width: 48px;
    height: 48px;
  }
}
</style>
