<template>
  <div class="my-header">
    <div class="header-main">
      <div class="header-left">
        <el-tooltip content="侧边栏" placement="bottom" :show-timeout="200">
          <div class="icon-btn" @click="toggleSidebar">
            <el-icon><Menu /></el-icon>
          </div>
        </el-tooltip>
        <el-tooltip content="刷新" placement="bottom" :show-timeout="200">
          <div class="icon-btn" :class="{ 'is-refreshing': refreshing }" @click="handleRefresh">
            <el-icon class="refresh-icon"><Refresh /></el-icon>
          </div>
        </el-tooltip>
        <div class="breadcrumb">
          <span class="crumb-item">仪表盘</span>
          <span class="crumb-sep">/</span>
          <span class="crumb-current">{{ currentTabTitle }}</span>
        </div>
      </div>
      <div class="header-right">
        <button type="button" class="search-box" aria-label="搜索后台页面" @click="searchOpen = true">
          <el-icon class="search-icon"><Search /></el-icon>
          <span class="search-placeholder">搜索</span>
          <kbd>Ctrl K</kbd>
        </button>
        <el-dialog v-model="searchOpen" title="搜索后台页面" width="min(92vw, 480px)"
                   append-to-body @opened="searchInput?.focus()" @closed="keyword = ''">
          <el-input ref="searchInput" v-model="keyword" placeholder="输入页面名称或路径，↑↓ 选择，回车打开"
                    clearable @keydown="navigateResults" />
          <div ref="resultList" class="page-results">
            <button v-for="(page, index) in results" :key="page.index" type="button"
                    :class="{ active: index === selected }" :aria-current="index === selected ? 'true' : undefined"
                    @click="openPage(page.index)">
              {{ page.title }}
            </button>
            <p v-if="!results.length" role="status">没有匹配的页面</p>
          </div>
        </el-dialog>
        <ReviewPanel v-if="authStore.adminCanManage" />
        <button class="icon-btn" type="button" aria-label="打开网站首页" title="网站首页" @click="router.push('/')">
          <el-icon><House /></el-icon>
        </button>
        <el-tooltip :content="isFullscreen ? '退出全屏' : '全屏'" placement="bottom" :show-timeout="200">
          <div class="icon-btn" @click="toggleFullscreen">
            <el-icon>
              <ScaleToOriginal v-if="isFullscreen" />
              <FullScreen v-else />
            </el-icon>
          </div>
        </el-tooltip>
        <el-tooltip :content="`主题：${{ light: '浅色', dark: '深色', auto: '跟随系统' }[uiStore.themeModes.admin]}（点击切换）`" placement="bottom" :show-timeout="200">
          <div
            class="icon-btn"
            :class="{ 'is-auto': uiStore.themeModes.admin === 'auto' }"
            @click="uiStore.cycleScopeMode('admin')"
          >
            <el-icon>
              <Sunny v-if="uiStore.isDarkFor('admin')" />
              <Moon v-else />
            </el-icon>
          </div>
        </el-tooltip>
        <el-divider direction="vertical" class="header-divider" />
        <el-popover
          v-model:visible="userExpanded"
          trigger="hover"
          placement="bottom-end"
          :width="252"
          :show-after="100"
          :hide-after="140"
          :offset="12"
          :show-arrow="false"
          popper-class="user-panel-popper"
        >
          <template #reference>
            <button
              type="button"
              class="user-badge"
              :class="{ 'is-expanded': userExpanded }"
              aria-label="后台账号菜单"
              :aria-expanded="userExpanded"
              @click="userExpanded = !userExpanded"
              @keydown.esc.stop="closeUserPanel"
            >
              <el-avatar :size="28" :src="adminAvatarSrc" class="user-badge-avatar">
                {{ adminDisplayName[0] }}
              </el-avatar>
              <span class="user-badge-name" :title="adminDisplayName">{{ adminDisplayName }}</span>
              <el-icon class="user-arrow"><ArrowDown /></el-icon>
            </button>
          </template>
          <div class="user-panel" @keydown.esc.stop="closeUserPanel">
            <div class="user-panel__head">
              <el-avatar :size="52" :src="adminAvatarSrc" class="user-badge-avatar">
                {{ adminDisplayName[0] }}
              </el-avatar>
              <div class="user-panel__meta">
                <div class="user-panel__name" :title="adminDisplayName">{{ adminDisplayName }}</div>
                <div class="user-panel__sub" :title="adminSubInfo">{{ adminSubInfo }}</div>
              </div>
            </div>

            <div class="user-panel__divider" />

            <ul class="user-panel__menu" aria-label="后台账号导航">
              <li>
                <button type="button" class="user-panel__item user-panel__menu-button" @click="navigateFromPanel(adminHome(currentAdmin.userType))">
                  <el-icon class="user-panel__icon"><Monitor /></el-icon>
                  <span>工作台</span>
                </button>
              </li>
              <li>
                <button type="button" class="user-panel__item user-panel__menu-button" @click="navigateFromPanel('/')">
                  <el-icon class="user-panel__icon"><House /></el-icon>
                  <span>网站首页</span>
                </button>
              </li>
            </ul>

            <div class="user-panel__divider" />

            <button type="button" class="user-panel__logout" @click="logout">
              退出登录
            </button>
          </div>
        </el-popover>
      </div>
    </div>
    <tab-bar />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore, useUserStore, useAdminTabsStore, useUiStore } from '@/stores'
