import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useUiStore } from './ui'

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
