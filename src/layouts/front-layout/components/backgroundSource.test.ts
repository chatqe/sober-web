import { describe, expect, it } from 'vitest'
import { normalizeBackgroundSource, resolveBackground } from './backgroundSource'
import { DESKTOP_WALLPAPERS, MOBILE_WALLPAPERS } from './wallpapers'

const at = (i: number) => () => i
const base = { randomCover: [] as string[], backgroundImage: '', isDesktop: true }

describe('normalizeBackgroundSource', () => {
  it('合法值原样返回', () => {
    for (const s of ['builtin', 'randomCover', 'single', 'gradient'] as const) {
      expect(normalizeBackgroundSource(s)).toBe(s)
    }
  })
  it('非法/缺失回退 builtin', () => {
    expect(normalizeBackgroundSource(undefined)).toBe('builtin')
    expect(normalizeBackgroundSource('nonsense')).toBe('builtin')
    expect(normalizeBackgroundSource(42)).toBe('builtin')
  })
})

describe('resolveBackground', () => {
  it('壁纸模式（banner/fullscreen/overlay）恒取壁纸池图，不受后台来源影响（规格 §4.1）', () => {
    for (const mode of ['banner', 'fullscreen', 'overlay'] as const) {
      for (const source of ['builtin', 'randomCover', 'single', 'gradient']) {
        expect(resolveBackground({ ...base, mode, source, pick: at(2) }))
          .toEqual({ kind: 'image', src: DESKTOP_WALLPAPERS[2] })
      }
    }
  })
  it('solid+builtin → 壁纸池随机一；移动端断点用竖版图组', () => {
    expect(resolveBackground({ ...base, mode: 'solid', source: 'builtin', pick: at(1) }))
      .toEqual({ kind: 'image', src: DESKTOP_WALLPAPERS[1] })
    expect(resolveBackground({ ...base, mode: 'solid', source: 'builtin', isDesktop: false, pick: at(3) }))
      .toEqual({ kind: 'image', src: MOBILE_WALLPAPERS[3] })
  })
  it('solid+randomCover：有值取图床图，空数组回退渐变（规格 §4.2）', () => {
    const covers = ['https://cdn/a.jpg', 'https://cdn/b.jpg']
    expect(resolveBackground({ ...base, mode: 'solid', source: 'randomCover', randomCover: covers, pick: at(1) }))
      .toEqual({ kind: 'image', src: covers[1] })
    expect(resolveBackground({ ...base, mode: 'solid', source: 'randomCover', pick: at(0) }))
      .toEqual({ kind: 'gradient', src: '' })
  })
  it('solid+single：有值取站点单图，空回退渐变', () => {
    expect(resolveBackground({ ...base, mode: 'solid', source: 'single', backgroundImage: 'https://cdn/x.jpg' }))
      .toEqual({ kind: 'image', src: 'https://cdn/x.jpg' })
    expect(resolveBackground({ ...base, mode: 'solid', source: 'single' }))
      .toEqual({ kind: 'gradient', src: '' })
  })
  it('solid+gradient → 渐变；非法 source 按 builtin 处理', () => {
    expect(resolveBackground({ ...base, mode: 'solid', source: 'gradient' }))
      .toEqual({ kind: 'gradient', src: '' })
    expect(resolveBackground({ ...base, mode: 'solid', source: '???', pick: at(0) }))
      .toEqual({ kind: 'image', src: DESKTOP_WALLPAPERS[0] })
  })
})
