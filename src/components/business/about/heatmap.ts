import { weekDate, type GitHubContributionsData } from '@/api/modules/about'

const labels = new Map(Object.entries({
  feat: '新功能', fix: '修复', docs: '文档', refactor: '重构', test: '测试', perf: '性能',
  style: '格式', build: '构建', ci: '持续集成', chore: '维护', revert: '回退', merge: '合并', other: '其他',
}))

export function typeName(type: string) {
  return labels.get(type) ?? type
}

export function repoName(alias: string) {
  return alias === 'frontend' ? '前端' : alias === 'backend' ? '后端' : alias
}

export function syncTime(iso: string) {
  return new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
    hourCycle: 'h23', hour: '2-digit', minute: '2-digit',
  }).format(new Date(iso))
}

export function heatmap(data: GitHubContributionsData, alias = '', type = '') {
  const repos = data.commits?.repositories.filter(repo => !alias || alias === repo.alias)
  const breakdown = new Map<string, number>()
  let total = 0
  let gitTotal = 0
  const hasHistory = data.commits?.repositories.some(repo => repo.gitDays && Object.keys(repo.gitDays).length) ?? false
  let active = 0
  let streak = 0
  let longest = 0

  const cells = data.weeks.flatMap((week, wi) => week.counts.map((value, di) => {
    const date = weekDate(week.date, di)
    const inYear = date.startsWith(data.year + '-')
    let count = inYear ? value : null
    const contributions: string[] = []
    const types = new Map<string, number>()
    if (repos && count !== null) {
      count = 0
      let gitCount = 0
      for (const repo of repos) {
        let repoCount = 0
        for (const [key, n] of Object.entries(repo.days[date] ?? {})) {
          breakdown.set(key, (breakdown.get(key) ?? 0) + n)
          if (type && key !== type) continue
          repoCount += n
          gitCount += repo.gitDays?.[date]?.[key] ?? 0
          types.set(key, (types.get(key) ?? 0) + n)
        }
        count += repoCount
        if (repoCount && repos.length > 1) contributions.push(repoName(repo.alias) + ' ' + repoCount)
      }
      for (const [key, n] of types) contributions.push(typeName(key) + ' ' + n)
      if (gitCount) contributions.push('其中 Git 补录 ' + gitCount)
      gitTotal += gitCount
    }

    if (count) {
      total += count
      active++
      longest = Math.max(longest, ++streak)
    } else {
      streak = 0
    }
    const title = count == null ? '' : date + ' · ' + count + (repos ? ' 次提交' : ' 次贡献')
    return { date, count, inYear, title, contributions, column: wi + 2, row: di + 2 }
  }))

  const all = Array.from(breakdown.values()).reduce((sum, n) => sum + n, 0)
  const distribution = Array.from(breakdown, ([key, n]) => ({
    key, label: typeName(key), count: n, share: all ? n / all : 0,
  })).filter(item => item.count > 0).sort((a, b) => b.count - a.count)
  const hasUnknown = cells.some(cell => cell.inYear && cell.count === null)
  return { cells, distribution, total, active, longest, hasUnknown, hasHistory, gitTotal }
}
