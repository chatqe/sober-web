<script setup lang="ts">
import { listCollect } from '@/api/modules/webInfo'
import { useGroupedLinks } from '@/composables/useGroupedLinks'
import EmptyState from '@/components/base/EmptyState.vue'

const { groups: collects, loading, failed, load: getCollect } = useGroupedLinks(listCollect)
defineExpose({ getCollect })
</script>

<template>

  <!-- 收藏夹 -->
  <div v-if="loading" role="status">正在加载收藏夹…</div>
  <el-button v-else-if="failed" @click="getCollect">加载失败，点击重试</el-button>
  <div v-else-if="Object.keys(collects).length" class="my-animation-hideToShow">
    <div v-for="(value, key) in collects" :key="key" style="margin-top: 20px">
      <div class="collect-classify">
        {{key}}
      </div>
      <div class="favorite-item-wrap">
        <a v-for="item in value" :key="item.id ?? item.url" :href="item.url" target="_blank" rel="noopener noreferrer" class="favorite-item">
          <div>
            <el-avatar class="favorite-item-image" :size="60"
                       :src="item.cover">
            </el-avatar>
          </div>
          <div style="width: calc(100% - 80px)">
            <div class="favorite-item-title">
              {{item.title}}
            </div>
            <div class="favorite-item-introduction">
              {{item.introduction}}
            </div>
          </div>
        </a>
      </div>
    </div>
  </div>

  <EmptyState v-else />
</template>

<style scoped>
.collect-classify {
  font-size: 28px;
  font-weight: bold;
  margin-bottom: 10px;
}

.favorite-item-wrap {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 250px), 1fr));
  gap: 20px;
}

.favorite-item {
  transition: all 0.3s;
  border-radius: 12px;
  box-shadow: 0 8px 16px -4px #2c2d300c;
  background: var(--background);
  display: flex;
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
  height: 90px;
  overflow: hidden;
  padding: 15px;
  cursor: pointer;
}

.favorite-item:hover {
  background: #425AEF;
  color: var(--white);
}

.favorite-item:hover .favorite-item-image {
  transition: all 0.6s;
  width: 0 !important;
  height: 0 !important;
  opacity: 0;
  margin-right: 0;
}

.favorite-item:hover div:nth-child(2) {
  width: 100% !important;
}

.favorite-item-image {
  margin-right: 20px;
  transition: all 0.3s;
}

.favorite-item-title {
  font-size: 19px;
  font-weight: bold;
  white-space: nowrap;
  text-overflow: ellipsis;
  overflow: hidden;
  margin-bottom: 5px;
}

.favorite-item-introduction {
  opacity: 0.7;
  font-weight: bold;
  letter-spacing: 1px;
  font-size: 14px;
  line-height: 1.2;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}
</style>