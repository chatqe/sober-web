<template>
  <transition name="el-fade-in-linear">
    <div
      @mouseenter="hoverEnter = true"
      @mouseleave="hoverEnter = false"
      :style="topBgStyle"
      :class="[
        { 'not-top': notTop },
        { 'is-reading': props.surface === 'reading' },
        { 'is-hidden': !dataShow },
        { hoverEnter: (hoverEnter || route.path.includes('/favorite') || route.path === '/travel') && !notTop },
      ]"
      class="toolbar-content myBetween"
    >
      <!-- 网站名称 -->
      <div class="toolbar-title">
        <h2 @click="navigate({ path: '/' })">{{ webInfoStore.webInfo?.webName }}</h2>
      </div>

      <!-- 手机导航按钮 -->
      <button
        v-if="mobile"
        type="button"
        class="toolbar-mobile-menu"
        aria-label="打开菜单"
        :aria-expanded="uiStore.toolbarDrawer"
        @click="uiStore.openToolbarDrawer()"
      >
        <el-icon class="mobile-menu-icon">
          <Menu />
        </el-icon>
      </button>

      <!-- 桌面端导航列表 -->
      <div v-else class="desktop-nav">
        <ul class="scroll-menu">
          <li :class="{ 'nav-active': isNavActive('/') }" @click="navigate({ path: '/' })">
            <div class="my-menu">🏡 <span>首页</span></div>
          </li>

          <li :class="{ 'nav-active': isNavActive('/moment') }" @click="navigate({ path: '/moment' })">
            <div class="my-menu">🏖️ <span>随笔</span></div>
          </li>

          <li :class="{ 'nav-active': isNavActive('/travel') }" @click="navigate({ path: '/travel' })">
            <div class="my-menu">🌏 <span>旅拍</span></div>
          </li>

          <el-dropdown
            popper-class="new-el-dropdown"
            :hide-timeout="500"
            placement="bottom"
          >
            <li :class="{ 'nav-active': isNavActive('/sort') }">
              <div class="my-menu" @mouseenter="recordExpanded = true" @mouseleave="recordExpanded = false">📒 <span>记录</span></div>
            </li>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item v-for="(sort, index) in sortItems" :key="index">
                  <div @click="navigate({ path: '/sort', query: { sortId: sort.id } })">
                    {{ sort.name }}
                  </div>
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>

          <li :class="{ 'nav-active': isNavActive('/love') }" @click="navigate({ path: '/love' })">
            <div class="my-menu">❤️‍🔥 <span>小窝</span></div>
          </li>

          <el-dropdown
            popper-class="new-el-dropdown"
            :hide-timeout="500"
            placement="bottom"
          >
            <li :class="{ 'nav-active': isNavActive('/favorite') }">
              <div class="my-menu" @mouseenter="toolboxExpanded = true" @mouseleave="toolboxExpanded = false">🧰 <span>百宝箱</span></div>
            </li>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item>
                  <div @click="navigate({ name: 'favMusic' })">🎧︎ 音乐</div>
                </el-dropdown-item>
                <el-dropdown-item>
                  <div @click="navigate({ name: 'favCollect' })">收藏夹</div>
                </el-dropdown-item>
                <el-dropdown-item>
                  <div @click="navigate({ name: 'favFriend' })">💃 友链</div>
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>

          <li :class="{ 'nav-active': isNavActive('/danmaku') }" @click="navigate({ path: '/danmaku' })">
            <div class="my-menu">📪 <span>弹幕</span></div>
          </li>

          <li :class="{ 'nav-active': isNavActive('/message') }" @click="navigate({ path: '/message' })">
            <div class="my-menu">💬 <span>留言</span></div>
          </li>

          <li :class="{ 'nav-active': isNavActive('/about') }" @click="navigate({ path: '/about' })">
            <div class="my-menu">📖 <span>关于</span></div>
          </li>

          <li v-if="adminLogin" :class="{ 'nav-active': isNavActive('/admin') }" @click="goAdmin({ path: '/admin' })">
            <div class="my-menu">💻️ <span>后台</span></div>
          </li>
        </ul>
      </div>

      <!-- 个人中心 -->
      <div v-if="!mobile" class="user-center">
        <div v-if="$common.isEmpty(userStore.currentUser)" class="login-wrap">
          <button class="login-avtar" @click="uiStore.openAuthModal()">
            <IconEpUserFilled class="icon-user" />
          </button>
        </div>
        <!--
          已登录：头像 hover 展开用户卡片（信息头 + 图标菜单 + 退出按钮）。
          用 el-popover 而非 el-dropdown：卡片是富内容结构（含分隔线与按钮），
          dropdown 的 menu/item 语义会把它压成普通列表；面板挂在 body 下，
          样式统一写在 style/el-custom.scss 的 .user-panel-popper 作用域里。
        -->
        <el-popover
          v-else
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
            <el-avatar class="user-avatar" :size="36" :src="userAvatarSrc" />
          </template>
          <div class="user-panel">
            <div class="user-panel__head">
              <el-avatar :size="52" :src="userAvatarSrc" />
              <div class="user-panel__meta">
                <div class="user-panel__name">{{ userDisplayName }}</div>
                <div v-if="userSubInfo" class="user-panel__sub">{{ userSubInfo }}</div>
              </div>
            </div>

            <div class="user-panel__divider" />

            <ul class="user-panel__menu" role="menu">
              <li
                role="menuitem"
                tabindex="0"
                class="user-panel__item"
                @click="goUserCenter"
                @keyup.enter="goUserCenter"
              >
                <el-icon class="user-panel__icon"><User /></el-icon>
                <span>个人中心</span>
              </li>
              <li
                v-if="adminLogin"
                role="menuitem"
                tabindex="0"
                class="user-panel__item"
                @click="goAdmin({ path: '/admin' })"
                @keyup.enter="goAdmin({ path: '/admin' })"
              >
                <el-icon class="user-panel__icon"><Monitor /></el-icon>
                <span>管理后台</span>
              </li>
            </ul>

            <div class="user-panel__divider" />

            <button type="button" class="user-panel__logout" @click="handleLogout">
              退出登录
            </button>
          </div>
        </el-popover>
      </div>
    </div>
  </transition>
