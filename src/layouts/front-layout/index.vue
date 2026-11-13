<template>
  <div class="index-container">
    <!-- 全局壁纸层：solid 模式不渲染任何内容，与现网背景机制零冲突 -->
    <WallpaperLayer />
    <!-- 樱花飘落特效：仅在开关打开时挂载，卸载即停 rAF -->
    <SakuraEffect v-if="uiStore.sakuraEnabled" />
    <div class="front-page-surface"
         :data-surface="frontSurface"
         :class="{ 'is-nav-scrolled': navScrolled }">
      <!-- 导航栏 -->
      <NavBar :surface="frontSurface" :not-top="navScrolled" />

      <div id="main-container">
        <router-view :key="`${authStore.web.generation}-${authStore.web.status === 'verified'}`"></router-view>
      </div>
    </div>

    <!-- fullscreen 沉浸式壁纸：隐藏页脚与内容容器，仅壁纸+标题（用户重定义语义）；临时横幅视图下恢复 -->
    <MyFooter v-if="uiStore.effectiveWallpaperMode !== 'fullscreen'" v-bind="footerCfg" />

    <!-- 浮动工具按钮 -->
    <FloatingTools :show="toolButton" @click="toTop" />

    <!-- 图片预览 -->
    <div id="outerImg">
      <div id="innerImg" style="position:absolute">
        <img id="bigImg" src="" />
      </div>
    </div>

    <!-- 手机端抽屉导航 -->
    <el-drawer v-model="uiStore.toolbarDrawer"
               :show-close="false"
               size="65%"
               class="toolbarDrawer"
               title="欢迎光临"
               direction="ltr">
      <div>
        <ul class="small-menu">
          <li @click="navigate({ path: '/' })">
            <div>🏡 <span>首页</span></div>
          </li>
          <li @click="navigate({ path: '/moment' })">
            <div>🏖️ <span>随笔</span></div>
          </li>
          <li>
            <div>📒 <span>记录</span></div>
            <div>
              <div class="sortMenu" @click="navigate({ path: '/collection' })">分类</div>
              <div class="sortMenu" @click="navigate({ path: '/tags' })">标签</div>
              <div class="sortMenu" @click="navigate({ path: '/timeline' })">归档</div>
            </div>
          </li>
          <li @click="navigate({ path: '/love' })">
            <div>❤️‍🔥 <span>小窝</span></div>
          </li>
          <li>
            <div>🧰 <span>百宝箱</span></div>
            <div>
              <div class="sortMenu" @click="navigate({ name: 'favMusic' })">🎧︎ 音乐</div>
              <div class="sortMenu" @click="navigate({ name: 'favCollect' })">收藏夹</div>
              <button v-if="authStore.webIsBoss" class="sortMenu learning-menu" type="button" @click="navigate({ path: '/learning' })">每日单词</button>
              <div class="sortMenu" @click="navigate({ name: 'favFriend' })">💃 友链</div>
            </div>
          </li>
          <li @click="navigate({ path: '/danmaku' })">
            <div>📪 <span>弹幕</span></div>
          </li>
          <li @click="navigate({ path: '/message' })">
            <div>💬 <span>留言</span></div>
          </li>
          <li @click="navigate({ path: '/about' })">
            <div>📖 <span>关于</span></div>
          </li>
          <li v-if="adminLogin" @click="goAdmin({ path: '/admin' })">
            <div>💻️ <span>后台</span></div>
          </li>
          <template v-if="$common.isEmpty(userStore.currentUser)">
            <li @click="openLogin">
              <div>
                <el-icon style="margin-right: 8px; vertical-align: -2px;"><User /></el-icon>
                <span>&nbsp; 登录</span>
              </div>
            </li>
          </template>
          <template v-else>
            <li @click="navigate({ path: '/user' })">
              <div>
                <el-icon style="margin-right: 8px; vertical-align: -2px;"><User /></el-icon>
                <span>&nbsp;个人中心</span>
              </div>
            </li>
            <li @click="handleLogout()">
              <div>
                <el-icon style="margin-right: 8px; vertical-align: -2px;"><SwitchButton /></el-icon>
                <span>&nbsp;退出</span>
              </div>
            </li>
          </template>
        </ul>
      </div>
    </el-drawer>

    <!-- 登录/注册弹窗 -->
    <AuthModal v-model="uiStore.showAuthModal" />
  </div>
