<template>
  <div class="collection-page my-animation-slide-top">
    <!-- 标题行：Collections + N categories（复刻参考站 stats-heading） -->
    <header class="stats-heading">
      <h1>Collections</h1>
      <p class="heading-count"><span class="count-number">{{ categories.length }}</span><span>categories</span></p>
    </header>

    <!-- 分类卡片网格：封面 16:9 + 底部渐变叠标题描述 + 右上篇数胶囊 + View Collection 底栏 -->
    <div class="collection-grid" v-loading="loading">
      <router-link v-for="cate in categories" :key="cate.id" class="collection-card"
                   :to="{ path: '/category', query: { c: String(cate.id) } }"
                   :aria-label="`查看分类：${cate.name}`">
        <div class="card-media">
          <SmartImage v-if="coverOf(String(cate.id))" :src="coverOf(String(cate.id)) || ''"
                      :alt="cate.name" sizes="(max-width: 720px) 100vw, 400px"/>
        </div>
        <div class="card-overlay">
          <h2>{{ cate.name }}</h2>
          <p class="card-desc" v-if="cate.desc">{{ cate.desc }}</p>
        </div>
        <span class="card-count">{{ categoryCounts[String(cate.id)] ?? 0 }} 篇</span>
        <div class="card-footer">
          <span>View Collection</span>
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor"
               stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polyline points="9 18 15 12 9 6"/>
          </svg>
        </div>
      </router-link>

      <EmptyState v-if="!loading && categories.length === 0" description="暂无分类" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useArticleOverview } from '@/composables/useArticleOverview'
import SmartImage from '@/components/media/SmartImage.vue'

const { loading, articles, categories, categoryCounts, load } = useArticleOverview()

// 卡片封面：取该分类下第一篇文章的封面（后端空封面已有随机兜底）；无文章时留纯色底
const coverOf = (categoryId: string): string | undefined => {
  const hit = articles.value.find(a => String(a.categoryId) === categoryId)
  return hit?.articleCover
}

onMounted(load)
</script>

<style scoped>
/* 以下规则逐条复刻参考站 .collection-page / .collection-card 提取样式，颜色映射到主题变量 */
.collection-page {
  max-width: 1200px;
  margin: 0 auto;
  padding: 32px 24px 64px;
  color: var(--articleFontColor);
}

.stats-heading {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  padding: 20px 0 24px;
}

.stats-heading h1 {
  margin: 0;
  color: var(--articleFontColor);
  font-size: 26px;
  font-weight: 500;
  line-height: 1.15;
}

.heading-count {
  display: inline-flex;
  align-items: baseline;
  gap: 6px;
  margin: 0;
  color: var(--articleGreyFontColor);
  font-size: 14px;
  font-weight: 500;
  white-space: nowrap;
}

.heading-count .count-number {
  color: var(--articleFontColor);
  font-size: 22px;
  font-weight: 700;
}

.collection-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 20px;
  min-height: 300px;
}

.collection-card {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: auto auto;
  color: inherit;
  text-decoration: none;
  overflow: hidden;
  border: 1px solid var(--borderColor);
  border-radius: 14px;
  background: var(--favoriteBg);
  cursor: pointer;
  transition: transform 0.25s, box-shadow 0.25s, border-color 0.25s;
}

.collection-card:hover {
  transform: translateY(-3px);
  border-color: color-mix(in srgb, var(--themeBackground) 45%, var(--borderColor));
  box-shadow: 0 14px 32px color-mix(in srgb, var(--articleFontColor) 10%, transparent);
}

.collection-card:focus-visible {
  outline: 2px solid var(--themeBackground);
  outline-offset: 3px;
}

.card-media {
  grid-area: 1 / 1;
  position: relative;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  background: var(--borderColor);
}

.card-media img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.4s;
}

.collection-card:hover .card-media img {
  transform: scale(1.04);
}

.card-overlay {
  grid-area: 1 / 1;
  align-self: end;
  z-index: 1;
  min-width: 0;
  padding: 32px 14px 12px;
  background: linear-gradient(transparent, rgba(0, 0, 0, 0.62));
  color: #fff;
}

.card-overlay h2 {
  margin: 0;
  font-size: 17px;
  font-weight: 600;
  line-height: 1.35;
}

.card-desc {
  margin: 4px 0 0;
  font-size: 12px;
  line-height: 1.45;
  opacity: 0.88;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.card-count {
  grid-area: 1 / 1;
  place-self: start end;
  z-index: 1;
  margin: 10px;
  padding: 3px 9px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.5);
  color: #fff;
  font-size: 11px;
  backdrop-filter: blur(4px);
}

.card-footer {
  grid-area: 2 / 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 14px;
  border-top: 1px solid var(--borderColor);
  color: var(--articleGreyFontColor);
  font-size: 13px;
  transition: color 0.2s;
}

.collection-card:hover .card-footer {
  color: var(--themeBackground);
}
</style>
