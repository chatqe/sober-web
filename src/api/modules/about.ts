import { getAbout } from '../generated/about';
import { getWeblinks } from '../generated/weblinks';
import { aboutLink, type AboutSection } from '@/utils/aboutResources';

const about = getAbout();
const links = getWeblinks();

export interface GitHubWeekData {
  date: string;
  counts: (number | null)[];
}

type CommitDays = Record<string, Record<string, number>>;

export interface CommitRepository {
  alias: string;
  days: CommitDays;
  gitDays?: CommitDays;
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
    const { alias, days, gitDays } = repo ?? {};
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
    // 补录仅标明来源，已经计入 days。按同一仓库、日期和类型核对，不能跨组抵消。
    if (gitDays !== undefined) {
      if (!gitDays || typeof gitDays !== 'object' || Array.isArray(gitDays)) return null;
      for (const [date, types] of Object.entries(gitDays)) {
        if (!Object.hasOwn(days, date) || !types || typeof types !== 'object' || Array.isArray(types)) return null;
        for (const [type, count] of Object.entries(types)) {
          if (!Object.hasOwn(days[date], type) || !Number.isSafeInteger(count)
              || count <= 0 || count > days[date][type]) return null;
        }
      }
    }
    repositories.push({ alias, days, gitDays });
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
  if (!Array.isArray(page?.list) || (page.pageNum != null && page.pageNum !== pageNum)
      || (page.pages == null && page.total == null)
      || (page.pageSize != null && (!Number.isSafeInteger(page.pageSize) || page.pageSize < 1))
      || (page.total != null && (!Number.isSafeInteger(page.total) || page.total < 0))
      || (page.pages != null && (!Number.isSafeInteger(page.pages) || page.pages < 0))) {
    throw new Error('关于页资源响应格式错误');
  }
  const pages = page.pages ?? Math.ceil((page.total ?? 0) / (page.pageSize ?? pageSize));
  const list: ProjectItem[] = [];
  for (const row of page.list) {
    if (!row?.id || row.status !== true || (row.type !== 'about' && row.type !== 'favorites')
        || typeof row.classify !== 'string' || row.classify.trim().toLowerCase() !== classify.toLowerCase()
        || typeof row.title !== 'string' || typeof row.url !== 'string') continue;
    const id = typeof row.id === 'string' ? row.id.trim() : Number.isSafeInteger(row.id) ? String(row.id) : '';
    const title = row.title.trim();
    const url = aboutLink(row.url);
    if (!id || !title || !url) continue;
    const introduction = typeof row.introduction === 'string' ? row.introduction.trim() : undefined;
    list.push({ id, title, url, introduction });
  }
  return { list, hasMore: pageNum < pages };
}

// 同名分类可能整页都是其他类型。每次最多查三页，避免空结果触发连续的大量请求。
const maxPagesPerLoad = 3;

export function createProjectPager(classify: AboutSection) {
  const seen = new Set<string>();
  let pageNum = 1;
  return {
    async load() {
      const list: ProjectItem[] = [];
      let hasMore = true;
      for (let i = 0; i < maxPagesPerLoad && hasMore && !list.length; i++) {
        const page = await getAboutProjects(classify, pageNum);
        pageNum++;
        hasMore = page.hasMore;
        for (const item of page.list) {
          if (seen.has(item.id)) continue;
          seen.add(item.id);
          list.push(item);
        }
      }
      return { list, hasMore };
    },
  };
}
