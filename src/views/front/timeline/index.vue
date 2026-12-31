<template>
  <div class="timeline-page my-animation-slide-top">
    <div class="page-wrap">
      <!-- 顶栏：返回 + 跳转分类 -->
      <div class="page-top">
        <PageNavigation direction="back" label="Back" @click="goBack"/>
        <PageNavigation direction="forward" label="View all category" to="/collection"/>
      </div>

      <!-- 标题行 -->
      <div class="page-head">
        <h1 class="page-title">Archives</h1>
        <div class="head-count"><b>{{ total }}</b> 篇文章</div>
      </div>

      <!-- 按月分组的时间线 -->
      <div class="timeline-body" v-loading="loading">
        <section v-for="group in monthGroups" :key="group.key" class="month-group">
          <!-- 左侧月份列：大年份水印 + MM /YYYY 标签 -->
          <div class="group-side">
            <span class="year-watermark" aria-hidden="true">{{ group.year }}</span>
            <h2 class="group-label"><b>{{ group.month }}</b> /{{ group.year }}</h2>
          </div>

          <div class="group-content">
            <div class="group-count">{{ counts[group.key] ?? group.items.length }} 篇文章</div>
            <div class="group-rows">
              <div v-for="article in group.items" :key="article.id" class="tl-row" @click="goArticle(article)">
                <span class="row-date">{{ toMonthDay(article.createTime) }}</span>
                <span class="row-title">{{ article.articleTitle }}</span>
                <span class="row-tags">
                  <span class="row-cate" v-if="article.category?.name">#{{ article.category.name }}</span>
                  <span class="row-tag" :style="{ color: tagColor(article.tagId) }" v-if="article.tag?.name">
                    {{ article.tag.name }}
                  </span>
                </span>
                <span class="row-arrow">
                  <svg class="arrow-svg" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <line class="arrow-shaft" x1="5" y1="12" x2="19" y2="12"/>
                    <polyline class="arrow-head" points="12 5 19 12 12 19"/>
                  </svg>
                </span>
              </div>
            </div>
          </div>
        </section>

        <ArticlePagination v-if="pageTotal > pageSize"
                       v-model:current-page="pageNum" :total="pageTotal" :page-size="pageSize" />
        <el-button v-if="failed" @click="retry">加载失败，点击重试</el-button>
        <EmptyState v-else-if="!loading && monthGroups.length === 0" description="暂无已发布文章" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import ArticlePagination from '@/components/business/article/ArticlePagination.vue'
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useArticleOverview, toMonthDay, type OverviewArticle } from '@/composables/useArticleOverview'

const router = useRouter()
const { loading, articles, tags, total, counts, pageNum, pageSize, pageTotal, failed, retry } =
  useArticleOverview('timeline')

interface MonthGroup {
  key: string
  year: string
  month: string
  items: OverviewArticle[]
}

// 按 YYYY-MM 分组；接口已按 createTime 倒序，组内保持原顺序，组间按 key 倒序
const monthGroups = computed<MonthGroup[]>(() => {
  const map = new Map<string, OverviewArticle[]>()
  for (const item of articles.value) {
    const date = item.createTime ? item.createTime.slice(0, 7) : 'unknown'
    if (!map.has(date)) map.set(date, [])
    map.get(date)!.push(item)
  }
  return [...map.entries()]
      .filter(([key]) => key !== 'unknown')
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([key, items]) => ({
        key,
        year: key.slice(0, 4),
        month: key.slice(5, 7),
        items,
      }))
})

// 标签颜色：按标签在列表中的位次从色板轮换，同标签颜色稳定
const PALETTE = ['#837bc7', '#ee7752', '#e73c7e', '#23a6d5', '#23d5ab', '#7b8cbe']
const tagColor = (tagId?: string): string => {
  if (tagId == null) return PALETTE[0]
  const idx = tags.value.findIndex(t => String(t.id) === String(tagId))
  return PALETTE[(idx < 0 ? 0 : idx) % PALETTE.length]
}

const goArticle = (article: OverviewArticle): void => {
  router.push({ path: '/article', query: { id: article.id } })
}

const goBack = (): void => {
  if (window.history.length > 1) router.back()
  else router.push('/')
}

</script>

<style scoped>
.timeline-page {
  padding: 24px 5vw 60px;
  color: var(--articleFontColor);
}

/* 目标站为居中定宽容器，非全宽铺展 */
.page-wrap {
  max-width: 1240px;
  margin: 0 auto;
}

/* ---------- 顶栏 ---------- */
.page-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 36px;
}

/* 返回/前进按钮样式由 PageNavigation 组件统一实现 */

