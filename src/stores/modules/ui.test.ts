import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { DEFAULT_FRONT_HUE, deserializeThemeState, serializeThemeState, useUiStore } from './ui'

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
  it('序列化输出 {front,admin,hue} 裸对象', () => {
    const raw = serializeThemeState({ themeModes: { front: 'dark', admin: 'auto' }, frontHue: 120 })
    expect(JSON.parse(raw)).toEqual({ front: 'dark', admin: 'auto', hue: 120 })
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