</template>

<script setup lang="ts">
import { computed, inject, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { RouteLocationRaw } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Menu, Monitor, User } from '@element-plus/icons-vue'
import { authApi } from '@/api'
import { useUiStore } from '@/stores/modules/ui'
import { useAuthStore } from '@/stores/modules/auth'
import { useWebInfoStore } from '@/stores/modules/webInfo'
import { useUserStore } from '@/stores/modules/user'
import { useScrollStore } from '@/stores/modules/scroll'
import { useSortInfoStore } from '@/stores/modules/categoryInfo'
import type { CommonUtils } from '@/types'
import type { FrontSurface } from '@/router/metaCfg'

const props = withDefaults(defineProps<{
  surface?: FrontSurface
  notTop?: boolean
}>(), {
  surface: 'scenic',
  notTop: false,
})

const route = useRoute()
const router = useRouter()
const $common: CommonUtils = inject('$common')!
const uiStore = useUiStore()
const authStore = useAuthStore()
const webInfoStore = useWebInfoStore()
const userStore = useUserStore()
const scrollStore = useScrollStore()
const sortInfoStore = useSortInfoStore()

const adminLogin = computed(() => authStore.webCanManage)
const mobile = computed(() => uiStore.mobile)

const hoverEnter = ref(false)

// dropdown 展开追踪：任一展开时导航不隐藏
const recordExpanded = ref(false)
const toolboxExpanded = ref(false)
const userExpanded = ref(false)
const dropdownExpanded = computed(
  () => recordExpanded.value || toolboxExpanded.value || userExpanded.value,
)