import { ElMessage } from 'element-plus'
import {
  House, ArrowDown, Monitor, FullScreen, Moon, Sunny, Menu, Refresh,
  ScaleToOriginal, Search,
} from '@element-plus/icons-vue'
import { authApi } from '@/api/index.js'
import { useAdminMenu } from '../../useAdminMenu'
import { adminHome } from '@/auth/navigation'
import TabBar from '../tags-view/index.vue'
import ReviewPanel from './ReviewPanel.vue'

interface AdminUser {
  id?: number
  username?: string
  avatar?: string
  [key: string]: any
}

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const userStore = useUserStore()
const tabStore = useAdminTabsStore()
const uiStore = useUiStore()

const emit = defineEmits<{ 'toggle-sidebar': [] }>()
const menu = useAdminMenu()
const searchOpen = ref(false)
const keyword = ref('')
const searchInput = ref<{ focus: () => void }>()
type Page = { index: string; title: string }
const results = computed<Page[]>(() => {
  const pages: Page[] = menu.value.flatMap(item => item.subs?.length
    ? item.subs.map((sub: Page) => ({ index: sub.index, title: item.title + ' / ' + sub.title }))
    : [item])
  const query = keyword.value.trim().toLowerCase()
  return pages.filter(page => page.title.toLowerCase().includes(query) || page.index.toLowerCase().includes(query))
})
const selected = ref(0)
const resultList = ref<HTMLElement>()
watch([keyword, searchOpen], () => {
  selected.value = 0
  if (resultList.value) resultList.value.scrollTop = 0
})

function navigateResults(event: KeyboardEvent) {
  if (event.isComposing || !results.value.length) return
  if (event.key === 'Enter') {
    event.preventDefault()
    openPage(results.value[selected.value]?.index)
    return
  }
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
  event.preventDefault()
  const length = results.value.length
  selected.value = (selected.value + (event.key === 'ArrowDown' ? 1 : -1) + length) % length
  resultList.value?.children[selected.value]?.scrollIntoView({ block: 'nearest' })
}
function openPage(path?: string) {
  if (!path) return
  searchOpen.value = false
  router.push(path)
}
function shortcut(event: KeyboardEvent) {
  if (!event.isComposing && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    searchOpen.value = true
  }
}

const currentAdmin = computed(() => userStore.currentAdmin)
// 后台卡片只读取后台会话，前台可能登录的是另一个账号。
const adminAvatarSrc = computed(() => currentAdmin.value.avatar || '')
const adminDisplayName = computed(() => currentAdmin.value.username || '管理员')
const adminSubInfo = computed(
  () => currentAdmin.value.email || currentAdmin.value.introduction || '后台管理账号'
)
const userExpanded = ref(false)

const closeUserPanel = (): void => {
  userExpanded.value = false
}

const navigateFromPanel = (path: string): void => {
  closeUserPanel()
  router.push(path)
}

watch(() => route.fullPath, closeUserPanel)

const currentTabTitle = computed(
  () => tabStore.tabs.find(t => t.path === route.path)?.title || '工作台'
)

const refreshing = ref(false)
let refreshTimer: ReturnType<typeof setTimeout> | null = null

const handleRefresh = (): void => {
  // 仅重建 .content-box 内的当前页面，保留 Header/Sidebar/TabBar 状态
  uiStore.refreshContent()
  // 图标旋转反馈，时长与内容入场动画对齐
  refreshing.value = true
  if (refreshTimer) clearTimeout(refreshTimer)
  refreshTimer = setTimeout(() => {
    refreshing.value = false
    refreshTimer = null
  }, 600)
}

onBeforeUnmount(() => {
  if (refreshTimer) clearTimeout(refreshTimer)
  document.removeEventListener('keydown', shortcut)
  document.removeEventListener('fullscreenchange', syncFullscreen)
})

// 全屏图标随文档全屏状态切换为缩小释义图标（含按 Esc 退出全屏的场景）
const isFullscreen = ref(false)
const syncFullscreen = (): void => {
  isFullscreen.value = document.fullscreenElement === document.documentElement
}
onMounted(() => {
  document.addEventListener('keydown', shortcut)
  document.addEventListener('fullscreenchange', syncFullscreen)
})

const toggleFullscreen = (): void => {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen().catch(() => {})
  } else {
    document.exitFullscreen().catch(() => {})
  }
}

