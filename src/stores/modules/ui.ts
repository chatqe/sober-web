import {computed, watch} from 'vue'
import {defineStore} from 'pinia'
import {ref} from 'vue'
import type {ThemeScope} from '@/router/metaCfg'

/** 用户主题意图：auto 跟随系统；前后台各持一份，互不干扰 */
export type ThemeMode = 'light' | 'dark' | 'auto'

/**
 * 持久化 key 与存储格式是和 index.html 防 FOUC 内联脚本的共享契约：
 * 存的是 { front, admin, hue, wallpaper, sakura } 裸对象 JSON，两侧若改必须同步改。
 */
const THEME_STORAGE_KEY = 'theme#ui'

/** 默认色相：浏览器实测 #268DF7=oklch(0.6417 0.1821 253.5) 像素级一致；整数 hue 会偏色 ±40，故保留小数 */
export const DEFAULT_FRONT_HUE = 253.5

/** 色相量化：钳位 0-360 并按 0.5 步进（不取整） */
function normalizeHue(hue: number): number {
  return Math.min(360, Math.max(0, Math.round(hue * 2) / 2))
}

/** 壁纸模式：横幅/全屏/覆盖透明(磨砂)/纯色（solid=不渲染壁纸层，即现网现状） */
export type WallpaperMode = 'banner' | 'fullscreen' | 'overlay' | 'solid'
export const DEFAULT_WALLPAPER_MODE: WallpaperMode = 'solid'
const WALLPAPER_MODES: readonly WallpaperMode[] = ['banner', 'fullscreen', 'overlay', 'solid']

export interface WallpaperSettings {
  title: boolean      // 首页壁纸标题
  carousel: boolean   // 壁纸轮播
  waves: boolean      // 水波纹动画
  gradient: boolean   // 渐变过渡带
}
export const DEFAULT_WALLPAPER_SETTINGS: WallpaperSettings = { title: true, carousel: false, waves: true, gradient: true }

function normalizeWallpaperMode(raw: unknown): WallpaperMode {
  return WALLPAPER_MODES.includes(raw as WallpaperMode) ? (raw as WallpaperMode) : DEFAULT_WALLPAPER_MODE
}

/** 逐键容错：非 boolean 的脏值回退默认（wallpaper 子对象扁平：{mode,title,carousel,waves,gradient}） */
function normalizeWallpaperSettings(raw: unknown): WallpaperSettings {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  return {
    title: typeof o.title === 'boolean' ? o.title : DEFAULT_WALLPAPER_SETTINGS.title,
    carousel: typeof o.carousel === 'boolean' ? o.carousel : DEFAULT_WALLPAPER_SETTINGS.carousel,
    waves: typeof o.waves === 'boolean' ? o.waves : DEFAULT_WALLPAPER_SETTINGS.waves,
    gradient: typeof o.gradient === 'boolean' ? o.gradient : DEFAULT_WALLPAPER_SETTINGS.gradient,
  }
}

/** theme#ui 存储层完整状态（序列化对的输入/输出契约） */
export interface ThemePersistedState {
  themeModes: Record<ThemeScope, ThemeMode>
  frontHue: number
  wallpaperMode: WallpaperMode
  wallpaperSettings: WallpaperSettings
  sakuraEnabled: boolean
}

/** theme#ui 序列化/反序列化是与 index.html 防 FOUC 脚本的共享契约，导出供单测 */
export function serializeThemeState(state: ThemePersistedState): string {
  return JSON.stringify({
    front: state.themeModes.front,
    admin: state.themeModes.admin,
    hue: state.frontHue,
    wallpaper: { mode: state.wallpaperMode, ...state.wallpaperSettings },
    sakura: state.sakuraEnabled,
  })
}