// 隐藏阈值：视口高度 35%（对应原版写死的 350px）
const hideThreshold = computed(() => Math.max(350, scrollStore.innerHeight * 0.35))

// 胶囊态：滚动超过 20px
const notTop = computed(() => props.notTop)

// 首页缺少背景图数据时的顶部兜底：每次进入首页随机选择一组灰色渐变
const GREY_GRADIENT_COUNT = 10
const pickGreyGradient = () => `var(--grey-gradient-${1 + Math.floor(Math.random() * GREY_GRADIENT_COUNT)})`
const isHome = computed(() => route.path === '/')
const homeGradient = ref(pickGreyGradient())
// 每次路由进入首页重新随机一组（NavBar 在前台布局内常驻，靠 route.path 变化触发）
watch(() => route.path, (p) => {
  if (p === '/') homeGradient.value = pickGreyGradient()
})
// 后端返回首页背景图后保持顶部透明；仅无背景图数据时显示渐变兜底，胶囊态保持原样
const topBgStyle = computed(() =>
  props.surface === 'scenic' && isHome.value && !notTop.value && $common.isEmpty(webInfoStore.webInfo?.backgroundImage)
    ? { backgroundImage: homeGradient.value }
    : {},
)

// 是否显示：移动端始终显示；dropdown 展开时不隐藏；
// 超过阈值后仅在向上滚动（或阈值以内）时显示，向下滚动上滑隐藏
const dataShow = computed(() => {
  if (mobile.value) return true
  if (dropdownExpanded.value) return true
  if (scrollStore.scrollY < hideThreshold.value) return true
  return scrollStore.direction !== 'down'
})

const sortItems = computed(() => sortInfoStore.listNavBar)

// 用户卡片展示信息：头像与站点默认头像共用一份取值，邮箱缺失时降级到个人简介
const userAvatarSrc = computed(
  () => userStore.currentUser?.avatar || webInfoStore.webInfo?.avatar || '',
)
const userDisplayName = computed(() => userStore.currentUser?.username || '未命名用户')
const userSubInfo = computed(
  () => userStore.currentUser?.email || userStore.currentUser?.introduction || '',
)

function closeUserPanel(): void {
  userExpanded.value = false
}

function goUserCenter(): void {
  closeUserPanel()
  navigate({ path: '/user' })
}

// NavBar 里 navigate 只负责路由跳转，不关闭 drawer。
// 原因：NavBar 的菜单只在桌面端渲染（v-else 分支），移动端入口在 FrontLayout 的 el-drawer 里。
// 菜单项选中态：按当前路由 path 判定；'/' 需精确匹配避免前缀误判
function isNavActive(p: string): boolean {
  if (p === '/') return route.path === '/'
  return route.path === p || route.path.startsWith(p + '/')
}

function navigate(to: RouteLocationRaw): void {
  router.push(to)
}

function goAdmin(data: { path: string }): void {
  if (authStore.webCanManage) window.open(`${window.location.origin}${data.path}`, '_blank', 'noopener')
}

async function handleLogout(): Promise<void> {
  closeUserPanel()
  try {
    await authApi.logout('web')
    if (!authStore.userToken) {
      ElMessage.success('退出成功')
      await router.push({ path: '/' })
    }
  } catch (error: any) {
    console.error('[logout error]', error)
    ElMessage.error(error?.message || '退出失败')
  }
}
</script>

