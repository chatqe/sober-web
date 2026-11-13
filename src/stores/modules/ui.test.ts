import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { DEFAULT_FRONT_HUE, DEFAULT_WALLPAPER_MODE, DEFAULT_WALLPAPER_SETTINGS, deserializeThemeState, serializeThemeState, useUiStore } from './ui'

describe('主题引擎 - 按域三态循环', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('缺省意图：前台与后台均跟随系统', () => {
    const ui = useUiStore()
    expect(ui.themeModes.front).toBe('auto')
    expect(ui.themeModes.admin).toBe('auto')
  })

  it('cycleScopeMode 按 light → dark → auto 循环', () => {
    const ui = useUiStore()
    ui.cycleScopeMode('admin')
    expect(ui.themeModes.admin).toBe('light')
    ui.cycleScopeMode('admin')
    expect(ui.themeModes.admin).toBe('dark')
    ui.cycleScopeMode('admin')
    expect(ui.themeModes.admin).toBe('auto')
  })

  it('循环 admin 域不污染 front 域意图', () => {
    const ui = useUiStore()
    ui.cycleScopeMode('admin')
    ui.cycleScopeMode('admin')
    expect(ui.themeModes.admin).toBe('dark')
    expect(ui.themeModes.front).toBe('auto')
  })

  it('isDarkFor 独立解析各域：显式 dark/light 不受系统信号影响', () => {
    const ui = useUiStore()
    ui.themeModes.admin = 'dark'
    ui.themeModes.front = 'light'
    expect(ui.isDarkFor('admin')).toBe(true)
    expect(ui.isDarkFor('front')).toBe(false)
  })

  it('cycleThemeMode 作用于当前生效域', () => {
    const ui = useUiStore()
    ui.setActiveScope('admin')
    ui.cycleThemeMode()
    expect(ui.themeModes.admin).toBe('light')
    expect(ui.themeModes.front).toBe('auto')
  })
})

describe('调色盘 - frontHue 状态与 DOM 写出口', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    document.documentElement.style.removeProperty('--hue')
  })

  it('默认色相 253.5 且 store 创建即写入 --hue', () => {
    const ui = useUiStore()
    expect(ui.frontHue).toBe(DEFAULT_FRONT_HUE)
    expect(document.documentElement.style.getPropertyValue('--hue')).toBe('253.5')
  })

  it('setFrontHue 按 0.5 量化并钳位 0-360 同帧写 DOM', () => {
    const ui = useUiStore()
    ui.setFrontHue(400)
    expect(ui.frontHue).toBe(360)
    ui.setFrontHue(-10)
    expect(ui.frontHue).toBe(0)
    ui.setFrontHue(123.7)
    expect(ui.frontHue).toBe(123.5)
    expect(document.documentElement.style.getPropertyValue('--hue')).toBe('123.5')
  })
})

describe('调色盘 - theme#ui 持久化契约（与 index.html 共享）', () => {
  it('序列化输出 {front,admin,hue,wallpaper,sakura} 裸对象', () => {
    const raw = serializeThemeState({
      themeModes: { front: 'dark', admin: 'auto' },
      frontHue: 120,
      wallpaperMode: 'solid',
      wallpaperSettings: { ...DEFAULT_WALLPAPER_SETTINGS },
      sakuraEnabled: false,
    })
    expect(JSON.parse(raw)).toEqual({
      front: 'dark', admin: 'auto', hue: 120,
      wallpaper: { mode: 'solid', title: true, carousel: false, waves: true, gradient: true },
      sakura: false,
    })
  })

  it('反序列化：hue 缺失回退默认；越界取整钳位；类型脏回退默认', () => {
    expect(deserializeThemeState('{"front":"dark"}').frontHue).toBe(DEFAULT_FRONT_HUE)
    expect(deserializeThemeState('{"hue":999}').frontHue).toBe(360)
    expect(deserializeThemeState('{"hue":"abc"}').frontHue).toBe(DEFAULT_FRONT_HUE)
  })

  it('脏 JSON 整体回退默认意图', () => {
    const s = deserializeThemeState('not-json')
    expect(s.themeModes).toEqual({ front: 'auto', admin: 'auto' })
    expect(s.frontHue).toBe(DEFAULT_FRONT_HUE)
  })
})

