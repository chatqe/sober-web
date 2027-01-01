import { getAbout } from '../generated/about';
import { getWeblinks } from '../generated/weblinks';
import { aboutLink, type AboutSection } from '@/utils/aboutResources';

const about = getAbout();
const links = getWeblinks();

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

export interface ProjectItem {
  id: string;
  title: string;
  url: string;
  introduction?: string;
}

export async function getAboutProjects(classify: AboutSection, pageNum = 1) {
  // 与后台共用带 introduction 映射的接口。兼容早期通过收藏夹手动填入的同名分类。
  const pageSize = 50;
  const page = await links.listWeblinks(
    { classify, status: true, pageNum, pageSize }, { authScope: 'anonymous' }
  );
  if (!Array.isArray(page?.list)) throw new Error('关于页资源响应格式错误');
  const list: ProjectItem[] = [];
  for (const row of page.list) {
    if (!row?.id || row.status !== true || (row.type !== 'about' && row.type !== 'favorites')
        || row.classify?.trim().toLowerCase() !== classify.toLowerCase()) continue;
    const title = row.title?.trim();
    const url = aboutLink(row.url);
    if (!title || !url) continue;
    list.push({ id: String(row.id), title, url, introduction: row.introduction?.trim() });
  }
  return { list, hasMore: pageNum * pageSize < (page.total ?? 0) };
}