<style scoped>
.toolbar-content {
  width: 100%;
  height: var(--front-nav-height, 60px);
  color: var(--white);
  user-select: none;
  /* 全宽态：完全透明（含 0 值毛玻璃层）；胶囊态变量可过渡为实色+blur，
     用 rgba 中间值避免过渡中颜色通道跳变（白 0.88 ↔ 黑 0.88 直接过渡会闪灰） */
  background-color: rgba(255, 255, 255, 0);
  -webkit-backdrop-filter: blur(0px);
  backdrop-filter: blur(0px);
  transition:
    top 0.3s cubic-bezier(0.22, 1, 0.36, 1),
    transform 0.3s cubic-bezier(0.22, 1, 0.36, 1),
    opacity 0.3s ease,
    border-radius 0.3s cubic-bezier(0.22, 1, 0.36, 1),
    padding 0.3s cubic-bezier(0.22, 1, 0.36, 1),
    margin-inline 0.3s cubic-bezier(0.22, 1, 0.36, 1),
    border-color 0.15s ease,
    background-color 0.15s ease,
    box-shadow 0.15s ease,
    -webkit-backdrop-filter 0.3s ease,
    backdrop-filter 0.3s ease;
}

.toolbar-content.hoverEnter {
  box-shadow: 0 1px 3px 0 rgba(0, 34, 77, 0.05);
}

/* 阅读页首屏透出布局底色，前景色与主题同步。 */
.toolbar-content.is-reading {
  color: var(--navbar-text);
}

/* 胶囊态：边框 + 背景 + 阴影 + 模糊 + 距顶 16px（对齐原版 top: 1rem） */
.toolbar-content.not-top {
  top: 16px;
  background-color: var(--navbar-capsule-bg);
  border: 1px solid var(--navbar-capsule-border);
  border-radius: 18px;
  box-shadow: var(--navbar-capsule-shadow);
  padding-inline: 0.375rem;
  color: var(--navbar-text);
  transition:
    top 0.3s cubic-bezier(0.22, 1, 0.36, 1),
    transform 0.3s cubic-bezier(0.22, 1, 0.36, 1),
    opacity 0.3s ease,
    border-radius 0.3s cubic-bezier(0.22, 1, 0.36, 1),
    padding 0.3s cubic-bezier(0.22, 1, 0.36, 1),
    margin-inline 0.3s cubic-bezier(0.22, 1, 0.36, 1),
    border-color 0.3s ease,
    background-color 0.3s ease,
    box-shadow 0.3s ease,
    -webkit-backdrop-filter 0.3s ease,
    backdrop-filter 0.3s ease;
}

/* 桌面端胶囊态：内容自适应宽度 + 居中（left:0 right:0 + margin auto 平分，max-width 84% 兜底） */
@media (min-width: 800px) {
  .toolbar-content.not-top {
    left: 0;
    right: 0;
    width: fit-content;
    max-width: 84%;
    margin-inline: auto;
    padding-inline: 1.5rem;
  }
}

/* 上滑隐藏：位移后释放事件层，避免 fixed 盒子继续拦截顶部点击 */
.toolbar-content.is-hidden {
  transform: translateY(-5rem);
  pointer-events: none;
}

@media (prefers-reduced-motion: reduce) {
  .toolbar-content,
  .toolbar-content.not-top {
    transition: none !important;
  }
}

.toolbar-title {
  margin-left: 30px;
  cursor: pointer;
  font-weight: 700;
  letter-spacing: 1px;
  white-space: nowrap;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.4);
  transition: text-shadow 0.3s ease, color 0.3s ease;
}

/* 胶囊态：白底深字，关闭投影 */
.toolbar-content.is-reading .toolbar-title,
.toolbar-content.not-top .toolbar-title {
  text-shadow: none;
}

