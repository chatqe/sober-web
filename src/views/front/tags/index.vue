<template>
  <div class="tags-page my-animation-slide-top">
    <!-- 返回：复刻参考站 page-navigation 按钮 -->
    <div class="page-back">
      <PageNavigation direction="back" label="Back" @click="goBack"/>
    </div>

    <!-- 标题行：左英文大标题，右文章总数 -->
    <div class="page-head">
      <h1 class="page-title">Tags</h1>
      <div class="head-count"><b>{{ total }}</b> 篇文章</div>
    </div>

    <!-- 副行：本页统计 + Collections 入口 + 时间线入口 -->
    <div class="page-sub">
      <div class="sub-stat" v-if="!loading">
        Page {{ pageNum }} - Showing {{ pagedArticles.length }} of {{ filteredArticles.length }} posts
      </div>
      <div class="sub-links">
        <span class="text-link" @click="router.push('/collection')">
          Collections <span class="link-circle"><el-icon><ArrowRight /></el-icon></span>
        </span>
        <PageNavigation direction="forward" label="View all posts by years" to="/timeline"/>
      </div>
    </div>

    <div class="page-body">
      <!-- 左：文章卡片列表（复刻参考站 .post-preview.has-cover：封面作半透明背景向左渐隐） -->
      <div class="article-col">
        <article v-for="article in pagedArticles" :key="article.id"
                 class="post-card" :class="{ 'has-cover': !!article.articleCover }"
                 @click="goArticle(article)">
          <SmartImage class="post-cover" v-if="article.articleCover" :src="article.articleCover"
                      sizes="480px" alt=""/>
          <div class="post-content">
            <time class="post-date">{{ formatEnDate(article.createTime) }}</time>
            <div class="post-title-row"><h2>{{ article.articleTitle }}</h2></div>
            <p class="post-summary" v-if="article.articleContent">{{ article.articleContent }}</p>
            <div class="post-meta">
              <span><el-icon><View /></el-icon>{{ article.viewCount ?? 0 }}</span>
              <span><el-icon><ChatDotRound /></el-icon>{{ article.commentCount ?? 0 }}</span>
            </div>
            <div class="post-tags" v-if="article.tag?.name">
              <button class="post-tag" type="button"
                      @click.stop="selectTag(String(article.tagId))">{{ article.tag.name }}</button>
            </div>
          </div>
          <svg class="post-arrow" viewBox="0 0 24 24" width="20" height="20" fill="none"
               stroke="currentColor" stroke-width="2.5" stroke-linecap="round"
               stroke-linejoin="round" aria-hidden="true">
            <line class="arrow-line" x1="5" y1="12" x2="19" y2="12"/>
            <polyline class="arrow-head" points="12 5 19 12 12 19"/>
          </svg>
        </article>

        <EmptyState v-if="!loading && filteredArticles.length === 0" description="该标签下暂无文章" />

        <div class="pagination-wrap" v-if="filteredArticles.length > pageSize">
          <el-pagination background layout="prev, pager, next" :total="filteredArticles.length"
                         :page-size="pageSize" v-model:current-page="pageNum" />
        </div>
      </div>

      <!-- 右：标签云侧栏 -->
      <aside class="tag-aside">
        <h2 class="aside-title"><el-icon><PriceTag /></el-icon> Tags</h2>
        <div class="tag-cloud">
          <button class="cloud-pill" :class="{ active: activeTagId === null }" @click="selectTag(null)">
            全部
          </button>
          <button v-for="tag in tags" :key="tag.id" class="cloud-pill"
                  :class="{ active: activeTagId === String(tag.id) }"
                  @click="selectTag(String(tag.id))">
            {{ tag.name }}<span class="pill-count" v-if="tagCounts[String(tag.id)]">{{ tagCounts[String(tag.id)] }}</span>
          </button>
        </div>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowRight, ChatDotRound, PriceTag, View } from '@element-plus/icons-vue'
import { formatEnDate, useArticleOverview, type OverviewArticle } from '@/composables/useArticleOverview'
import SmartImage from '@/components/media/SmartImage.vue'

const router = useRouter()
const route = useRoute()
const { loading, articles, tags, total, tagCounts, load } = useArticleOverview()

