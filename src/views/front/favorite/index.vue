<template>
  <div>
    <div class="favorite-container">
      <!-- 封面 -->
      <div class="favorite-header my-animation-slide-top">
        <video class="index-video" autoplay muted loop playsinline aria-hidden="true"
               :src="$constant.favoriteVideo">
        </video>
        <div class="favorite-caption">
          <!-- 标题 -->
          <div style="color: var(--white);margin: 0 10px">
            <div style="line-height: 2 ;margin-top: 12px">
              {{ favVideoInfo.title }}
            </div>
            <div style="font-size: 22px;font-weight: bold;line-height: 2;margin-top: 15px">
              {{ favVideoInfo.desc }}
            </div>
          </div>
        </div>
      </div>

      <!-- 内容 -->
      <div class="favorite-content">
        <router-view/>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, inject } from 'vue'
import { useRoute } from 'vue-router'
import type { AppConstants } from '@/types'

const $constant = inject<AppConstants>('$constant')!
const route = useRoute()
const favVideoInfo = computed(() => ({
  title: '百宝箱',
  desc: route.name === 'favMusic' ? '音乐与歌单' : route.name === 'favCollect' ? '我的收藏夹' : '留下你的网站吧,嘻嘻嘻',
}))
</script>

<style scoped>

.favorite-container {
  padding: 25px;
}

.favorite-header {
  margin: 60px auto 30px;
  height: 120px;
  position: relative;
  overflow: hidden;
  border-radius: 20px;
  max-width: 1200px;
}

.favorite-caption {
  position: absolute;
  inset: 0;
  padding: 5px 20px;
  background: linear-gradient(95deg, rgb(10 25 47 / 64%), rgb(10 25 47 / 32%) 70%, transparent);
  text-shadow: 0 1px 4px rgb(0 0 0 / 32%);
}

.index-video {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.favorite-content {
  margin: 0 auto;
  max-width: 1200px;
}

@media (max-width: 600px) {
  .favorite-container { padding: 16px; }
  .favorite-header { height: 150px; }
}
</style>