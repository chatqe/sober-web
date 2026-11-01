<template>
  <div>
    <div class="friend-wrap">
      <div class="friend-main">
        <div @click="clickLetter()" class="form-wrap" ref="formWrapRef" :style="{height: formHeight, top: formTop}">
          <!-- 信封上面 -->
          <img class="before-img" :src="$constant.friendLetterTop" style="width: 100%"/>
          <!-- 信 -->
          <div class="envelope" style="animation: hideToShow 2s">
            <div class="form-main">
              <img :src="$constant.friendLetterMiddle" style="width: 100%"/>
              <div>
                <h3 style="text-align: center">有朋自远方来</h3>
                <div>
                  <div class="myCenter form-friend">
                    <div class="user-title">
                      <div>名称：</div>
                      <div>简介：</div>
                      <div>封面：</div>
                      <div>网址：</div>
                    </div>
                    <div class="user-content">
                      <div>
                        <el-input maxlength="30" v-model="friend.title"></el-input>
                      </div>
                      <div>
                        <el-input maxlength="120" v-model="friend.introduction"></el-input>
                      </div>
                      <div>
                        <el-input maxlength="200" v-model="friend.cover"></el-input>
                      </div>
                      <div>
                        <el-input maxlength="200" v-model="friend.url"></el-input>
                      </div>
                    </div>
                  </div>
                  <div class="myCenter" style="margin-top: 20px">
                    <proButton :info="'提交'"
                               @click.stop="submitFriend()"
                               :before="$constant.before_color_2"
                               :after="$constant.after_color_2">
                    </proButton>
                  </div>
                </div>
                <div>
                  <img :src="$constant.friendLetterBiLi" style="width: 100%;margin: 5px auto"/>
                </div>
                <p style="font-size: 12px;text-align: center;color: #999">欢迎交换友链</p>
              </div>
            </div>
          </div>
          <img class="after-img" :src="$constant.friendLetterBottom" style="width: 100%"/>
        </div>

        <div style="font-size: 20px;font-weight: bold;margin-top: 40px">🌸本站信息</div>
        <div>
          <blockquote>
            <div>网站名称: {{$constant.friendWebName}}</div>
            <div>网址: {{$constant.friendUrl}}</div>
            <div>头像: {{$constant.friendAvatar}}</div>
            <div>描述: {{$constant.friendIntroduction}}</div>
            <div>网站封面: {{$constant.friendCover}}</div>
          </blockquote>
        </div>
        <div style="font-size: 20px;font-weight: bold">🌸申请方式</div>
        <div>
          <blockquote>
            <div>点击上方信封✨✨✨</div>
            <div>不会添加带有广告营销和没有实质性内容的友链🚫🚫🚫</div>
            <div>申请之前请将本网站添加为您的友链哦🎟️🎟️🎟️</div>
          </blockquote>
        </div>

        <hr>

        <h2 style="margin-top: 60px">♥️青出于蓝</h2>
        <card :resourcePathList="friendList['♥️青出于蓝']" @clickResourcePath="clickFriend"></card>

        <hr>

        <h2 style="margin-top: 60px">🥇友情链接</h2>
        <card :resourcePathList="friendList['🥇友情链接']" @clickResourcePath="clickFriend"></card>
      </div>
    </div>

  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, inject } from 'vue'
import type { Ref } from 'vue'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores'
import { webApi } from '@/api/index.js'
import card from '../../../components/business/resource/Card.vue'
import proButton from '../../../components/base/ProButton.vue'
import Favorite from "@/views/front/favorite/index.vue"
import MyFooter from "@/components/business/MyFooter.vue"
import type { CommonUtils, AppConstants, ResourcePath } from '@/types';

// 获取注入的全局属性
const $common: CommonUtils = inject('$common')!
const $constant: AppConstants = inject('$constant')!

// 状态管理
const userStore = useUserStore()

// 组件
const components = {
  card,
  proButton
}

// 定义数据类型
interface Friend {
  title: string
  introduction: string
  cover: string
  url: string
}

interface FriendData {
  [key: string]: ResourcePath[]
}

// 响应式数据
const friendList: Ref<FriendData> = ref({})
const friend: Ref<Friend> = ref({
  title: "",
  introduction: "",
  cover: "",
  url: ""
})
const formWrapRef: Ref<HTMLElement | null> = ref(null)

// 响应式数据
const formHeight: Ref<string> = ref('447px')
const formTop: Ref<string> = ref('0')
const isMobile: Ref<boolean> = ref(window.innerWidth < 700)

const clickLetter = (): void => {
  if (isMobile.value) {
    formHeight.value = '1000px'
  } else {
    formHeight.value = '1150px'
  }
  formTop.value = '-200px'
}