export function deserializeThemeState(raw: string): ThemePersistedState {
  const fallback: ThemePersistedState = {
    themeModes: { front: 'auto', admin: 'auto' },
    frontHue: DEFAULT_FRONT_HUE,
    wallpaperMode: DEFAULT_WALLPAPER_MODE,
    wallpaperSettings: { ...DEFAULT_WALLPAPER_SETTINGS },
    sakuraEnabled: false,
  }
  try {
    const v = JSON.parse(raw) as { hue?: unknown; wallpaper?: unknown; sakura?: unknown } & Partial<Record<ThemeScope, ThemeMode>>
    const hue = typeof v.hue === 'number' && Number.isFinite(v.hue) ? normalizeHue(v.hue) : DEFAULT_FRONT_HUE
    const wp = (v.wallpaper && typeof v.wallpaper === 'object' ? v.wallpaper : {}) as { mode?: unknown }
    return {
      themeModes: { front: v.front ?? 'auto', admin: v.admin ?? 'auto' },
      frontHue: hue,
      wallpaperMode: normalizeWallpaperMode(wp.mode),
      wallpaperSettings: normalizeWallpaperSettings(v.wallpaper),
      sakuraEnabled: typeof v.sakura === 'boolean' ? v.sakura : false,
    }
  } catch {
    return fallback
  }
}

