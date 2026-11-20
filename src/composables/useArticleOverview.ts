/**
 * 前台总览类页面共享数据源（标签总览 / 分类总览 / 时间线归档）
 *
 * 一次拉取全部已发布文章（前台匿名分页接口，pageSize 取大值）+ 公开分类/标签列表，
 * 文章数统计、按标签/分类筛选、按月分组均在客户端完成：
 * 个人博客量级下避免为总览页新增后端聚合端点。
 *
 * ID 契约：文章/分类/标签主键全链路字符串，比较一律 String() 归一后严格相等，禁止 Number()。
 */
import { computed, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { getArticleList } from '@/api/modules/article'
import { listCategories } from '@/api/modules/category'
import { listPublicTag } from '@/api/modules/tag'
import { prefetchCoverVariants } from '@/utils/image/coverVariantCache'
import type { CategoryWebVO } from '@/types/modules/categoryWebVO'
import type { TagWebVO } from '@/types/modules/tagWebVO'

// 总览页用到的文章列表字段（后端 ArticleVO 的公开投影，articleContent 已是截断摘要）
export interface OverviewArticle {
  id: string
  articleTitle: string
  articleCover?: string
  articleContent?: string
  viewCount?: number
  commentCount?: number
  recommendStatus?: boolean
  createTime?: string
  categoryId?: string
  tagId?: string
  category?: { id?: string; name?: string } | null
  tag?: { id?: string; name?: string } | null
  [key: string]: any
}

// 一次全量拉取的页大小：个人博客量级足够，后端超出部分自然被 total 截断
const FETCH_ALL_SIZE = 500

export function useArticleOverview() {
  const loading = ref(true)
  const articles = ref<OverviewArticle[]>([])
  const categories = ref<CategoryWebVO[]>([])
  const tags = ref<TagWebVO[]>([])
  const total = ref(0)

  const load = async (): Promise<void> => {
    loading.value = true
    try {
      const [page, categoryList, tagList] = await Promise.all([
        getArticleList({ pageNum: 1, pageSize: FETCH_ALL_SIZE }),
        listCategories(),
        listPublicTag() as unknown as Promise<TagWebVO[]>,
      ])
      // getArticleList 走 utils/request，res.data 已在模块内剥信封；orval 的 listPublicTag 直接返回数组
      articles.value = (page?.list ?? []) as unknown as OverviewArticle[]
      total.value = page?.total ?? articles.value.length
      categories.value = categoryList ?? []
      tags.value = tagList ?? []
      // 批量反查封面变体（srcset + 宽高防 CLS）；不阻塞加载，失败回退原图
      prefetchCoverVariants(articles.value.map(a => a.articleCover))
    } catch (error: any) {
      ElMessage.error(error?.message || '数据加载失败')
    } finally {
      loading.value = false
    }
  }

  // 标签 id -> 文章数（文章单标签模型，直接按 tagId 计数）
  const tagCounts = computed<Record<string, number>>(() => {
    const map: Record<string, number> = {}
    for (const item of articles.value) {
      if (item.tagId == null) continue
      const key = String(item.tagId)
      map[key] = (map[key] ?? 0) + 1
    }
    return map
  })

  // 分类 id -> 文章数
  const categoryCounts = computed<Record<string, number>>(() => {
    const map: Record<string, number> = {}
    for (const item of articles.value) {
      if (item.categoryId == null) continue
      const key = String(item.categoryId)
      map[key] = (map[key] ?? 0) + 1
    }
    return map
  })

  return { loading, articles, categories, tags, total, tagCounts, categoryCounts, load }
}

// YYYY-MM-DD HH:mm:ss -> YYYY-MM-DD（列表日期展示）
export const toDateOnly = (value?: string): string => (value ? value.slice(0, 10) : '')

// YYYY-MM-DD -> YYYY/MM/DD（卡片 meta 展示，贴合参考站格式）
export const toSlashDate = (value?: string): string => toDateOnly(value).replace(/-/g, '/')

// YYYY-MM-DD -> MM-DD（时间线行内日期）
export const toMonthDay = (value?: string): string => (toDateOnly(value) ? toDateOnly(value).slice(5) : '')

const EN_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

// YYYY-MM-DD HH:mm:ss -> "Oct 9, 2026"（参考站英文日期格式）
export const formatEnDate = (value?: string): string => {
  if (!value) return ''
  const [y, m, d] = value.slice(0, 10).split('-')
  const month = EN_MONTHS[Number(m) - 1] ?? m
  return `${month} ${Number(d)}, ${y}`
}
