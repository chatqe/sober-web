<template>
  <div>
    <div class="travel-container">
      <!-- 封面 -->
      <div class="travel-header my-animation-slide-top">
        <!-- 背景图片 -->
        <video class="index-video" autoplay muted loop
               :src="$constant.favoriteVideo">
        </video>
        <div style="position: absolute;left: 0;top: 0;padding: 5px 20px">
          <!-- 标题 -->
          <div style="color: var(--white);margin: 0 10px">
            <div style="line-height: 2 ;margin-top: 12px">
              时光相册
            </div>
            <div style="font-size: 22px;font-weight: bold;line-height: 2;margin-top: 15px">
              每一张照片都是一次美好的记忆
            </div>
          </div>
        </div>
      </div>

      <div class="travel-content my-animation-slide-bottom">
        <PhotoAlbum />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { inject } from 'vue'
import type { AppConstants } from '@/types'
import PhotoAlbum from '@/components/business/travel/PhotoAlbum.vue'

const $constant = inject<AppConstants>('$constant')!
</script>

<style scoped>

  .travel-container {
    padding: 25px;
    /*background: var(--favoriteBg);*/
  }

  .travel-header {
    margin: 60px auto 30px;
    height: 120px;
    position: relative;
    overflow: hidden;
    border-radius: 20px;
    max-width: 1200px;
    color: var(--white);
    user-select: none;
  }

  .index-video {
    width: 100%;
    height: 100%;
    object-fit: cover;
    background: var(--lightGreen);
  }

  .travel-content {
    margin: 0 auto;
    max-width: 1200px;
  }

</style>
