<template>
  <div v-if="!isEmpty(items)" class="project-group">
    <h2 class="project-group-title">{{ title }}</h2>
    <div class="project-cards">
      <div
        v-for="item in items"
        :key="item.id ?? item.title"
        class="project-card"
      >
        <!-- 右上角角标图标（对齐 ragnote：Programs 分支图标 / Learnings 文档图标） -->
        <el-icon class="project-card-corner">
          <Share v-if="cornerIcon === 'branch'" />
          <Document v-else />
        </el-icon>

        <div class="project-card-main">
          <div class="project-card-title" @click="openUrl(item.url)">
            {{ item.title }}
            <el-icon v-if="item.url"><Link /></el-icon>
          </div>
          <div class="project-card-desc">{{ item.introduction }}</div>
        </div>

        <div class="project-card-links">
          <el-button
            v-if="item.url"
            circle
            size="small"
            title="源码"
            @click="openUrl(item.url)"
          >
            <el-icon><Link /></el-icon>
          </el-button>
          <el-button
            v-if="!$common.isEmpty(item.demonstration)"
            circle
            size="small"
            title="演示"
            @click="openUrl(item.demonstration)"
          >
            <el-icon><View /></el-icon>
          </el-button>
          <el-button
            v-if="!$common.isEmpty(item.docs)"
            circle
            size="small"
            title="文档"
            @click="openUrl(item.docs)"
          >
            <el-icon><Document /></el-icon>
          </el-button>
        </div>
      </div>
    </div>
  </div>
  <div v-else class="project-empty">
    <el-empty :description="emptyText" :image-size="60" />
  </div>
</template>

<script setup lang="ts">
import { ElButton } from 'element-plus'
import { Link, View, Document, Share } from '@element-plus/icons-vue'
import { useCommon } from '@/composables/useCommon'

interface ProjectItem {
  id?: number
  title?: string
  url?: string
  introduction?: string
  /** 扩展字段（资源路径 extraJson 里配置），没有则不渲染对应按钮 */
  demonstration?: string
  docs?: string
  [key: string]: any
}

const props = withDefaults(defineProps<{
  title: string
  items: ProjectItem[]
  emptyText?: string
  /** 右上角角标图标：branch = 分支图标，其余默认文档图标 */
  cornerIcon?: 'branch' | 'doc'
}>(), {
  items: () => [],
  emptyText: '暂无数据',
  cornerIcon: 'doc',
})

const $common = useCommon()
const isEmpty = $common.isEmpty

function openUrl(url?: string): void {
  if (url) window.open(url, '_blank', 'noopener')
}</script>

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
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 16px;
}

.project-card {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-height: 130px;
  background: var(--white);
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

.project-card-main {
  flex: 1;
}

.project-card-title {
  font-size: 17px;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.project-card-title:hover {
  color: var(--lightGreen);
}

.project-card-desc {
  margin-top: 10px;
  font-size: 14px;
  line-height: 1.5;
  color: var(--greyFont);
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.project-card-links {
  display: flex;
  gap: 8px;
  margin-top: 14px;
}

/* 灰底圆形链接按钮（对齐 ragnote） */
.project-card-links .el-button.is-circle {
  width: 30px;
  height: 30px;
  border: none;
  background: var(--maxMaxLightGray, #f0f0f0);
  color: var(--fontColor);
  transition: background-color 0.2s, color 0.2s;
}

.project-card-links .el-button.is-circle:hover {
  background: var(--lightGray, #e4e4e4);
  color: var(--themeBackground);
}

.project-empty {
  padding: 20px 0;
}
</style>
