import { expect, it } from 'vitest'
import { elapsedTime, milestones, parseLoveDate, timeRemaining } from './loveTime'

const at = (value: string) => parseLoveDate(value)!

it('日期按北京时间读取，兼容日期和时间选择器，拒绝无效日期和空值', () => {
  expect(at('2026-01-01')).toBe(Date.UTC(2025, 11, 31, 16))
  expect(at('2026-01-01T08:45')).toBe(Date.UTC(2026, 0, 1, 0, 45))
  for (const text of [undefined, null, '', '2026-02-29', '2026-13-13', '2026-01-01 24:01:00', '未知']) {
    expect(parseLoveDate(text)).toBeNull()
  }
})

it('跨月底按完整日历月计算，到达原始日期的时分秒后才增加月数', () => {
  const first = at('2026-01-31 09:30:00')
  expect(elapsedTime(first, at('2026-02-28 09:29:59'))).toEqual({
    year: 0, month: 0, day: 27, hour: 23, minute: 59, second: 59,
  })
  expect(elapsedTime(first, at('2026-02-28 09:30:00'))).toMatchObject({ month: 1, day: 0 })
  expect(elapsedTime(first, at('2026-03-31 09:30:00'))).toMatchObject({ month: 2, day: 0 })
})

it('闰日的周年在平年落到二月末，下一次闰年仍回到二月二十九日', () => {
  const start = at('2024-02-29 12:00:00')
  expect(elapsedTime(start, at('2025-02-28 12:00:00'))).toMatchObject({ year: 1, month: 0, day: 0 })
  expect(milestones(start, at('2027-03-01')).map(item => item.date)).toEqual([
    '2024-02-29', '2025-02-28', '2026-02-28', '2027-02-28', '2028-02-29',
  ])
})

it('未来日期只显示约定日期和倒计时，不出现负数或提前归零', () => {
  const start = at('2027-03-08')
  expect(milestones(start, start - 1)).toEqual([{ title: '约定的日子', date: '2027-03-08' }])
  expect(timeRemaining(start, start - 1)).toBe('0天0小时0分1秒')
  expect(timeRemaining(start, start)).toBe('时间已到！')
  expect(timeRemaining(start, start - 90061_000)).toBe('1天1小时1分1秒')
})
