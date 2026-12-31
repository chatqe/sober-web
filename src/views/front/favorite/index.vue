<template>
  <div>
    <div class="favorite-container">
      <!-- 封面 -->
      <div class="favorite-header my-animation-slide-top">
        <video class="index-video" autoplay muted loop
               :src="$constant.favoriteVideo">
        </video>
        <div style="position: absolute;left: 0;top: 0;padding: 5px 20px">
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
import { inject } from 'vue'
import type { AppConstants } from '@/types'

const $constant = inject<AppConstants>('$constant')!
const favVideoInfo = { title: '百宝箱', desc: '留下你的网站吧,嘻嘻嘻' }
</script>

<style scoped>

.favorite-container {
  padding: 25px;
 /* background: var(--favoriteBg);*/
}

.favorite-header {
  margin: 60px auto 30px;
  height: 120px;
  position: relative;
  overflow: hidden;
  border-radius: 20px;
  max-width: 1200px;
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