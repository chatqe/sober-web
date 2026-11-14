<template>
  <div>
    <!-- 占满首屏的定位容器：页面内容全为 fixed/absolute 不参与文档流，
         没有本层时页脚会贴在导航下方（用户反馈：底部容器跑到顶上）；
         现由本层提供 100vh 流内高度，弹幕与输入框改为相对本层定位，页脚回到首屏之下 -->
    <div class="danmaku-stage">
      <!-- 背景统一由布局层唯一 BackgroundLayer 渲染（单层背景规格）；
           本层仅纯暗化蒙版保证弹幕白字在亮背景图上可读，不再自绘任何图/色层 -->
      <div class="danmaku-dim" aria-hidden="true"></div>
      <!-- 输入框 -->
      <div class="danmaku-in" style="text-align: center">
        <h2 class="danmaku-title">弹幕</h2>
        <div>
          <input class="danmaku-input"
                 type="text"
                 style="outline: none;width: 70%"
                 placeholder="留下点什么啦~"
                 v-model="messageContent"
                 @click="show = true"
                 maxlength="60"/>
          <button v-show="show"
                  style="margin-left: 12px;cursor: pointer;width: 20%"
                  @click="submitMessage"
                  class="danmaku-input">发射
          </button>
        </div>
      </div>
      <!-- 弹幕 -->
      <div class="danmaku-container">
        <vue-danmaku class="danmaku"
                     ref="danmaku"
                     v-model:danmus="barrageList"
                     :isSuspend="true"
                     :top="6" useSlot loop
                     :speeds="110"
                     :randomChannel="true">
          <template #danmu="{ danmu }">
            <div class="danmu-item" :style="{ color: getRandomColor() }">
              <img class="img" :src="deriveImage(danmu.avatar, 60)" alt=""/>
              <span style="margin-right: 5px;">{{ danmu.msg }}</span>
            </div>
          </template>
        </vue-danmaku>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { inject, ref } from 'vue';
import { useUserStore } from '@/stores';
import { ElMessage } from 'element-plus';
import vueDanmaku from 'vue-danmaku'
import { danmakuApi } from '@/api/modules';
import { deriveImage } from '@/utils/file/fileFormat';
import type { CommonUtils } from '@/types'

const $common = inject<CommonUtils>('$common')!

const show = ref(false);
const messageContent = ref("");
const barrageList = ref([]);
// 已删：source(bizId=0) 与 userId 两个本地 ref 全文无引用，且都把 ID 当数字位存放，
// 与“ID 全链路字符串”约定相左；需要时重新按 string 声明

const userStore = useUserStore();

const colorList = ref(['rgb(204,255,255)', 'white', 'rgb(204,255,204)', 'white', 'rgb(0,255,255)', 'white', 'rgb(255,204,255)', 'pink'])

function getRandomColor() {
  return colorList.value[Math.floor(Math.random() * colorList.value.length)]
}

const danmakuList = async () => {
  try {
    const res = await danmakuApi.list();
    if (!$common.isEmpty(res)) {
      barrageList.value = res.map((m: any) => ({
        id: String(m.createTime || Math.random()),
        avatar: m.avatar,
        msg: m.message,
        time: ~~(Math.random() * 5 + 10)
      }))
    }
  } catch (error: any) {
    ElMessage({
      message: error.message || '获取弹幕失败',
      type: "error"
    });
  }
};

danmakuList();

const submitMessage = async () => {
  if (messageContent.value.trim() === "") {
    ElMessage({
      message: "你还没写呢~",
      type: "warning"
    });
    return;
  }

  let danmakuMsg: any = {
    message: messageContent.value.trim()
  };

  const currentUser = userStore.currentUser as any;
  if (!$common.isEmpty(currentUser) && !$common.isEmpty(currentUser.avatar)) {
    danmakuMsg.avatar = currentUser.avatar;
  }

  try {
    const res = await danmakuApi.save(danmakuMsg);
    if (!$common.isEmpty(res)) {
      barrageList.value.push({
        id: res.id,
        avatar: res.avatar,
        msg: res.message,
        time: Math.floor(Math.random() * 5 + 10)
      });
      ElMessage({
        message: "发送成功！",
        type: "success"
      });
    }
  } catch (error: any) {
    ElMessage({
      message: error.message || '发送失败',
      type: "error"
    });
  }

  messageContent.value = "";
  show.value = false;
};
</script>

<style scoped>

.danmaku-stage {
  position: relative;
  height: 100vh;
}

/* 纯暗化蒙版：树序在布局背景层之后、同 z -1，盖背景但不拦交互、不参与文档流 */
.danmaku-dim {
  position: fixed;
  inset: 0;
  z-index: -1;
  background: rgba(0, 0, 0, 0.2);
  pointer-events: none;
}

.danmaku-in {
  position: absolute;
  left: 50%;
  top: 40%;
  transform: translate(-50%, -50%);
  color: var(--white);
  animation: hideToShow 2.5s;
  width: 360px;
  z-index: 10;
}

.danmaku-title {
  user-select: none;
  text-align: center;
}

.danmaku-input {
  border-radius: 1.2rem;
  border: var(--white) 1px solid;
  color: var(--white);
  background: var(--transparent);
  padding: 10px 10px;
}

.danmaku-input::-webkit-input-placeholder {
  color: var(--white);
}

.danmaku-container {
  position: absolute;
  top: 50px;
  left: 0;
  right: 0;
  bottom: 0;
  height: calc(100% - 50px);
  width: 100%;
  user-select: none;
  overflow: hidden;
}

.danmaku {
  width: 100%;
  height: 100%;
}

.danmu-item {
  display: inline-flex;
  padding: 5px 6px;
  white-space: nowrap;
  background-color: rgba(0, 0, 0, 0.8);
  border-radius: 50px;
  font-size: 16px;
  line-height: 1;
  align-items: center;
  z-index: 10;
}

.danmu-item .img {
  width: 30px;
  height: 30px;
  border-radius: 50px;
  margin-right: 9px;
}

.comment-wrap {
  background: var(--background);
  top: 100vh;
  width: 100%;
}

.comment-content {
  max-width: 800px;
  margin: 0 auto;
  padding: 40px 20px;
}
</style>
