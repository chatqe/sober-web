import { describe, it, expect } from 'vitest'
import { heatmapLevel, trendSegments, heatmapGrid } from './reportUtils'

const p = (studyDate: string, hasData: boolean, finished: number) => ({ studyDate, hasData, finished })

describe('heatmapLevel', () => {
  it('无记录为0级，有记录0词为1级（严格区分）', () => {
    const levels = heatmapLevel([p('2026-11-17', false, 0), p('2026-11-18', true, 0)])
    expect(levels.get('2026-11-17')).toBe(0)
    expect(levels.get('2026-11-18')).toBe(1)
  })
  it('按active日分位数分4级', () => {
    const points = [1, 2, 3, 4, 5, 6, 7, 8].map((n, i) => p(`2026-11-${10 + i}`, true, n))
    const levels = heatmapLevel(points)
    expect(levels.get('2026-11-10')).toBe(1)
    expect(levels.get('2026-11-17')).toBe(4)
    expect([...levels.values()].every(l => l >= 1 && l <= 4)).toBe(true)
  })
  it('全空不抛错', () => { expect(heatmapLevel([]).size).toBe(0) })
})

describe('trendSegments', () => {
  it('缺日断段', () => {
    expect(trendSegments([{ hasData: true }, { hasData: true }, { hasData: false }, { hasData: true }]))
      .toEqual([[0, 1], [3]])
  })
  it('全缺日返回空', () => { expect(trendSegments([{ hasData: false }])).toEqual([]) })
})

describe('heatmapGrid', () => {
  it('首日按星期补null且总格数为7的倍数', () => {
    // 2026-11-18 是周三（getDay()=3）
    const points = Array.from({ length: 10 }, (_, i) => ({ studyDate: `2026-11-${18 + i}` }))
    const { cells } = heatmapGrid(points)
    expect(cells.length % 7).toBe(0)
    expect(cells.slice(0, 3).every(c => c === null)).toBe(true)
    expect(cells[3]?.studyDate).toBe('2026-11-18')
  })
  it('月刻度offset在0~100', () => {
    const points = Array.from({ length: 70 }, (_, i) => {
      const d = new Date(2026, 9, 1 + i)
      return { studyDate: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
    })
    const { monthMarks } = heatmapGrid(points)
    expect(monthMarks.length).toBeGreaterThan(1)
    expect(monthMarks.every(m => m.offset >= 0 && m.offset <= 100)).toBe(true)
  })
})