.toolbar-mobile-menu {
  width: 44px;
  height: 44px;
  min-width: 44px;
  min-height: 44px;
  margin-right: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: none;
  background: transparent;
  color: inherit;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

.mobile-menu-icon {
  font-size: 26px;
}

.scroll-menu {
  margin: 0 25px 0 0;
  display: flex;
  justify-content: flex-end;
  padding: 0;
  align-items: center;
}

.desktop-nav {
  flex: 1;
  display: flex;
  justify-content: flex-end;
}

.scroll-menu li {
  list-style: none;
  margin: 0 6px;
  font-size: 17px;
  height: var(--front-nav-height, 60px);
  display: flex;
  align-items: center;
  position: relative;
  cursor: pointer;
}

.scroll-menu li:hover .my-menu span {
  color: var(--themeBackground);
}

/* hover 上浮反馈（胶囊态图标为 emoji，i 标签动画仅对 iconfont 生效，保留） */
.scroll-menu li:hover .my-menu {
  transform: translateY(-1px);
}

.scroll-menu li:hover .my-menu i {
  color: var(--themeBackground);
  animation: scale 1.5s ease-in-out infinite;
}

/* 胶囊态：hover 与选中项用内层药丸底色（对齐 ragnote，替代原下划线） */
.toolbar-content.is-reading .scroll-menu li:hover .my-menu,
.toolbar-content.not-top .scroll-menu li:hover .my-menu {
  background-color: var(--navbar-hover-pill);
}

.toolbar-content.is-reading .scroll-menu li.nav-active .my-menu,
.toolbar-content.not-top .scroll-menu li.nav-active .my-menu {
  background-color: var(--navbar-active-pill);
}

.scroll-menu li:focus-visible {
  outline: none;
}

.scroll-menu li .my-menu {
  display: flex;
  align-items: center;
  gap: 6px;
  height: 40px;
  padding: 0 14px;
  border-radius: 999px;
  white-space: nowrap;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.4);
  transition:
    text-shadow 0.3s ease,
    color 0.3s ease,
    background-color 0.2s ease;
}

.toolbar-content.is-reading .scroll-menu li .my-menu,
.toolbar-content.not-top .scroll-menu li .my-menu {
  text-shadow: none;
}

.scroll-menu li .my-menu span {
  color: var(--white);
  transition: color 0.3s ease;
}

.toolbar-content.is-reading .scroll-menu li .my-menu span,
.toolbar-content.not-top .scroll-menu li .my-menu span {
  color: var(--navbar-text);
}

.toolbar-content.is-reading .scroll-menu li:hover .my-menu span,
.toolbar-content.is-reading .scroll-menu li.nav-active .my-menu span,
.toolbar-content.not-top .scroll-menu li.nav-active .my-menu span {
  color: var(--navbar-text-hover);
}

.user-center {
  display: flex;
  align-items: center;
  height: var(--front-nav-height, 60px);
  margin-right: 25px;
}

.login-wrap {
  display: flex;
  align-items: center;
  position: relative;
  height: 100%;
  left: 10px;
}

.login-avtar {
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--grey);
  cursor: pointer;
  border-radius: 50%;
  outline: 0;
  border: none;
  touch-action: manipulation;
  transition:
    box-shadow 0.2s ease,
    transform 0.2s ease;
  height: 30px;
  width: 30px;
}

/* 登录图标：圆形 hover 光晕 + 微上浮 */
.login-avtar:hover {
  box-shadow: 0 0 12px 5px color-mix(in srgb, var(--lightGreen) 100%, transparent);
  transform: translateY(-1px);
}

.icon-user {
  width: 32px;
  height: 32px;
  color: var(--grey);
  transition: color 0.2s ease;
}

.icon-user:hover {
  color: var(--lightGreen);
}

.user-avatar {
  cursor: pointer;
  transition: all 0.3s;
  user-select: none;
  margin-top: 0;
}

/* 用户操作区：胶囊态加竖线分隔 + 圆角 hover 背景光晕（全宽态透明底不显形） */
.user-center {
  border-left: 1px solid transparent;
}

.toolbar-content.not-top .user-center {
  border-left-color: var(--navbar-capsule-border);
  padding-left: 14px;
}

.user-avatar:hover {
  transform: scale(1.08);
  box-shadow: 0 0 12px 3px color-mix(in srgb, var(--lightGreen) 45%, transparent);
}
</style>
