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
      <div class="moment-tabs">
        <button v-if="isOwner" class="moment-publish-btn" type="button" aria-label="发布动态"
                title="发布动态" @click="showPublish = true">
          <el-icon><Plus /></el-icon><span>发动态</span>
        </button>
        <button type="button" class="tab-item" :class="{ active: activeTab === 'public' }"
                :aria-pressed="activeTab === 'public'" @click="switchTab('public')">公开动态</button>
        <button v-if="isOwner" type="button" class="tab-item" :class="{ active: activeTab === 'my' }"
                :aria-pressed="activeTab === 'my'" @click="switchTab('my')">我的动态</button>
      </div>

      <ContentState v-if="loading" loading text="正在加载动态…" />
      <ContentState v-else-if="failed" retry text="暂时无法加载动态" @retry="loadMoments" />
      <ContentState v-else-if="!moments.length" :text="isOwner ? '暂无动态，快来发布第一条吧' : '暂无动态'" />

      <!-- 动态列表 -->
      <div v-else class="moment-list">
        <MomentCard
          v-for="moment in moments"
          :key="moment.id"
          :moment="moment"
          @deleted="handleDeleted"
          @update="Object.assign(moment, $event)"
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

    <MomentComposer v-if="isOwner" :key="userStore.currentUser?.id" v-model="showPublish" @published="onPublished" />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, inject, watch, defineAsyncComponent } from 'vue'
import { Plus } from '@element-plus/icons-vue'
import { useAuthStore, useUiStore, useUserStore } from '@/stores'
import * as momentApi from '@/api/modules/moment'
import { getPortalOwner } from '@/api/modules/portal'
import type { MomentItem } from '@/api/modules/moment'
import type { PortalOwner } from '@/api/modules/portal'
import ContentState from '@/components/base/ContentState.vue'
import MomentCard from './MomentCard.vue'
import proPage from '@/components/base/ProPage.vue'

const MomentComposer = defineAsyncComponent(() => import('./MomentComposer.vue'))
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
const failed = ref(false)
let requestId = 0
const pagination = reactive({ pageNum: 1, pageSize: 10, total: 0 })

// 发布
const showPublish = ref(false)

// 切换账号销毁原有发布框，防止草稿和图片跨账号保留。
watch([isOwner, () => userStore.currentUser?.id], () => {
  showPublish.value = false
  activeTab.value = 'public'
  moments.value = []
  pagination.total = 0
  pagination.pageNum = 1
  void loadMoments()
})

function switchTab(tab: 'public' | 'my') {
  if (activeTab.value === tab) return
  activeTab.value = tab
  pagination.total = 0
  pagination.pageNum = 1
  moments.value = []
  loadMoments()
}

async function loadMoments() {
  const version = ++requestId
  loading.value = true
  failed.value = false
  try {
    const params = { pageNum: pagination.pageNum, pageSize: pagination.pageSize }
    const result = activeTab.value === 'my'
      ? await momentApi.getMyTimeline(params)
      : await momentApi.getTimeline(params)

    if (version !== requestId) return
    moments.value = result.list ?? []
    pagination.total = result.total ?? 0
  } catch {
    if (version === requestId) failed.value = true
  } finally {
    if (version === requestId) loading.value = false
  }
}

function handlePageChange(page: number) {
  if (page === pagination.pageNum) return
  pagination.pageNum = page
  loadMoments()
  window.scrollTo({ top: 200, behavior: 'smooth' })
}

function onPublished(visibility: number) {
  if (!isOwner.value) return
  if (visibility !== 2) activeTab.value = 'my'
  pagination.pageNum = 1
  void loadMoments()
}

// 动态主键是字符串（后端 Long → 全局字符串契约），事件与过滤都不得按数字处理
function handleDeleted(id: string) {
  moments.value = moments.value.filter(m => m.id !== id)
  pagination.total = Math.max(0, pagination.total - 1)
  if (!moments.value.length && pagination.pageNum > 1) handlePageChange(pagination.pageNum - 1)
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
.moment-feed > .content-state,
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
  border: none;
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

.moment-publish-btn {
  cursor: pointer;
  border: none;
  font-size: 20px;
  position: fixed;
  /* 给全站悬浮工具的设置和回到顶部按钮留出空间。 */
  bottom: calc(3vh + 96px + env(safe-area-inset-bottom, 0px));
  right: max(12px, calc(6vh - 6px));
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

.moment-publish-btn span { display: none; }

@media (min-width: 961px) and (hover: hover) {
  .moment-publish-btn:hover { transform: scale(1.08) rotate(90deg); }
}

@media (max-width: 960px) {
  .moment-publish-btn {
    position: static;
    width: auto;
    height: 34px;
    padding: 0 12px;
    margin-right: auto;
    font-size: 14px;
    gap: 4px;
    border-radius: 8px;
    box-shadow: none;
    scroll-margin-top: 90px;
  }
  .moment-publish-btn span { display: inline; }
  .tab-item { padding: 6px 12px; }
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
  .moment-feed > .content-state,
  .moment-feed > .moment-pagination {
    width: calc(100% - 24px);
  }

}
</style>
