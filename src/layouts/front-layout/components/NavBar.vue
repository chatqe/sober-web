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
            <li :class="{ 'nav-active': isNavActive('/sort') || isNavActive('/collection') || isNavActive('/tags') || isNavActive('/timeline') }">
              <div class="my-menu" @mouseenter="recordExpanded = true" @mouseleave="recordExpanded = false">📒 <span>记录</span></div>
            </li>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item>
                  <div @click="navigate({ path: '/collection' })">分类</div>
                </el-dropdown-item>
                <el-dropdown-item>
                  <div @click="navigate({ path: '/tags' })">标签</div>
                </el-dropdown-item>
                <el-dropdown-item>
                  <div @click="navigate({ path: '/timeline' })">归档</div>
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
            <li :class="{ 'nav-active': isNavActive('/favorite') || isNavActive('/learning') }">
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
                <el-dropdown-item v-if="authStore.webIsBoss">
                  <router-link to="/learning">每日单词</router-link>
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
          <!-- 后台入口不再占独立导航位：Boss/Admin 登录后可在头像 hover 卡片中进入管理后台 -->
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
      // 主流口径：退出后留在当前页，登录态 UI 响应式降级为游客态；
      // 仅登录态专属页（requiresWebAuth）无法停留才回首页
      if (route.meta?.requiresWebAuth) await router.push({ path: '/' })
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
  /* 全宽态：完全透明（含 0 值毛玻璃层）；胶囊态过渡为半透实色 + blur，
     用 rgba 中间值避免过渡中颜色通道跳变（白 0.88 ↔ 黑 0.88 直接过渡会闪灰） */
  background-color: rgba(255, 255, 255, 0);
  -webkit-backdrop-filter: blur(0px);
  backdrop-filter: blur(0px);
  /* 退出胶囊态（回到顶部）走这份配置：皮肤三属性时长必须为 0。
     几何属性里 width(fit-content→100%) / height(44→60) / top(16px→auto) /
     left-right(0→auto) / margin-inline(auto→0) 要么不可插值要么没配过渡，
     本来就硬跳；若 background-color / backdrop-filter / box-shadow 仍带时长，
     就会在已经铺满全宽的盒子上渐褪白色 86% 底 + blur(14px) + 外阴影，
     读作"一条全宽白带闪一下才透明"。归零后皮肤与几何同帧原子切换。
     进入胶囊态用的是 .not-top 里那份 transition（0.3s），渐显效果保留。 */
  transition:
    top 0.3s cubic-bezier(0.22, 1, 0.36, 1),
    transform 0.3s cubic-bezier(0.22, 1, 0.36, 1),
    opacity 0.3s ease,
    border-radius 0.3s cubic-bezier(0.22, 1, 0.36, 1),
    padding 0.3s cubic-bezier(0.22, 1, 0.36, 1),
    margin-inline 0.3s cubic-bezier(0.22, 1, 0.36, 1),
    border-color 0.15s ease,
    background-color 0s,
    box-shadow 0s,
    -webkit-backdrop-filter 0s,
    backdrop-filter 0s;
}

/* hover 上浮阴影仍要有 0.15s 渐显：基类把 box-shadow 时长归 0 只服务胶囊退出，
   悬停进入时目标态是这条规则，故在其上重新声明过渡时长（移出时为瞬隐，阴影仅 5% 透明度） */
.toolbar-content.hoverEnter {
  box-shadow: 0 1px 3px 0 rgba(0, 34, 77, 0.05);
  transition: box-shadow 0.15s ease;
}

/* 阅读页首屏透出布局底色，前景色与主题同步。 */
.toolbar-content.is-reading {
  color: var(--navbar-text);
}

/* 胶囊态：边框 + 背景 + 阴影 + 模糊 + 距顶 16px（对齐原版 top: 1rem）
   高度 44px 定高（在 ragnote 38+2 基础上略放高，与全宽态 60px 过渡更从容），
   flex 子项靠 align-items: center 垂直居中，内部药丸 36px
   背景取主题胶囊色的 86% + 毛玻璃（与头像卡片 popper 同一套 blur(14px) saturate(140%) 质感）：
   ragnote 本身是实底，此处有意保留一点透出，避免白块压在正文上显得死板；
   透明度在用量处 color-mix，不改 --navbar-capsule-bg 本体（该变量还与 popper 共用） */
