// 小窝表单存北京时间的本地日期字符串。统一在 UTC 日历上运算，避免访客时区影响周年日期。
const offset = 8 * 3600_000
const day = 86400_000

export function parseLoveDate(input?: string | null) {
  if (typeof input !== 'string') return null
  const parts = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?$/.exec(input.trim())
  if (!parts) return null
  const [, year, month, date, hour, minute, second] = parts.map(value => Number(value ?? 0))
  const time = new Date(Date.UTC(year, month - 1, date, hour, minute, second))
  if (time.getUTCFullYear() !== year || time.getUTCMonth() !== month - 1 || time.getUTCDate() !== date
      || hour > 23 || minute > 59 || second > 59) return null
  return time.getTime() - offset
}

// 从原始日期起算，月底和闰日落到目标月份最后一个有效日。
function shiftMonths(start: Date, months: number) {
  const year = start.getUTCFullYear()
  const month = start.getUTCMonth() + months
  const end = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  return Date.UTC(year, month, Math.min(start.getUTCDate(), end),
    start.getUTCHours(), start.getUTCMinutes(), start.getUTCSeconds())
}

export function elapsedTime(startMs: number, nowMs: number) {
  const start = new Date(startMs + offset)
  const end = new Date(Math.max(nowMs, startMs) + offset)
  let months = (end.getUTCFullYear() - start.getUTCFullYear()) * 12 + end.getUTCMonth() - start.getUTCMonth()
  if (shiftMonths(start, months) > end.getTime()) months--
  const rest = end.getTime() - shiftMonths(start, months)
  return {
    year: Math.floor(months / 12), month: months % 12, day: Math.floor(rest / day),
    hour: Math.floor(rest / 3600_000) % 24, minute: Math.floor(rest / 60_000) % 60,
    second: Math.floor(rest / 1000) % 60,
  }
}

export function timeRemaining(end: number, now: number) {
  const seconds = Math.ceil((end - now) / 1000)
  if (seconds <= 0) return '时间已到！'
  return Math.floor(seconds / 86400) + '天' + Math.floor(seconds / 3600) % 24 + '小时'
    + Math.floor(seconds / 60) % 60 + '分' + seconds % 60 + '秒'
}

export function milestones(startMs: number, nowMs: number) {
  const start = new Date(startMs + offset)
  const years = elapsedTime(startMs, nowMs).year
  const entry = (year: number, title: string) => ({
    title, date: new Date(shiftMonths(start, year * 12)).toISOString().slice(0, 10),
  })
  if (startMs > nowMs) return [entry(0, '约定的日子')]
  const items = [entry(0, '在一起的第一天')]
  for (let i = Math.max(1, years - 2); i <= years; i++) items.push(entry(i, '在一起 ' + i + ' 周年'))
  items.push(entry(years + 1, '下一个周年纪念日'))
  return items
}