// 标签筛选：null = 全部；ID 按字符串比较
const activeTagId = ref<string | null>(null)
const pageNum = ref(1)
const pageSize = 8

const filteredArticles = computed(() => {
  if (activeTagId.value === null) return articles.value
  return articles.value.filter(a => String(a.tagId) === activeTagId.value)
})

const pagedArticles = computed(() => {
  const start = (pageNum.value - 1) * pageSize
  return filteredArticles.value.slice(start, start + pageSize)
})

// 读取 ?t= 标签 ID（全链路字符串，禁止 Number()）；对齐 /category?c=ID 的既有约定
const readQueryT = (): string | null => {
  const t = route.query.t
  return typeof t === 'string' && t !== '' ? t : null
}

// 用 URL 参数驱动筛选：仅接受存在的标签 ID，脏参数或无参数回落到"全部"
const applyTagQuery = (): void => {
  const id = readQueryT()
  const valid = id !== null && tags.value.some(tag => String(tag.id) === id)
  const next = valid ? (id as string) : null
  if (next !== activeTagId.value) selectTag(next)
}

const selectTag = (id: string | null): void => {
  activeTagId.value = id
  pageNum.value = 1
  // URL 与筛选状态保持同步：选中写 ?t=ID，"全部"清 t
  router.replace({ query: { ...route.query, t: id === null ? undefined : id } })
}

const goArticle = (article: OverviewArticle): void => {
  router.push({ path: '/article', query: { id: article.id } })
}

const goBack = (): void => {
  if (window.history.length > 1) router.back()
  else router.push('/')
}

onMounted(async () => {
  await load()
  applyTagQuery()
})

// 浏览器前进/后退或再次从首页点标签（同路由仅 query 变化）时同步筛选；selectTag 写回值与实际选中一致，不会形成循环
watch(() => route.query.t, () => {
  if (route.name === 'tags') applyTagQuery()
})
</script>

<style scoped>
.tags-page {
  max-width: 1240px;
  margin: 0 auto;
  padding: 24px 24px 60px;
  color: var(--articleFontColor);
}

/* ---------- 返回/前进按钮样式由 PageNavigation 组件统一实现 ---------- */
.page-back {
  margin-bottom: 40px;
}

/* ---------- 标题与副行 ---------- */
.page-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
}

.page-title {
  margin: 0;
  font-size: 40px;
  font-weight: 700;
  line-height: 1.2;
}

.head-count {
  font-size: 14px;
  color: var(--articleGreyFontColor);
  white-space: nowrap;
}

.head-count b {
  font-size: 24px;
  color: var(--articleFontColor);
  margin-right: 4px;
}

.page-sub {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin: 18px 0 30px;
  flex-wrap: wrap;
}

.sub-stat {
  font-size: 13px;
  color: var(--articleGreyFontColor);
}

.sub-links {
  display: flex;
  align-items: center;
  gap: 18px;
  margin-left: auto;
}

.text-link {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 600;
  color: var(--articleFontColor);
  cursor: pointer;
}

.text-link:hover {
  color: var(--themeBackground);
}

.link-circle {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: var(--background);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
}

/* ---------- 主体两栏 ---------- */
.page-body {
  display: flex;
  align-items: flex-start;
  gap: 40px;
}

.article-col {
  flex: 1;
  min-width: 0;
}

.tag-aside {
  width: 320px;
  flex-shrink: 0;
  position: sticky;
  top: 80px;
}

.aside-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 19px;
  font-weight: 700;
  margin: 4px 0 20px;
}

/* ---------- 文章卡片：复刻参考站 .post-preview ---------- */
.post-card {
  position: relative;
  min-height: 142px;
  padding: 22px 28px;
  overflow: hidden;
  border: 1px solid var(--borderColor);
  border-radius: 16px;
  background: var(--favoriteBg);
  color: var(--articleFontColor);
  cursor: pointer;
  margin-bottom: 26px;
  transition: background 0.25s, border-color 0.25s, color 0.25s;
}

.post-card:hover {
  border-color: color-mix(in srgb, var(--articleFontColor) 12%, var(--borderColor));
  background: color-mix(in srgb, var(--favoriteBg) 94%, var(--articleFontColor) 3%);
}

