import request from '@/utils/request';
import { getAbout } from '../generated/about';

const about = getAbout();

export interface GitHubWeekData {
  date: string;
  counts: (number | null)[];
}

export interface GitHubContributionsData {
  login: string;
  year: number;
  total: number;
  weeks: GitHubWeekData[];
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
  return { login: data.login, year, total: data.total, weeks };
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