export const useUiStore = defineStore('ui', () => {
  // 鼠标点击动画开关
  const mouseAnimation = ref(false)

  function toggleMouseAnimation(): void {
    mouseAnimation.value = !mouseAnimation.value
  }

  // ========== 主题系统（html[data-theme] 单一载体，颜色对位在 color.css 双套变量声明） ==========

  const themeModes = ref<Record<ThemeScope, ThemeMode>>({front: 'auto', admin: 'auto'})

  // 系统深色信号：全局单例监听，前后台的 auto 模式共同消费
  // 防御探测：jsdom 等环境可能无 matchMedia，缺失时 systemDark 恒 false（auto 解析为浅色）
  const canListenSystem = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
  const systemDark = ref(canListenSystem ? window.matchMedia('(prefers-color-scheme: dark)').matches : false)
  if (canListenSystem) {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onSystemChange = (e: MediaQueryListEvent): void => { systemDark.value = e.matches }
    // 现代 API 为主，旧 addListener 回退（jsdom 等只实现了旧接口），两皆无则仅依赖初值
    if (typeof mq.addEventListener === 'function') mq.addEventListener('change', onSystemChange)
    else if (typeof mq.addListener === 'function') mq.addListener(onSystemChange)
  }

  // store 创建时机可能早于 router 注册（main.ts），不能依赖 useRoute 注入上下文，
  // 当前域由 router.afterEach 显式写入；初值按 URL 同步判定，后台首屏不会错判成前台域
  const currentScope = ref<ThemeScope>(/^\/admin(\/|$)/.test(location.pathname) ? 'admin' : 'front')

  /** 路由切换时更新主题作用域（仅限主题状态机消费） */
  function setActiveScope(scope: ThemeScope): void {
    currentScope.value = scope
  }

  /** 当前主题作用域：后台路由（meta.scope='admin'）用后台独立状态 */
  const activeScope = computed<ThemeScope>(() => currentScope.value)

  /** 把用户意图解析为实际生效值 */
  function resolveDark(mode: ThemeMode): boolean {
    return mode === 'dark' || (mode === 'auto' && systemDark.value)
  }

  /** 当前域的生效值：驱动 html[data-theme]，也供模板消费 */
  const isDark = computed(() => resolveDark(themeModes.value[activeScope.value]))

  /** 指定域的生效值：前台内容组件（如 MdPreview）用它取自身域主题，与弹层载体解耦 */
  function isDarkFor(scope: ThemeScope): boolean {
    return resolveDark(themeModes.value[scope])
  }

  /**
   * 主题唯一写 DOM 出口：data-theme（自有变量载体）与 .dark（Element Plus 暗色载体）
   * 必须同帧写入，否则 Teleport 弹层会出现半深半浅中间态；除此之外任何代码不得直改主题变量。
   */
  function applyTheme(dark: boolean): void {
    const e = document.documentElement
    e.dataset.theme = dark ? 'dark' : 'light'
    e.classList.toggle('dark', dark)
  }

  watch(isDark, (v) => { applyTheme(v) }, {immediate: true})

  /**
   * 前台快捷切换（兼容旧 changeColor 调用方）：light ↔ dark 互切，
   * 处于 auto 时按当前生效值取反；只写回当前域，另一域状态不受影响。
   */
  function changeColor(): void {
    const scope = activeScope.value
    themeModes.value[scope] = isDark.value ? 'light' : 'dark'
  }

  /** 三态循环（供后续开关升级）：light → dark → auto → light */
  function cycleThemeMode(): void {
    cycleScopeMode(activeScope.value)
  }

  /** 按域三态循环：后台开关显式操作 admin 域，不依赖当前解析域，避免跨域误写 */
  function cycleScopeMode(scope: ThemeScope): void {
    const order: ThemeMode[] = ['light', 'dark', 'auto']
    const cur = themeModes.value[scope]
    themeModes.value[scope] = order[(order.indexOf(cur) + 1) % order.length]
  }

  // ========== 主题调色盘（仅前台域；--hue 唯一 DOM 写出口，规则同 applyTheme） ==========
  const frontHue = ref<number>(DEFAULT_FRONT_HUE)

  function applyHue(hue: number): void {
    document.documentElement.style.setProperty('--hue', String(hue))
  }

  /** 用户/面板写入色相：按 0.5 量化并钳位 0-360 */
  function setFrontHue(hue: number): void {
    frontHue.value = normalizeHue(hue)
  }

  // flush:sync 保证 DOM 写入与状态同帧（也令单测无需 nextTick）
  watch(frontHue, (v) => { applyHue(v) }, { immediate: true, flush: 'sync' })

  // ========== 壁纸与特效（仅前台域；data-wallpaper-mode 唯一 DOM 写出口，规则同 applyHue） ==========
  const wallpaperMode = ref<WallpaperMode>(DEFAULT_WALLPAPER_MODE)
  const wallpaperSettings = ref<WallpaperSettings>({ ...DEFAULT_WALLPAPER_SETTINGS })
  const sakuraEnabled = ref(false)

  /** 全屏壁纸首页的会话级临时视图标记（不进 persist 契约）：
   * 下滑手势置 true 后按横幅视图渲染（设置仍为 fullscreen），回顶部上滑/点设置即复位 */
  const fullscreenAsBanner = ref(false)

  /** 渲染层唯一取模入口：临时视图时 fullscreen 解析为 banner，其余模式原样 */
  const effectiveWallpaperMode = computed<WallpaperMode>(() =>
    wallpaperMode.value === 'fullscreen' && fullscreenAsBanner.value ? 'banner' : wallpaperMode.value)

  function setFullscreenAsBanner(v: boolean): void {
    fullscreenAsBanner.value = v
  }

  function applyWallpaper(mode: WallpaperMode): void {
    document.documentElement.dataset.wallpaperMode = mode
  }

  function setWallpaperMode(mode: WallpaperMode): void {
    if (!WALLPAPER_MODES.includes(mode)) return
    // 显式改设置即退出临时横幅视图，避免设置与视图两套态打架
    fullscreenAsBanner.value = false
    wallpaperMode.value = mode
  }

  /** 新对象整体替换 settings：深层开关变更对 persist 与模板同时可见 */
  function setWallpaperSetting(key: keyof WallpaperSettings, value: boolean): void {
    wallpaperSettings.value = { ...wallpaperSettings.value, [key]: value }
  }

  function setSakuraEnabled(v: boolean): void {
    sakuraEnabled.value = v
  }

  watch(effectiveWallpaperMode, (v) => { applyWallpaper(v) }, { immediate: true, flush: 'sync' })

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
    themeModes,
    frontHue,
    setFrontHue,
    wallpaperMode,
    effectiveWallpaperMode,
    fullscreenAsBanner,
    setFullscreenAsBanner,
    wallpaperSettings,
    sakuraEnabled,
    setWallpaperMode,
    setWallpaperSetting,
    setSakuraEnabled,
    isDark,
    isDarkFor,
    changeColor,
    cycleThemeMode,
    cycleScopeMode,
    setActiveScope,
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
  } }, {
    // 只持久化两域用户意图、色相与壁纸/樱花；存储格式契约见 THEME_STORAGE_KEY 注释
    persist: {
      key: THEME_STORAGE_KEY,
      serializer: {
        serialize: serializeThemeState,
        deserialize: deserializeThemeState,
      },
    },
  })