/* ---------- 标题行 ---------- */
.page-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 44px;
}

.page-title {
  margin: 0;
  font-size: 28px;
  font-weight: 700;
  line-height: 1.2;
}

.head-count {
  font-size: 14px;
  color: var(--articleGreyFontColor);
  white-space: nowrap;
}

.head-count b {
  font-size: 22px;
  color: var(--articleFontColor);
  margin-right: 4px;
}

/* ---------- 时间线分组：左月份列 + 右内容列 ---------- */
.timeline-body {
  min-height: 300px;
}

.month-group {
  display: flex;
  gap: 24px;
  margin-bottom: 56px;
}

.group-side {
  position: relative;
  width: 130px;
  flex-shrink: 0;
}

/* 大年份水印：浅色描边大数字，从月份列延伸盖向行区左侧 */
.year-watermark {
  position: absolute;
  left: -6px;
  top: -58px;
  font-size: 110px;
  font-weight: 800;
  line-height: 1;
  letter-spacing: 2px;
  white-space: nowrap;
  color: transparent;
  -webkit-text-stroke: 1px var(--borderColor);
  user-select: none;
  pointer-events: none;
  z-index: 0;
}

.group-label {
  position: relative;
  z-index: 1;
  margin: 0;
  padding-top: 26px;
  font-size: 15px;
  font-weight: 400;
  color: var(--articleGreyFontColor);
}

.group-label b {
  font-size: 26px;
  font-weight: 800;
  color: var(--articleFontColor);
  margin-right: 2px;
}

.group-content {
  flex: 1;
  min-width: 0;
  position: relative;
  z-index: 1;
}

.group-count {
  font-size: 13px;
  color: var(--articleGreyFontColor);
  text-align: right;
  margin-bottom: 6px;
}

/* ---------- 时间线行：日期 | 标题 | 标签 | 箭头 四列对齐 ---------- */
.group-rows {
  display: flex;
  flex-direction: column;
}

.tl-row {
  display: grid;
  grid-template-columns: 64px minmax(0, 1fr) auto 24px;
  align-items: center;
  gap: 20px;
  padding: 13px 12px;
  border-radius: 10px;
  cursor: pointer;
  transition: background 0.2s, color 0.2s;
}

/* 移入特效复刻自 ragnote.top/timeline .archive-entry：6% 主文字色淡底 */
.tl-row:hover {
  background: color-mix(in srgb, var(--articleFontColor) 6%, transparent);
}

.row-date {
  font-size: 13.5px;
  color: var(--articleGreyFontColor);
  font-variant-numeric: tabular-nums;
}

.row-title {
  font-size: 15px;
  line-height: 1.5;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  transition: color 0.2s;
}

.tl-row:hover .row-title {
  color: var(--themeBackground);
}

.row-tags {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
  font-size: 12.5px;
  white-space: nowrap;
}

.row-cate {
  color: var(--articleGreyFontColor);
}

.row-tag {
  font-weight: 600;
}

/* 箭头为两段式 SVG：shaft 箭杆默认收起，移入时伸展 + 整体右移，复刻参考站动效 */
.row-arrow {
  color: var(--articleGreyFontColor);
  display: inline-flex;
  justify-content: flex-end;
  transition: color 0.2s, transform 0.25s;
}

.arrow-shaft {
  opacity: 0;
  transform: translate(8px) scaleX(0);
  transform-origin: right center;
  transition: opacity 0.25s, transform 0.25s;
}

.arrow-head {
  transition: transform 0.25s;
}

.tl-row:hover .row-arrow {
  color: var(--themeBackground);
  transform: translate(2px);
}

.tl-row:hover .arrow-shaft {
  opacity: 1;
  transform: translate(1px) scaleX(1);
}

.tl-row:hover .arrow-head {
  transform: translate(1px);
}

/* 无障碍降级：系统减弱动效时关闭行移入过渡，仅保留静态变色 */
@media (prefers-reduced-motion: reduce) {
  .tl-row,
  .row-title,
  .row-arrow,
  .arrow-shaft,
  .arrow-head {
    transition: none;
  }
}

/* ---------- 响应式 ---------- */
@media screen and (max-width: 860px) {
  .month-group {
    flex-direction: column;
    gap: 6px;
  }

  .group-side {
    width: 100%;
    height: 70px;
  }

  .year-watermark {
    font-size: 80px;
    top: -16px;
  }

  .group-label {
    padding-top: 52px;
  }

  .row-tags {
    display: none;
  }

  .tl-row {
    grid-template-columns: 56px minmax(0, 1fr) 20px;
  }
}
</style>