describe('壁纸与樱花状态', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    document.documentElement.removeAttribute('data-wallpaper-mode')
  })

  it('默认 solid 且 DOM 属性首帧写入', () => {
    const ui = useUiStore()
    expect(ui.wallpaperMode).toBe(DEFAULT_WALLPAPER_MODE)
    expect(ui.wallpaperSettings).toEqual(DEFAULT_WALLPAPER_SETTINGS)
    expect(ui.sakuraEnabled).toBe(false)
    expect(document.documentElement.dataset.wallpaperMode).toBe('solid')
  })

  it('setWallpaperMode 更新状态并同步 DOM；非法值忽略', () => {
    const ui = useUiStore()
    ui.setWallpaperMode('fullscreen')
    expect(ui.wallpaperMode).toBe('fullscreen')
    expect(document.documentElement.dataset.wallpaperMode).toBe('fullscreen')
    ui.setWallpaperMode('bogus' as never)
    expect(ui.wallpaperMode).toBe('fullscreen')
  })

  it('setWallpaperSetting 单键更新不影响其他键', () => {
    const ui = useUiStore()
    ui.setWallpaperSetting('carousel', true)
    expect(ui.wallpaperSettings).toEqual({ title: true, carousel: true, waves: true, gradient: true })
  })
})

describe('theme#ui 契约扩展（壁纸/樱花）', () => {
  const full = {
    themeModes: { front: 'light' as const, admin: 'auto' as const },
    frontHue: 300,
    wallpaperMode: 'banner' as const,
    wallpaperSettings: { title: false, carousel: true, waves: true, gradient: false },
    sakuraEnabled: true,
  }

  it('序列化含 wallpaper/sakura 且往返一致', () => {
    const raw = serializeThemeState(full)
    expect(JSON.parse(raw)).toEqual({
      front: 'light', admin: 'auto', hue: 300,
      wallpaper: { mode: 'banner', title: false, carousel: true, waves: true, gradient: false },
      sakura: true,
    })
    const got = deserializeThemeState(raw)
    expect(got.wallpaperMode).toBe('banner')
    expect(got.wallpaperSettings).toEqual({ title: false, carousel: true, waves: true, gradient: false })
    expect(got.sakuraEnabled).toBe(true)
  })

  it('旧格式（无 wallpaper/sakura）回退默认', () => {
    const got = deserializeThemeState(JSON.stringify({ front: 'dark', admin: 'auto', hue: 120 }))
    expect(got.wallpaperMode).toBe('solid')
    expect(got.wallpaperSettings).toEqual(DEFAULT_WALLPAPER_SETTINGS)
    expect(got.sakuraEnabled).toBe(false)
  })

  it('脏值逐项回退：非法 mode/子对象/布尔', () => {
    const got = deserializeThemeState(JSON.stringify({
      wallpaper: { mode: 'xxx', title: 'yes', carousel: 1 }, sakura: 'on',
    }))
    expect(got.wallpaperMode).toBe('solid')
    expect(got.wallpaperSettings.title).toBe(true)
    expect(got.wallpaperSettings.carousel).toBe(false)
    expect(got.sakuraEnabled).toBe(false)
  })
})

describe('全屏壁纸临时视图 - effectiveWallpaperMode（会话级，不持久化）', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('默认 effective 等于持久化模式，临时标记初值 false', () => {
    const ui = useUiStore()
    ui.setWallpaperMode('fullscreen')
    expect(ui.fullscreenAsBanner).toBe(false)
    expect(ui.effectiveWallpaperMode).toBe('fullscreen')
  })

  it('临时标记仅在 fullscreen 下生效：effective=banner，设置值不变', () => {
    const ui = useUiStore()
    ui.setWallpaperMode('fullscreen')
    ui.setFullscreenAsBanner(true)
    expect(ui.effectiveWallpaperMode).toBe('banner')
    expect(ui.wallpaperMode).toBe('fullscreen')
  })

  it('非 fullscreen 模式下临时标记无效化：effective 仍为设置值', () => {
    const ui = useUiStore()
    ui.setFullscreenAsBanner(true)
    ui.setWallpaperMode('solid')
    expect(ui.effectiveWallpaperMode).toBe('solid')
  })

  it('setWallpaperMode 切换设置时重置临时视图', () => {
    const ui = useUiStore()
    ui.setWallpaperMode('fullscreen')
    ui.setFullscreenAsBanner(true)
    ui.setWallpaperMode('overlay')
    expect(ui.fullscreenAsBanner).toBe(false)
    expect(ui.effectiveWallpaperMode).toBe('overlay')
  })

  it('DOM 写出口跟随 effective：临时视图时 data-wallpaper-mode=banner', () => {
    const ui = useUiStore()
    ui.setWallpaperMode('fullscreen')
    expect(document.documentElement.dataset.wallpaperMode).toBe('fullscreen')
    ui.setFullscreenAsBanner(true)
    expect(document.documentElement.dataset.wallpaperMode).toBe('banner')
    ui.setFullscreenAsBanner(false)
    expect(document.documentElement.dataset.wallpaperMode).toBe('fullscreen')
  })
})