.toolbar-content.not-top {
  top: 16px;
  height: 44px;
  background-color: color-mix(in srgb, var(--navbar-capsule-bg) 86%, transparent);
  -webkit-backdrop-filter: blur(14px) saturate(140%);
  backdrop-filter: blur(14px) saturate(140%);
  border: 1px solid var(--navbar-capsule-border);
  border-radius: 18px;
  box-shadow: var(--navbar-capsule-shadow);
  padding-inline: 4px;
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

/* 桌面端胶囊态：内容自适应宽度 + 居中（left:0 right:0 + margin auto 平分，max-width 84% 兜底）
   左内衬 14px（站点名贴左缘）；胶囊总长改由 desktop-nav 左内边距（见下）承接，
   配合头像 margin-right 14px，在不缩短胶囊的前提下让头像靠右、站点名靠左 */
@media (min-width: 800px) {
  .toolbar-content.not-top {
    left: 0;
    right: 0;
    width: fit-content;
    max-width: 84%;
    margin-inline: auto;
    padding-left: 14px;
    padding-right: 6px;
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

/* 系统开启“减少透明效果”时回退为实底，不让正文透出导航 */
@media (prefers-reduced-transparency: reduce) {
  .toolbar-content.not-top {
    background-color: var(--navbar-capsule-bg);
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }
}

.toolbar-title {
  margin-left: 16px;
  cursor: pointer;
  font-weight: 700;
  letter-spacing: 1px;
  white-space: nowrap;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.4);
  /* 退出胶囊态（回顶部）与导航皮肤同帧：投影立刻回来、颜色不再滞后，
     避免白字在无投影的渐显期于浅色 banner 上"隐身"。渐隐由 .not-top 侧的 0.3s 负责 */
  transition: text-shadow 0s, color 0s;
}

/* 胶囊态：抹掉 h2 浏览器默认上下边距，避免 44px 定高下垂直居中失真 */
.toolbar-content.not-top .toolbar-title h2 {
  margin-block: 0;
  line-height: 1;
}

/* 胶囊态：白底深字，关闭投影 */
.toolbar-content.is-reading .toolbar-title,
.toolbar-content.not-top .toolbar-title {
  text-shadow: none;
}

/* 进入胶囊态时投影与文字色仍按 0.3s 渐隐（目标态取这里的 transition 配置） */
.toolbar-content.not-top .toolbar-title {
  /* 胶囊态站点名去掉左外边距、贴左缘（基类 margin-left:16px 仅留给顶部态/移动端） */
  margin-left: 0;
  transition: text-shadow 0.3s ease, color 0.3s ease;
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

/* 菜单项间距：6px flex gap（对齐 ragnote header-nav-group），不再用 li margin 双边叠加 */
.scroll-menu {
  margin: 0 19px 0 0;
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 6px;
  padding: 0;
}

.desktop-nav {
  flex: 1;
  display: flex;
  justify-content: flex-end;
}

/* 胶囊态：站点名与首个菜单项之间的间隔（胶囊增量长度的去处）；
   用 padding 而非 margin —— margin 在 flex-basis:0 的伸展项上会被忽略。
   76px：承接站点名 margin-left 归零（-16）与 user-center margin-right 14→8（-6）让出的 22px，保持胶囊总长不变 */
.toolbar-content.not-top .desktop-nav {
  padding-left: 76px;
}

.scroll-menu li {
  list-style: none;
  margin: 0;
  font-size: 17px;
  height: auto;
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
  gap: 4px;
  height: 40px;
  padding: 0 12px;
  border-radius: 999px;
  white-space: nowrap;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.4);
  /* 与导航皮肤同帧切换：退出胶囊态时投影/文字色归 0s；
     background-color 保留 0.2s，hover 药丸的进出渐显不受影响 */
  transition:
    text-shadow 0s,
    color 0s,
    background-color 0.2s ease;
}

/* 胶囊态药丸：36px 高 + 15px 字号（随容器 44px 同步放高）
   左右内边距比全宽态更紧，避免胶囊内视觉松散 */
.toolbar-content.not-top .scroll-menu li .my-menu {
  height: 36px;
  padding: 0 8px;
  gap: 3px;
  font-size: 15px;
  /* 进入胶囊态时投影与文字色 0.3s 渐隐 */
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
  /* 退出胶囊态（回顶部）时深字转白要跟上已归零的皮肤，不能拖 0.3s；
     这里取 0.12s 而非 0s，是为了给 hover 移出留一点余味。
     hover 进入与进入胶囊态的渐显分别由下面两条规则的 0.3s 负责 */
  transition: color 0.12s ease;
}

.scroll-menu li:hover .my-menu span {
  transition: color 0.3s ease;
}

.toolbar-content.is-reading .scroll-menu li .my-menu span,
.toolbar-content.not-top .scroll-menu li .my-menu span {
  color: var(--navbar-text);
}

/* 只在胶囊态声明过渡：进入胶囊时 0.3s 渐显；
   不挂到 is-reading 上，否则阅读页（is-reading 常驻）退出胶囊时
   会命中这条 0.3s 而绕过基类的 0.12s */
.toolbar-content.not-top .scroll-menu li .my-menu span {
  transition: color 0.3s ease;
}

.toolbar-content.is-reading .scroll-menu li:hover .my-menu span,
.toolbar-content.is-reading .scroll-menu li.nav-active .my-menu span,
.toolbar-content.not-top .scroll-menu li.nav-active .my-menu span {
  color: var(--navbar-text-hover);
}

.user-center {
  display: flex;
  align-items: center;
  /* 高度自适应由父级居中：全宽态（60px）与胶囊态（44px）都不撑满 */
  height: auto;
  margin-right: 24px;
}

.login-wrap {
  display: flex;
  align-items: center;
  position: relative;
  height: 100%;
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
  padding-left: 20px;
  /* 胶囊态：仅靠 margin-right 把整个 user-center 容器往右缘平移（不改变容器自身宽度），顶部态保持 24px */
  margin-right: 10px;
}

.user-avatar:hover {
  transform: scale(1.08);
  box-shadow: 0 0 12px 3px color-mix(in srgb, var(--lightGreen) 45%, transparent);
}
</style>
