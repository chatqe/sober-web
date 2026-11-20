<template>
  <div class="category-page my-animation-slide-top">
    <!-- 顶栏：返回 + 分类斜杠筛选 + 跳转标签（复刻参考站 /category 页头） -->
    <div class="page-top">
      <PageNavigation direction="back" label="Back" @click="goBack"/>

      <nav class="cate-tabs" v-if="!loading">
        <span class="cate-tab" :class="{ active: activeCategoryId === null }" @click="selectCategory(null)">最新</span>
        <template v-for="cate in categories" :key="cate.id">
          <span class="tab-sep">/</span>
          <span class="cate-tab" :class="{ active: activeCategoryId === String(cate.id) }"
                @click="selectCategory(String(cate.id))">{{ cate.name }}</span>
        </template>
      </nav>

      <div class="top-right">
        <PageNavigation direction="forward" label="View all tags" to="/tags"/>
      </div>
    </div>

    <!-- 文章卡片网格 -->
    <div class="card-grid" v-loading="loading">
      <div v-for="article in filteredArticles" :key="article.id"
           class="post-card" @click="goArticle(article)">
        <div class="card-cover" v-if="article.articleCover">
          <SmartImage :src="article.articleCover" sizes="(max-width: 720px) 100vw, (max-width: 1000px) 50vw, 25vw"/>
        </div>
        <div class="card-body">
          <div class="card-title">{{ article.articleTitle }}</div>
          <div class="card-meta">
            <span class="top-badge" v-if="article.recommendStatus"><el-icon><Top /></el-icon>置顶</span>
            <span class="cate-badge" :style="{ color: badgeColor(article.categoryId), borderColor: badgeColor(article.categoryId) }"
                  v-if="article.category?.name">{{ article.category.name }}</span>
            <span class="meta-date">{{ toSlashDate(article.createTime) }}</span>
            <span class="tag-chip" v-if="article.tag?.name">{{ article.tag.name }}</span>
            <span class="meta-views"><el-icon><View /></el-icon>{{ article.viewCount ?? 0 }}</span>
          </div>
        </div>
      </div>

      <EmptyState v-if="!loading && filteredArticles.length === 0" description="该分类下暂无文章" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Top, View } from '@element-plus/icons-vue'
import { useArticleOverview, toSlashDate, type OverviewArticle } from '@/composables/useArticleOverview'
import SmartImage from '@/components/media/SmartImage.vue'

const route = useRoute()
const router = useRouter()
const { loading, articles, categories, load } = useArticleOverview()

// 分类筛选：null = 最新（全部）；ID 全链路字符串，来自 ?c= 查询参数，禁止 Number()
const readQueryC = (): string | null => {
  const c = route.query.c
  return typeof c === 'string' && c !== '' ? c : null
}
const activeCategoryId = ref<string | null>(readQueryC())

// 浏览器前进/后退或外部链接改动 URL 时同步筛选
watch(() => route.query.c, () => {
  activeCategoryId.value = readQueryC()
})

// 参考站口径：置顶（推荐）文章排在时间序前面
const sortedArticles = computed(() => {
  return [...articles.value].sort((a, b) => Number(!!b.recommendStatus) - Number(!!a.recommendStatus))
})

const filteredArticles = computed(() => {
  if (activeCategoryId.value === null) return sortedArticles.value
  return sortedArticles.value.filter(a => String(a.categoryId) === activeCategoryId.value)
})

// 分类徽标颜色：按分类在列表中的位次从色板轮换，保证同分类颜色稳定
const PALETTE = ['#837bc7', '#ee7752', '#e73c7e', '#23a6d5', '#23d5ab', '#7b8cbe']
const badgeColor = (categoryId?: string): string => {
  if (categoryId == null) return PALETTE[0]
  const idx = categories.value.findIndex(c => String(c.id) === String(categoryId))
  return PALETTE[(idx < 0 ? 0 : idx) % PALETTE.length]
}

// 切换分类时同步 URL（replace 避免 tab 点击堆历史）
const selectCategory = (id: string | null): void => {
  activeCategoryId.value = id
  router.replace({ path: '/category', query: id ? { c: id } : {} })
}

const goArticle = (article: OverviewArticle): void => {
  router.push({ path: '/article', query: { id: article.id } })
}

const goBack = (): void => {
  if (window.history.length > 1) router.back()
  else router.push('/collection')
}

onMounted(load)
</script>

<style scoped>
.category-page {
  max-width: 1240px;
  margin: 0 auto;
  padding: 24px 24px 60px;
  color: var(--articleFontColor);
}

/* ---------- 顶栏 ---------- */
.page-top {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 30px;
}

.cate-tabs {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 4px;
  font-size: 14.5px;
}

.cate-tab {
  cursor: pointer;
  padding: 4px 6px;
  border-radius: 6px;
  color: var(--articleGreyFontColor);
  transition: color 0.2s ease;
  white-space: nowrap;
}

.cate-tab:hover {
  color: var(--articleFontColor);
}

.cate-tab.active {
  color: var(--articleFontColor);
  font-weight: 700;
}

.tab-sep {
  color: var(--articleGreyFontColor);
  opacity: 0.6;
  user-select: none;
}

.top-right {
  margin-left: auto;
}

/* ---------- 卡片网格 ---------- */
.card-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 22px;
  min-height: 300px;
}

.post-card {
  border: 1px solid var(--borderColor);
  border-radius: 12px;
  background: var(--favoriteBg);
  overflow: hidden;
  cursor: pointer;
  transition: box-shadow 0.25s ease, transform 0.25s ease, border-color 0.25s ease;
}

.post-card:hover {
  border-color: var(--themeBackground);
  box-shadow: 0 10px 26px rgba(0, 0, 0, 0.09);
  transform: translateY(-3px);
}

.card-cover {
  height: 150px;
  overflow: hidden;
}

.card-cover img.smart-image {
  width: 100%;
  height: 100%;
  transition: transform 0.4s ease;
}

.post-card:hover .card-cover img.smart-image {
  transform: scale(1.05);
}

.card-body {
  padding: 14px 14px 16px;
}

.card-title {
  font-size: 15.5px;
  font-weight: 700;
  line-height: 1.5;
  min-height: 2.9em;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  margin-bottom: 12px;
}

.card-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 12px;
  color: var(--articleGreyFontColor);
}

.top-badge {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  color: #e73c7e;
  font-weight: 600;
}

.cate-badge {
  padding: 1px 7px;
  border: 1px solid;
  border-radius: 5px;
  font-size: 11.5px;
}

.meta-date {
  white-space: nowrap;
}

.tag-chip {
  padding: 1px 7px;
  border-radius: 5px;
  background: var(--borderColor);
  color: var(--articleGreyFontColor);
  font-size: 11.5px;
  max-width: 64px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.meta-views {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  margin-left: auto;
}

/* ---------- 响应式 ---------- */
@media screen and (max-width: 1400px) {
  .card-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media screen and (max-width: 1000px) {
  .card-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .cate-tabs {
    order: 3;
    width: 100%;
    justify-content: flex-start;
  }
}

@media screen and (max-width: 640px) {
  .card-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
