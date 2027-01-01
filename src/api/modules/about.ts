import request from '@/utils/request';
import { getAbout } from '../generated/about';

const about = getAbout();

export interface GitHubWeekData {
  date: string;
  counts: (number | null)[];
}

export interface CommitRepository {
  alias: string;
  days: Record<string, Record<string, number>>;
}

export interface GitHubContributionsData {
  login: string;
  year: number;
  total: number;
  weeks: GitHubWeekData[];
  commits?: { syncedAt: string; repositories: CommitRepository[] };
}

// 未配置或上游不可用时后端返回 null，不能把这种情况当作全年零贡献。
export async function getGitHubContributions(year: number): Promise<GitHubContributionsData | null> {
  const data = await about.githubContributions({ year }, { authScope: 'anonymous' });
  if (data?.year !== year || !data.login || !Number.isInteger(data.total) || data.total < 0
      || !Array.isArray(data.weeks) || !data.weeks.length) return null;
  const weeks: GitHubWeekData[] = [];
  for (const week of data.weeks) {
    const { date, counts } = week ?? {};
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date))
        || new Date(date).toISOString().slice(0, 10) !== date
        || !Array.isArray(counts) || counts.length !== 7
        || counts.some(n => n !== null && (!Number.isInteger(n) || n < 0))) return null;
    weeks.push({ date, counts });
  }
  const calendar = { login: data.login, year, total: data.total, weeks };
  if (data.syncedAt == null && data.repositories == null) return calendar;
  if (!data.syncedAt || !Number.isFinite(Date.parse(data.syncedAt))
      || !Array.isArray(data.repositories) || !data.repositories.length) return null;

  // Worker 模式要确保仓库合计与公开日历逐日一致，防止切换筛选后数值跳变。
  const repositories: CommitRepository[] = [];
  const totals = new Map<string, number>();
  for (const repo of data.repositories) {
    const { alias, days } = repo ?? {};
    if (typeof alias !== 'string' || (!alias && data.repositories.length > 1)
        || repositories.some(r => r.alias === alias) || !days || typeof days !== 'object' || Array.isArray(days)) return null;
    for (const [date, types] of Object.entries(days)) {
      if (!types || typeof types !== 'object' || Array.isArray(types)) return null;
      let count = totals.get(date) ?? 0;
      for (const value of Object.values(types)) {
        if (!Number.isSafeInteger(value) || value < 0) return null;
        count += value;
      }
      totals.set(date, count);
    }
    repositories.push({ alias, days });
  }
  let sum = 0;
  for (const week of weeks) {
    for (const [index, count] of week.counts.entries()) {
      if (count === null) continue;
      const date = weekDate(week.date, index);
      if (!date.startsWith(year + '-') || (totals.get(date) ?? 0) !== count) return null;
      totals.delete(date);
      sum += count;
    }
  }
  if (totals.size || sum !== data.total) return null;
  return { ...calendar, commits: { syncedAt: data.syncedAt, repositories } };
}

// 按纯日期计算，避免访客所在时区的夏令时改变格子日期。
export function weekDate(monday: string, index: number) {
  return new Date(Date.parse(monday) + index * 86400000).toISOString().slice(0, 10);
}

// 项目卡片（使用 resAgg 端点，classify 区分 Programs / Learnings）
export const ABOUT_PROJECT_CLASSIFY = ['Programs', 'Learnings'] as const;

/**
 * 获取关于页项目卡片数据
 * 后端端点：POST /resAgg/listWeblinks，支持 classify 过滤（统一返回 PageResult，数据在 list）
 * @returns { list, total }
 */
export const getAboutProjects = async (classify: string): Promise<{ list: any[]; total: number }> => {
  const res = await request.post<{ list?: any[]; total?: number }>(
    '/resAgg/listWeblinks',
    { pageNum: 1, pageSize: 50, classify }, { authScope: 'anonymous' }
  );
  const data = res.data ?? { list: [], total: 0 };
  return { list: data.list ?? [], total: data.total ?? 0 };
};