// 方法
defineExpose({
  clickLetter,
  submitFriend,
  clickFriend,
  getFriends
})



async function submitFriend(): Promise<void> {
  if ($common.isEmpty(userStore.currentUser)) {
    ElMessage.error("请先登录！")
    return
  }

  if (friend.value.title.trim() === "") {
    ElMessage.warning("你还没写名称呢~")
    return
  }

  if (friend.value.introduction.trim() === "") {
    ElMessage.warning("你还没写简介呢~")
    return
  }

  if (friend.value.cover.trim() === "") {
    ElMessage.warning("你还没设置封面呢~")
    return
  }

  if (friend.value.url.trim() === "") {
    ElMessage.warning("你还没写网址呢~")
    return
  }

  try {
    await webApi.saveFriend(friend.value)
    // 恢复默认样式
    formHeight.value = '447px'
    formTop.value = '0'
    ElMessage.success('提交成功，待管理员审核！')
  } catch (error: any) {
    ElMessage.error(error.message)
  }
}

function clickFriend(path: string): void {
  window.open(path)
}

async function getFriends(): Promise<void> {
  try {
    const res = await webApi.listFriend()
    if (!res) return
    if (!res.length) return
    friendList.value = res as FriendData
  } catch (error: any) {
    ElMessage.error(error.message)
  }
}

// 生命周期
onMounted(() => {
  getFriends()
})
</script>

<style scoped>

  .friend-main {
    max-width: 1200px;
    margin: 40px auto;
    border-radius: 10px;
    padding: 40px;
    /* 原 rgba(255,255,255,.85) 硬编码白底，深色下整块泛白；卡片语义走 --card-bg（深色块已对位暗底） */
    background: var(--card-bg);
  }

  .friend-main h2 {
    font-size: 20px;
  }

  hr {
    position: relative;
    margin: 40px auto;
    border: 2px dashed var(--lightGreen);
    overflow: visible;
  }

  hr:before {
    position: absolute;
    top: -14px;
    left: 5%;
    color: var(--lightGreen);
    content: '❄';
    font-size: 30px;
    line-height: 1;
    transition: all 1s ease-in-out;
  }

  hr:hover:before {
    left: calc(95% - 20px);
  }

  .form-wrap {
    margin: 0 auto;
    overflow: hidden;
    width: 530px;
    height: 447px;
    position: relative;
    top: 0;
    transition: all 1s ease-in-out .3s;
    z-index: 0;
    cursor: pointer;
  }


  .before-img {
    position: absolute;
    bottom: 126px;
    left: 0;
    background-repeat: no-repeat;
    width: 530px;
    height: 317px;
    z-index: -100;
  }

  .after-img {
    position: absolute;
    bottom: -2px;
    left: 0;
    background-repeat: no-repeat;
    width: 530px;
    height: 259px;
    z-index: 100;
  }

  .friend-wrap {
    color: var(--articleFontColor); /* 原 var(--black) 不随主题翻转，已语义化 */
  }

  .envelope {
    position: relative;
    margin: 0 auto;
    transition: all 1s ease-in-out .3s;
    padding: 200px 20px 20px;
  }

  .form-main {
    background: var(--favoriteBg); /* 原 var(--white) 恒白，深色下表单底板刺眼；卡片底语义化 */
    margin: 0 auto;
    border-radius: 10px;
    overflow: hidden;
  }


  .user-title {
    text-align: right;
    user-select: none;
  }

  .user-content {
    text-align: left;
  }

  .user-title div {
    height: 55px;
    line-height: 55px;
    text-align: center;
  }

  .user-content > div {
    height: 55px;
    display: flex;
    align-items: center;
  }

  .user-content ::v-deep(.el-input__inner) {
    border: none;
    height: 35px;
    background: var(--whiteMask);
  }

  .form-friend {
    margin-top: 12px;
    background-color: var(--maxLightGray); /* 原 #eee/#ddd 硬编码浅灰，语义化后深色自动对位 */
    border: var(--lightGray) 1px solid;
    padding: 20px 0;
  }

  blockquote {
    line-height: 2;
    border-left: 0.2rem solid #ed6ea0;
    padding: 10px 1rem;
    background-color: #ffe6fa;
    border-radius: 4px;
    margin: 20px auto;
    color: var(--maxGreyFont);
  }

  @media screen and (max-width: 700px) {
    .form-wrap {
      width: auto;
    }

    .before-img {
      width: auto;
    }

    .after-img {
      width: auto;
    }
  }

  @media screen and (max-width: 500px) {
    .friend-main {
      padding: 40px 15px;
    }
  }
</style>