const toggleSidebar = (): void => {
  emit('toggle-sidebar')
}

const logout = async (): Promise<void> => {
  closeUserPanel()
  try {
    await authApi.logout('admin')
  } catch (error: any) {
    ElMessage.error(error.message)
  }
  if (!authStore.adminToken) await router.replace({ path: '/admin/verify' })
}
</script>

<style scoped>
.my-header {
  display: flex;
  flex-direction: column;
  background: transparent;
  flex-shrink: 0;
}
.header-main {
  height: 52px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 16px;
}

/* 通用图标按钮 */
.icon-btn {
  width: 34px;
  height: 34px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  color: var(--admin-text-secondary);
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
  position: relative;
}
.icon-btn:hover {
  background: var(--admin-hover-bg);
  color: var(--admin-accent);
}
/* 主题意图为跟随系统：描边胶囊提示 auto 态（与前台 FloatingTools 同一语汇） */
.icon-btn.is-auto {
  box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--admin-accent) 45%, transparent);
}
.icon-btn.is-refreshing {
  background: var(--admin-hover-bg);
  color: var(--admin-accent);
}
.refresh-icon {
  transition: transform 0.2s ease;
}
.icon-btn.is-refreshing .refresh-icon {
  animation: refresh-spin 0.6s cubic-bezier(0.4, 0, 0.2, 1);
}
@keyframes refresh-spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
@media (prefers-reduced-motion: reduce) {
  .icon-btn.is-refreshing .refresh-icon {
    animation: none;
  }
}

button.icon-btn { border: 0; background: transparent; padding: 0; font: inherit; }

/* 左侧 */
.header-left {
  display: flex;
  align-items: center;
  gap: 6px;
}
.breadcrumb {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: var(--admin-text-muted);
  margin-left: 4px;
}
.crumb-item { color: var(--admin-text-regular); }
.crumb-sep  { font-size: 11px; }
.crumb-current { color: var(--admin-accent); font-weight: 500; }

/* 右侧 */
.header-right {
  display: flex;
  align-items: center;
  gap: 4px;
}
.header-divider {
  height: 16px;
  margin: 0 4px;
}

.page-results { max-height: 48vh; overflow: auto; margin-top: 12px; }
.page-results button {
  display: block; width: 100%; text-align: left; border: 0; background: transparent;
  color: inherit; padding: 12px; cursor: pointer;
}
.page-results button.active, .page-results button:hover, .page-results button:focus-visible { background: var(--el-fill-color); }
/* 搜索框 */
.search-box {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 5px 12px;
  background: var(--admin-card);
  border: 1px solid var(--admin-border);
  border-radius: 8px;
  color: var(--admin-text-muted);
  font-size: 13px;
  cursor: pointer;
  transition: border-color 0.15s;
  margin-right: 4px;
}
.search-box:hover {
  border-color: var(--admin-border-hover);
}
.search-icon { font-size: 14px; flex-shrink: 0; }
.search-placeholder { color: var(--admin-text-muted); }
.search-box kbd {
  font-size: 11px;
  color: var(--admin-text-muted);
  background: var(--admin-active-bg);
  border: 1px solid var(--admin-border);
  border-radius: 4px;
  padding: 1px 5px;
  font-family: inherit;
  flex-shrink: 0;
}

/* 用户区 */
.user-badge {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 4px 10px 4px 4px;
  background: var(--admin-card);
  border: 1px solid var(--admin-border);
  border-radius: 20px;
  font-family: inherit;
  font-size: 13px;
  color: var(--admin-text-regular);
  cursor: pointer;
  transition: background 0.15s ease;
  margin-left: 4px;
}
.user-badge:hover,
.user-badge.is-expanded { background: var(--admin-hover-bg); }
.user-badge:focus-visible {
  outline: 2px solid var(--admin-accent);
  outline-offset: 3px;
}
.user-badge-avatar { flex-shrink: 0; }
.user-panel__menu-button {
  width: 100%;
  border: 0;
  background: transparent;
  font-family: inherit;
  text-align: left;
}
.user-panel__logout:focus-visible {
  outline: 2px solid var(--navbar-text);
  outline-offset: 2px;
}
.user-badge-name {
  font-weight: 500;
  max-width: 90px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.user-arrow {
  font-size: 12px;
  color: var(--admin-text-muted);
  transition: transform 0.18s ease;
}
.user-badge.is-expanded .user-arrow { transform: rotate(180deg); }
@media (prefers-reduced-motion: reduce) {
  .user-badge,
  .user-arrow { transition: none; }
}
@media (max-width: 1024px) {
  .search-box kbd, .breadcrumb { display: none; }
}
@media (max-width: 840px) {
  .search-box { width: 34px; height: 34px; padding: 0; justify-content: center; margin: 0; }
  .search-placeholder, .user-badge-name, .header-divider { display: none; }
  .header-main { padding: 0 8px; }
  .header-left, .header-right { gap: 1px; }
}
</style>