/* 封面：右侧 58% 满高平铺，半透明 + 向左渐隐蒙版，文字叠在其上 */
.post-cover {
  position: absolute;
  z-index: 0;
  top: 0;
  right: 0;
  width: 58%;
  height: 100%;
  object-fit: cover;
  opacity: 0.48;
  -webkit-mask-image: linear-gradient(to right, transparent 0%, #000 42%);
  mask-image: linear-gradient(to right, transparent 0%, #000 42%);
  transition: opacity 0.25s;
  pointer-events: none;
}

.post-card:hover .post-cover {
  opacity: 0.66;
}

.post-content {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 98px;
}

.post-card.has-cover .post-content {
  max-width: 62%;
}

.post-card:not(.has-cover) .post-content {
  max-width: calc(100% - 44px);
}

.post-date {
  color: var(--articleGreyFontColor);
  font-size: 13px;
  line-height: 1.3;
}

.post-title-row {
  display: block;
}

.post-title-row h2 {
  display: -webkit-box;
  min-width: 0;
  margin: 0;
  overflow: hidden;
  color: var(--articleFontColor);
  font-size: 20px;
  font-weight: 500;
  line-height: 1.35;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.post-summary {
  display: -webkit-box;
  margin: 0;
  overflow: hidden;
  color: var(--articleGreyFontColor);
  font-size: 15px;
  line-height: 1.55;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.post-meta {
  display: flex;
  align-items: center;
  gap: 12px;
  padding-top: 4px;
  color: var(--articleGreyFontColor);
  font-size: 13px;
  font-style: italic;
}

.post-meta span {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.post-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 4px;
}

.post-tag {
  min-height: 32px;
  padding: 0 12px;
  border: 1px solid var(--borderColor);
  border-radius: 8px;
  background: color-mix(in srgb, var(--favoriteBg) 92%, var(--articleFontColor) 3%);
  color: var(--articleFontColor);
  font-size: 14px;
  line-height: 1;
  cursor: pointer;
  transition: background 0.2s, border-color 0.2s, color 0.2s;
}

.post-tag:hover {
  border-color: color-mix(in srgb, var(--articleFontColor) 18%, var(--borderColor));
  background: color-mix(in srgb, var(--favoriteBg) 88%, var(--articleFontColor) 7%);
  color: var(--articleFontColor);
}

/* 右侧箭头：hover 时横线从右向左展开 */
.post-arrow {
  position: absolute;
  z-index: 2;
  top: 50%;
  right: 28px;
  transform: translateY(-50%);
  display: block;
  color: var(--articleGreyFontColor);
  transition: color 0.2s, transform 0.25s cubic-bezier(0.4, 0, 0.2, 1);
}

.arrow-line {
  opacity: 0;
  transform: translate(8px) scaleX(0);
  transform-origin: right center;
  transition: opacity 0.25s, transform 0.25s;
}

.post-card:hover .post-arrow {
  color: var(--articleFontColor);
  transform: translate(3px, -50%);
}

.post-card:hover .arrow-line {
  opacity: 1;
  transform: translate(1px) scaleX(1);
}

/* ---------- 标签云：浅灰底圆角矩形，选中描边 ---------- */
.tag-cloud {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.cloud-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 9px 16px;
  border-radius: 11px;
  border: 1px solid transparent;
  background: var(--borderColor);
  color: var(--articleFontColor);
  font-size: 13.5px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.cloud-pill:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
}

.cloud-pill.active {
  background: var(--favoriteBg);
  border-color: var(--articleFontColor);
  font-weight: 600;
}

.pill-count {
  font-size: 12px;
  opacity: 0.65;
}

.pagination-wrap {
  display: flex;
  justify-content: center;
  margin-top: 34px;
}

/* ---------- 响应式 ---------- */
@media screen and (max-width: 1100px) {
  .page-body {
    flex-direction: column-reverse;
  }

  .tag-aside {
    width: 100%;
    position: static;
  }
}

@media screen and (max-width: 720px) {
  .post-cover {
    display: none;
  }

  .post-arrow {
    display: none;
  }

  .post-card.has-cover .post-content {
    max-width: 100%;
  }

  .page-title {
    font-size: 30px;
  }
}
</style>
