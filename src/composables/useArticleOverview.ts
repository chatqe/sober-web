import { computed, ref, watch, onMounted, type Ref } from 'vue'
import { getArticleList, getArticleGroups, type ArticleGroup } from '@/api/modules/article'
import { listCategories } from '@/api/modules/category'
import { listPublicTag } from '@/api/modules/tag'
import { prefetchCoverVariants } from '@/utils/image/coverVariantCache'
import type { CategoryWebVO } from '@/types/modules/categoryWebVO'
import type { TagWebVO } from '@/types/modules/tagWebVO'

export type { ArticleVO as OverviewArticle } from '@/types/modules/articleVO'
import type { ArticleVO as OverviewArticle } from '@/types/modules/articleVO'

// 统计和列表分开读取，翻页只更新文章。分类合集不下载文章正文。
export function useArticleOverview(mode: 'tags' | 'category' | 'collection' | 'timeline',
                                   filter?: Ref<string | null>) {
  const loading = ref(true)
  const failed = ref(false)
  const articles = ref<OverviewArticle[]>([])
  const categories = ref<CategoryWebVO[]>([])
  const tags = ref<TagWebVO[]>([])
  const groups = ref<ArticleGroup[]>([])
  const counts = computed(() => Object.fromEntries(groups.value.map(g => [g.groupKey, g.articleCount ?? 0])))
  const covers = computed(() => Object.fromEntries(groups.value.map(g => [g.groupKey, g.cover])))
  const total = computed(() => groups.value.reduce((sum, g) => sum + (g.articleCount ?? 0), 0))
  const pageNum = ref(1)
  const pageSize = mode === 'tags' ? 8 : mode === 'timeline' ? 40 : 24
  const pageTotal = ref(0)
  const ready = ref(false)
  let sequence = 0

  async function loadPage() {
    if (!ready.value || mode === 'collection') return
    const current = ++sequence
    loading.value = true
    failed.value = false
    try {
      const page = await getArticleList({
        pageNum: pageNum.value, pageSize,
        ...(mode === 'category' ? { categoryId: filter?.value ?? undefined, recommendedFirst: true } : {}),
        ...(mode === 'tags' ? { tagId: filter?.value ?? undefined } : {})
      })
      if (current !== sequence) return
      articles.value = page.list ?? []
      pageTotal.value = page.total
      if (mode !== 'timeline') void prefetchCoverVariants(articles.value.map(a => a.articleCover))
    } catch {
      if (current === sequence) {
        failed.value = true
        articles.value = []
      }
    } finally {
      if (current === sequence) loading.value = false
    }
  }

  async function init() {
    if (ready.value) return loadPage()
    loading.value = true
    failed.value = false
    try {
      const [stats, categoryList, tagList] = await Promise.all([
        mode === 'category' ? [] : getArticleGroups(mode === 'tags' ? 'TAG' : mode === 'timeline' ? 'MONTH' : 'CATEGORY'),
        mode === 'category' || mode === 'collection' ? listCategories() : [],
        mode === 'tags' || mode === 'timeline' ? listPublicTag() : []
      ])
      groups.value = stats ?? []
      categories.value = categoryList ?? []
      tags.value = tagList ?? []
      if (mode === 'collection') void prefetchCoverVariants(groups.value.map(g => g.cover))
      ready.value = true
    } catch {
      failed.value = true
    } finally {
      loading.value = false
    }
  }

  if (filter) watch(filter, () => { pageNum.value = 1 }, { flush: 'sync' })
  watch([ready, pageNum, () => filter?.value], loadPage)
  onMounted(init)
  return { loading, articles, categories, tags, total, counts, covers, pageNum, pageSize, pageTotal, failed, retry: init }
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
