import {defineStore} from 'pinia'
import {ref} from 'vue'

export const useUiStore = defineStore('ui', () => {
  // 鼠标点击动画开关
  const mouseAnimation = ref(false)

  function toggleMouseAnimation(): void {
    mouseAnimation.value = !mouseAnimation.value
  }

  // 暗黑模式
  const isDark = ref(false)

  function changeColor(): void {
    isDark.value = !isDark.value
    const root = document.querySelector<HTMLElement>(':root')
    if (!root) return
    if (isDark.value) {
      root.style.setProperty('--background', '#272727')
      root.style.setProperty('--fontColor', 'white')
      root.style.setProperty('--borderColor', '#4F4F4F')
      root.style.setProperty('--borderHoverColor', 'black')
      root.style.setProperty('--articleFontColor', '#E4E4E4')
      root.style.setProperty('--articleGreyFontColor', '#D4D4D4')
      root.style.setProperty('--commentContent', '#D4D4D4')
      root.style.setProperty('--favoriteBg', '#1e1e1e')
      // 导航胶囊暗色变量（实底近黑 + 内层药丸，对齐 ragnote）
      root.style.setProperty('--navbar-capsule-bg', '#181818')
      root.style.setProperty('--navbar-capsule-border', 'rgba(255, 255, 255, 0.06)')
      root.style.setProperty('--navbar-capsule-shadow', '0 10px 24px rgba(0, 0, 0, 0.45)')
      root.style.setProperty('--navbar-text', '#e4e4e4')
      root.style.setProperty('--navbar-text-hover', '#ffffff')
      root.style.setProperty('--navbar-hover-pill', 'rgba(255, 255, 255, 0.08)')
      root.style.setProperty('--navbar-active-pill', 'rgba(255, 255, 255, 0.14)')
      // 深色下关闭整页封面染色层（对齐 ragnote：暗色不用封面色铺底）
      root.style.setProperty('--cover-tint-opacity', '0')
      // 深色下顶部全站渐变带改为低调深色，避免亮粉色压在深色导航上
      root.style.setProperty(
        '--gradualBackground',
        'linear-gradient(to right bottom, #34333a, #2b2b30, #262629, #2a2d31)',
      )
    } else {
      root.style.setProperty('--background', 'white')
      root.style.setProperty('--fontColor', 'black')
      root.style.setProperty('--borderColor', 'rgba(0, 0, 0, 0.5)')
      root.style.setProperty('--borderHoverColor', 'rgba(110, 110, 110, 0.4)')
      root.style.setProperty('--articleFontColor', '#1F1F1F')
      root.style.setProperty('--articleGreyFontColor', '#616161')
      root.style.setProperty('--commentContent', '#F7F9FE')
      root.style.setProperty('--favoriteBg', '#f7f9fe')
      // 导航胶囊亮色变量（实底纯白 + 内层药丸，对齐 ragnote）
      root.style.setProperty('--navbar-capsule-bg', '#ffffff')
      root.style.setProperty('--navbar-capsule-border', 'rgba(0, 0, 0, 0.05)')
      root.style.setProperty('--navbar-capsule-shadow', '0 10px 24px rgba(15, 23, 42, 0.08)')
      root.style.setProperty('--navbar-text', '#333333')
      root.style.setProperty('--navbar-text-hover', '#000000')
      root.style.setProperty('--navbar-hover-pill', 'rgba(0, 0, 0, 0.04)')
      root.style.setProperty('--navbar-active-pill', 'rgba(0, 0, 0, 0.07)')
      // 浅色下恢复整页封面染色层强度
      root.style.setProperty('--cover-tint-opacity', '0.28')
      // 浅色下恢复品牌渐变（与 color.css :root 默认值一致）
      root.style.setProperty(
        '--gradualBackground',
        'linear-gradient(to right bottom, #ee7752, #e73c7e, #23a6d5, #23d5ab)',
      )
    }
  }

  // 移动端抽屉开关
  const toolbarDrawer = ref(false)

  function openToolbarDrawer(): void {
    toolbarDrawer.value = true
  }

  function closeToolbarDrawer(): void {
    toolbarDrawer.value = false
  }

  // 登录弹窗开关
  const showAuthModal = ref(false)
  // 路由守卫唤起登录时记录目标页，登录成功后回到该页；弹窗关闭即失效
  const pendingAuthPath = ref<string | null>(null)

  function openAuthModal(target?: string): void {
    pendingAuthPath.value = target ?? null
    showAuthModal.value = true
  }

  function clearPendingAuthPath(): void {
    pendingAuthPath.value = null
  }

  function closeAuthModal(): void {
    showAuthModal.value = false
    pendingAuthPath.value = null
  }

  // 移动端判断（由 resize 事件驱动）
  const mobile = ref(false)

  function setMobile(isMobile: boolean): void {
    mobile.value = isMobile
  }

  // 内容区刷新标识：自增后触发 router-view 重建，仅刷新当前页面
  const contentRefreshKey = ref(0)

  // 刷新进度条标识：仅刷新按钮触发，路由切换不播放
  const contentProgressKey = ref(0)

  function refreshContent(): void {
    contentRefreshKey.value++
    contentProgressKey.value++
  }

  return {
    mouseAnimation,
    toggleMouseAnimation,
    isDark,
    changeColor,
    toolbarDrawer,
    openToolbarDrawer,
    closeToolbarDrawer,
    showAuthModal,
    pendingAuthPath,
    openAuthModal,
    clearPendingAuthPath,
    closeAuthModal,
    mobile,
    setMobile,
    contentRefreshKey,
    contentProgressKey,
    refreshContent,
  }
})
