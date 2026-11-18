/** 学习报表纯函数：热力分级 / 趋势断段 / 热力网格排布。日期串一律 YYYY-MM-DD（北京时间，后端已定）。 */

export interface HeatmapPointLike { studyDate: string; hasData: boolean; finished: number }

function quantile(sorted: number[], q: number): number {
  if (sorted.length === 0) return 0
  return sorted[Math.floor(q * (sorted.length - 1))]
}

/** 无记录→0；有记录按 active 日 finished 的 25/50/75 分位分 1~4 级 */
export function heatmapLevel(points: HeatmapPointLike[]): Map<string, number> {
  const active = points.filter(p => p.hasData).map(p => p.finished).sort((a, b) => a - b)
  const q25 = quantile(active, 0.25), q50 = quantile(active, 0.5), q75 = quantile(active, 0.75)
  const levels = new Map<string, number>()
  for (const p of points) {
    if (!p.hasData) { levels.set(p.studyDate, 0); continue }
    levels.set(p.studyDate, p.finished <= q25 ? 1 : p.finished <= q50 ? 2 : p.finished <= q75 ? 3 : 4)
  }
  return levels
}

/** 连续 hasData 下标段；缺日断开（0 值有记录不断） */
export function trendSegments(points: { hasData: boolean }[]): number[][] {
  const segments: number[][] = []
  let current: number[] = []
  points.forEach((p, i) => {
    if (p.hasData) current.push(i)
    else if (current.length) { segments.push(current); current = [] }
  })
  if (current.length) segments.push(current)
  return segments
}

/** 周列×7行（周日开头），首日前补 null；月刻度 offset=列号/总列数*100 */
export function heatmapGrid(points: { studyDate: string }[]): {
  cells: ({ studyDate: string } | null)[]
  monthMarks: { label: string; offset: number }[]
} {
  if (points.length === 0) return { cells: [], monthMarks: [] }
  const firstDow = new Date(points[0].studyDate + 'T00:00:00').getDay()
  const cells: ({ studyDate: string } | null)[] = Array.from({ length: firstDow }, () => null)
  cells.push(...points)
  while (cells.length % 7 !== 0) cells.push(null)
  const columns = cells.length / 7
  const monthMarks: { label: string; offset: number }[] = []
  let lastMonth = ''
  points.forEach((p, i) => {
    const month = p.studyDate.slice(0, 7)
    if (month !== lastMonth) {
      lastMonth = month
      monthMarks.push({ label: `${Number(month.slice(5))}月`, offset: ((firstDow + i) / 7 / columns) * 100 })
    }
  })
  return { cells, monthMarks }
}