</template>

<script setup lang="ts">
import { computed, inject, nextTick, onMounted, onUnmounted, provide, ref, watch } from 'vue'
import type { Ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { RouteLocationNormalizedLoaded, RouteLocationRaw } from 'vue-router'
import { ElMessage } from 'element-plus'
import { SwitchButton, User } from '@element-plus/icons-vue'
import { useUiStore } from '@/stores/modules/ui'
import { useAuthStore, useSortInfoStore, useSysConfigStore, useScrollStore, useUserStore, useWebInfoStore } from '@/stores'
import { authApi, systemApi, webApi } from '@/api'
import MyFooter from './components/MyFooter.vue'
import { resolveFrontSurface, routeMeta } from '@/router/metaCfg'
import AuthModal from '@/components/business/auth/AuthModal.vue'
import NavBar from './components/NavBar.vue'
import FloatingTools from './components/FloatingTools.vue'
import WallpaperLayer from './components/WallpaperLayer.vue'
import SakuraEffect from './components/SakuraEffect.vue'
import type { CommonUtils } from '@/types'

const route: RouteLocationNormalizedLoaded = useRoute()
const router = useRouter()
const $common: CommonUtils = inject('$common')!

const uiStore = useUiStore()
const authStore = useAuthStore()
const userStore = useUserStore()
const webInfoStore = useWebInfoStore()
const sysConfigStore = useSysConfigStore()
const sortInfoStore = useSortInfoStore()
const scrollStore = useScrollStore()

const currBgImg: Ref<string> = ref('')

// 高级灰渐变随机选取：整页兜底背景与首页顶部渐变带共用同一组色（深浅主题通用）。
// 选取点放在布局层，经 provide 下发给 NavBar，避免两处各自随机导致颜色不一致。
const GREY_GRADIENT_COUNT = 10
const pickGreyGradient = () => `var(--grey-gradient-${1 + Math.floor(Math.random() * GREY_GRADIENT_COUNT)})`
const greyGradient = ref(pickGreyGradient())
provide('greyGradient', greyGradient)
// 每次路由变化重新随机一组（前台布局内切页即刷新）
watch(() => route.path, () => {
  greyGradient.value = pickGreyGradient()
})

const adminLogin = computed(() => authStore.webCanManage)
const frontSurface = computed(() => resolveFrontSurface(route.matched))
const navScrolled = computed(() => scrollStore.scrollY > 20)

// 回顶按钮：自顶部滚动超过阈值即显示，配合滚动方向决定展示百分比或箭头
const toolButton = computed(() => scrollStore.scrollY > 200)

const footerCfg = computed(() => {
  for (let i = route.matched.length - 1; i >= 0; i--) {
    const key = route.matched[i].name
    if (key && typeof key === 'string' && routeMeta[key]) {
      const { mask, visible, cover } = routeMeta[key]
      return { mask, visible, cover }
    }
  }
  return undefined
})

onMounted(async () => {
  await getWebInfo()
  getBgImg()
  getSortInfo()
  getSysConfig()
  uiStore.setMobile(window.innerWidth < 1100)
  scrollStore.init()
  window.addEventListener('resize', handleResize)
  // 全屏壁纸首页下滑/上滑手势（passive，不阻正常滚动）
  window.addEventListener('wheel', onGestureWheel, { passive: true })
  window.addEventListener('touchstart', onTouchStart, { passive: true })
  window.addEventListener('touchend', onTouchEnd, { passive: true })
  if (uiStore.mouseAnimation) applyMouseAnimation(true)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  window.removeEventListener('wheel', onGestureWheel)
  window.removeEventListener('touchstart', onTouchStart)
  window.removeEventListener('touchend', onTouchEnd)
  scrollStore.destroy()
  mouseEffectDestroy?.()
  mouseEffectDestroy = null
})

// 路由切换后页面高度变化，重算 scrollHeight
watch(
  () => route.fullPath,
  () => {
    nextTick(() => scrollStore.measure())
  },
)

watch(() => uiStore.mouseAnimation, (val) => {
  applyMouseAnimation(val)
})

// 壁纸模式（含全屏首页临时横幅视图）切换时重判站点背景图是否参与渲染
watch(() => uiStore.effectiveWallpaperMode, () => {
  getBgImg()
})

// ========== 全屏壁纸首页手势：下滑→动画过渡到横幅临时视图；横幅视图滚到顶部再上滑→回沉浸态 ==========
// 会话级视图切换（ui.setFullscreenAsBanner），不改持久化设置；刷新后回到全屏
const GESTURE_WHEEL = 100   // 滚轮累计阈值（px）
const GESTURE_SWIPE = 60    // 触摸滑动阈值（px）
const GESTURE_LOCK_MS = 950 // 覆盖过渡动画期，防反复横跳
let gestureAccum = 0
let gestureLockUntil = 0
let touchStartY = 0

// 仅前台首页且设置为全屏壁纸时生效
function gestureContext(): { immersive: boolean; tempBanner: boolean } {
  const home = route.path === '/'
  const on = home && uiStore.wallpaperMode === 'fullscreen'
  return { immersive: on && !uiStore.fullscreenAsBanner, tempBanner: on && uiStore.fullscreenAsBanner }
}

function gestureSwitch(toBanner: boolean): void {
  uiStore.setFullscreenAsBanner(toBanner)
  gestureAccum = 0
  gestureLockUntil = Date.now() + GESTURE_LOCK_MS
}

const onGestureWheel = (e: WheelEvent): void => {
  const { immersive, tempBanner } = gestureContext()
  if (!immersive && !tempBanner) return
  if (Date.now() < gestureLockUntil) return
  if (immersive && e.deltaY > 0) {
    gestureAccum += e.deltaY
    if (gestureAccum >= GESTURE_WHEEL) gestureSwitch(true)
  } else if (tempBanner && e.deltaY < 0 && window.scrollY <= 0) {
    gestureAccum += e.deltaY
    if (gestureAccum <= -GESTURE_WHEEL) gestureSwitch(false)
  } else {
    gestureAccum = 0
  }
}

const onTouchStart = (e: TouchEvent): void => {
  touchStartY = e.touches[0]?.clientY ?? 0
}

const onTouchEnd = (e: TouchEvent): void => {
  const { immersive, tempBanner } = gestureContext()
  if ((!immersive && !tempBanner) || Date.now() < gestureLockUntil) return
  const endY = e.changedTouches[0]?.clientY ?? touchStartY
  const dy = touchStartY - endY // 正=上滑（内容下移）
  if (immersive && dy > GESTURE_SWIPE) gestureSwitch(true)
  else if (tempBanner && dy < -GESTURE_SWIPE && window.scrollY <= 0) gestureSwitch(false)
}

// 鼠标点击特效（从 live2d.js 的 mouseAnimation 迁移而来）销毁句柄：
// 开启时挂载 document 点击监听，关闭时移除监听并回收，避免重复叠加
let mouseEffectDestroy: (() => void) | null = null

async function applyMouseAnimation(on: boolean): Promise<void> {
  if (on) {
    if (!mouseEffectDestroy) {
      const m = await import('../../utils/mouseClickEffect.js')
      mouseEffectDestroy = (typeof m.default === 'function' ? m.default() : null) ?? null
    }
  } else {
    mouseEffectDestroy?.()
    mouseEffectDestroy = null
  }
}

function getBgImg(): void {
  // 全屏/覆盖透明壁纸接管整页背景，站点配置图停写避免叠图
  if (uiStore.effectiveWallpaperMode === 'fullscreen' || uiStore.effectiveWallpaperMode === 'overlay') {
    currBgImg.value = ''
    return
  }
  const covers: string[] = webInfoStore.webInfo?.randomCover?.length
    ? webInfoStore.webInfo.randomCover
    : webInfoStore.webInfo?.backgroundImage
      ? [webInfoStore.webInfo.backgroundImage]
      : []
  if (covers.length) {
    currBgImg.value = `url(${covers[Math.floor(Math.random() * covers.length)]})`
  }
}

function handleResize(): void {
  uiStore.setMobile(window.innerWidth < 1100)
}

function navigate(to: RouteLocationRaw): void {
  router.push(to)
  uiStore.closeToolbarDrawer()
}

// 登录入口与 NavBar 保持一致：唤起统一登录弹窗，不再跳到带登录卡的 /user
function openLogin(): void {
  uiStore.openAuthModal()
  uiStore.closeToolbarDrawer()
}

async function handleLogout(): Promise<void> {
  try {
    await authApi.logout('web')
    if (!authStore.userToken) {
      ElMessage.success('退出成功')
      // 与 NavBar 同口径：默认留在当前页，仅登录态专属页回首页
      if (route.meta?.requiresWebAuth) await router.push({ path: '/' })
    }
    uiStore.closeToolbarDrawer()
  } catch (error: any) {
    console.error('[logout error]', error)
    ElMessage.error(error?.message || '退出失败')
  }
}

function goAdmin(data: { path: string }): void {
  if (authStore.webCanManage) window.open(`${window.location.origin}${data.path}`, '_blank', 'noopener')
}

function toTop(): void {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

async function getWebInfo(): Promise<void> {
  try {
    const res = await webApi.getWebInfo()
    if (res && !$common.isEmpty(res)) {
      webInfoStore.loadWebInfo(res as any)
      localStorage.setItem('defaultStoreType', res.defaultStoreType || '')
    }
  } catch (error: any) {
    console.error('[getWebInfo error]', error)
    ElMessage.error(error?.message || '获取网站信息失败')
  }
}

async function getSysConfig(): Promise<void> {
  try {
    const res = await systemApi.getSysConfig()
    if (res && !$common.isEmpty(res)) {
      sysConfigStore.loadSysConfig(res as any)
    }
  } catch (error: any) {
    console.error('[getSysConfig error]', error)
    ElMessage.error(error?.message || '获取系统配置失败')
  }
}

async function getSortInfo(): Promise<void> {
  try {
    await sortInfoStore.loadCategories()
    await sortInfoStore.loadListNavBar()
  } catch (error: any) {
    console.error('[getSortInfo error]', error)
    ElMessage.error(error?.message || '获取分类信息失败')
  }
}
</script>

<style scoped>
.learning-menu {
  display: block;
  background: transparent;
  border: 0;
  color: inherit;
  font: inherit;
  cursor: pointer;
  min-height: 44px;
}

#main-container {
  padding-top: var(--front-nav-height);
}

/* 阅读底层不参与页面动画，加载和入场期间也不会露出全局图片。 */
.front-page-surface[data-surface='reading'] {
  min-height: 100vh;
  min-height: 100svh;
  background: var(--background);
}

/* 首屏导航保持透明，由布局背板隔开正文光晕；胶囊态不保留全宽横条。 */
.front-page-surface[data-surface='reading']:not(.is-nav-scrolled)::before {
  content: '';
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: var(--front-nav-height);
  background: var(--background);
  z-index: 99;
  pointer-events: none;
}

.index-container {
  --front-nav-height: 60px;
  min-height: 100vh;
  background-image: v-bind(currBgImg);
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
  background-attachment: fixed;
  background-blend-mode: overlay;
}

/* 兜底层：随机背景图加载失败时露出高级灰渐变（与首页顶部渐变带同源随机，
   不再用亮粉 --gradualBackground；该变量仍由首页 banner/个人中心封面兜底消费） */
.index-container::before {
  content: '';
  position: fixed;
  inset: 0;
  z-index: -1;
  background: v-bind(greyGradient);
  background-blend-mode: overlay;
}

/* 手机端抽屉导航样式在 @/assets/css/index.css 全局定义：
   el-drawer 会 teleport 到 body，scoped 样式无法命中，历史上写在这里属于死代码 */

#outerImg {
  position: fixed;
  top: 0;
  left: 0;
  background: rgba(0, 0, 0, 0.6);
  z-index: 10;
  width: 100%;
  height: 100%;
  display: none;
}
</style>
