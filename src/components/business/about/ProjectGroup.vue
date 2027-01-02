<template>
  <section class="project-group">
    <h2 class="project-group-title">{{ title }}</h2>
    <div v-if="cards.length" class="project-cards">
      <a v-for="item in cards" :key="item.id" class="project-card" :href="item.url"
         :target="item.url.startsWith('/') ? undefined : '_blank'" rel="noopener noreferrer">
        <el-icon class="project-card-corner" aria-hidden="true">
          <Share v-if="title === 'Programs'" />
          <Document v-else />
        </el-icon>
        <span class="project-card-title">{{ item.title }}</span>
        <span v-if="item.introduction" class="project-card-desc">{{ item.introduction }}</span>
        <span class="project-card-link">
          <el-icon aria-hidden="true"><Link /></el-icon>
          {{ item.url.startsWith('/') ? '站内入口' : '打开链接 ↗' }}
        </span>
      </a>
    </div>
    <ContentState v-if="loading" compact loading text="正在加载…" />
    <ContentState v-else-if="failed" compact retry :text="title + ' 加载失败'" @retry="load" />
    <button v-else-if="hasMore" class="project-more" type="button" @click="load">加载更多</button>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { ElIcon } from 'element-plus'
import { Link, Document, Share } from '@element-plus/icons-vue'
import ContentState from '@/components/base/ContentState.vue'
import { getAboutProjects, type ProjectItem } from '@/api/modules/about'
import type { ProjectSection } from '@/utils/aboutResources'

const props = defineProps<{ title: ProjectSection; fallback: ProjectItem }>()
const items = ref<ProjectItem[]>([])
const loading = ref(true)
const failed = ref(false)
const hasMore = ref(false)
let page = 1
const cards = computed(() => items.value.length || loading.value || failed.value || hasMore.value
  ? items.value : [props.fallback])

async function load() {
  failed.value = false
  loading.value = true
  try {
    const result = await getAboutProjects(props.title, page)
    items.value.push(...result.list)
    hasMore.value = result.hasMore
    page++
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}
onMounted(load)
</script>

<style scoped>
.project-group {
  margin: 30px 0;
}

.project-group-title {
  font-size: 28px;
  font-weight: 600;
  margin-bottom: 10px;
  letter-spacing: 1px;
}

.project-cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 280px), 1fr));
  gap: 16px;
}

.project-card {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  box-sizing: border-box;
  min-width: 0;
  min-height: 130px;
  color: var(--fontColor);
  overflow-wrap: anywhere;
  text-decoration: none;
  background: var(--card-bg);
  border-radius: 12px;
  padding: 18px 20px;
}

/* 彩虹渐变描边：常显（对齐 ragnote 卡片风格） */
.project-card::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: 12px;
  padding: 1.5px;
  background: conic-gradient(from 180deg, #f472b6, #fb923c, #facc15, #4ade80, #22d3ee, #818cf8, #e879f9, #f472b6);
  -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  mask-composite: exclude;
  pointer-events: none;
}

.project-card-corner {
  position: absolute;
  top: 14px;
  right: 14px;
  font-size: 16px;
  color: var(--fontColor);
}

.project-card-title {
  padding-right: 22px;
  font-size: 17px;
  font-weight: 600;
}
.project-card:hover .project-card-title,
.project-card:focus-visible .project-card-title { text-decoration: underline; }
.project-card-desc {
  margin: 8px 0;
  color: var(--articleGreyFontColor);
  font-size: 14px;
  line-height: 1.5;
}
.project-card-link {
  margin-top: auto;
  padding-top: 10px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--articleGreyFontColor);
  font-size: 13px;
}
.project-more {
  display: block;
  margin: 12px auto;
  padding: 6px 12px;
  border: 0;
  border-radius: 8px;
  background: var(--maxMaxLightGray);
  color: var(--fontColor);
  cursor: pointer;
}
</style>
