<template>
  <div>
    <!-- 封面 -->
    <div class="bg-wrap my-animation-slide-top" :class="{ vacant: !love.id }">
      <!-- 背景图片 -->
      <el-image v-if="love.bgCover" class="love-image my-el-image"
                lazy
                :src="love.bgCover"
                fit="cover">
        <template #error><div class="image-slot"></div></template>
      </el-image>

      <!-- 对象 -->
      <ContentState v-if="!love.id && ownerLoading" loading text="正在加载小窝…" />
      <ContentState v-else-if="!love.id && ownerFailed" retry text="小窝加载失败" @retry="getAdminFamily" />
      <ContentState v-else-if="!love.id" text="站长暂未公开小窝卡片" />
      <div v-else class="love-wrap transformCenter">
        <div>
          <el-avatar class="love-avatar" :src="love.manCover">{{ initial(love.manName) }}</el-avatar>
          <div class="love-title">
            {{ love.manName }}
          </div>
        </div>
        <div>
          <img class="love-img" :src="$constant.loveLike" alt="心心">
        </div>
        <div>
          <el-avatar class="love-avatar" :src="love.womanCover">{{ initial(love.womanName) }}</el-avatar>
          <div class="love-title">
            {{ love.womanName }}
          </div>
        </div>
      </div>

      <!-- 波浪带已移除（单层背景规格 §6.5）：波浪是首页横幅专属衔接装饰，非首页页面不得出现条带/波浪接缝 -->
    </div>

    <!-- 内容 -->
    <div class="love-container">
      <div class="myCenter love-content">
        <div v-if="love.id" class="love-clock">
          <div v-if="start === null" class="love-time-title2">暂未设置有效的纪念日期</div>
          <div v-else-if="start > now" class="love-time-title2">距离约定的日子还有 {{ timeRemaining(start, now) }}</div>
          <template v-else>
            <div class="love-time-title1">这是我们一起走过的</div>
            <div class="love-time1">
              <span v-for="(label, key) in units" :key="key" class="time-part">
                <span class="love-time1-item">{{ timing[key] }}</span>{{ label }}
              </span>
            </div>
          </template>
          <div v-if="countdown !== null" class="love-time-title2">
            {{ love.countdownTitle || '倒计时' }} {{ timeRemaining(countdown, now) }}
          </div>
        </div>
        <button type="button" class="family-button shadow-box-mini" @click="changeCard(card === 4 ? 1 : 4)">
          <span class="family-button-title">{{ card === 4 ? '回到主人家' : '飞车传信' }}</span>
          <span class="family-button-car">
            <svg viewBox="0 0 1024 1024" width="40" height="40">
                <path
                    d="M399.502 655.103c0 7.902-6.665 14.311-14.88 14.311H72.188c-8.215 0-14.875-6.407-14.875-14.311v-28.634c0-7.913 6.66-14.315 14.875-14.315h312.435c8.217 0 14.88 6.402 14.88 14.315l-0.001 28.634zM968.167 655.103c0 7.902-6.664 14.311-14.882 14.311H640.851c-8.216 0-14.877-6.407-14.877-14.311v-28.634c0-7.913 6.661-14.315 14.877-14.315h312.436c8.218 0 14.882 6.402 14.882 14.315l-0.002 28.634z"
                    fill="#EA0606"></path><path
                d="M968.097 624.008c0 11.563-17.723 20.937-39.583 20.937H97.263c-21.858 0-39.579-9.372-39.579-20.937v-41.876c0-11.562 17.72-20.935 39.579-20.935h831.25c21.86 0 39.583 9.373 39.583 20.935v41.876zM855.003 526.553h-12c0-161.793-151.025-293.421-336.66-293.421-185.633 0-336.656 131.628-336.656 293.421h-12c0-41.334 9.261-81.425 27.527-119.161 17.612-36.384 42.807-69.046 74.886-97.079 65.813-57.509 153.264-89.181 246.243-89.181 92.981 0 180.434 31.672 246.247 89.181 32.079 28.032 57.274 60.693 74.887 97.079 18.264 37.734 27.526 77.826 27.526 119.161z"
                fill="#EA0606"></path><path
                d="M1001.996 588.091c-121.146 13.91-980.875 0-980.875 0s-30.62-203.887 241.944-144.555c171.281-1.178 273.436 0 489.644 0 193.07-59.332 283.186 108.642 249.287 144.555z"
                fill="#EA0606"></path><path
                d="M500.343 214.379h12v330.342h-12z"
                fill="#EA0606"></path><path
                d="M333.217 657.192c0 46.174-38.961 83.602-87.029 83.602-48.056 0-87.021-37.428-87.021-83.602 0-46.172 38.963-83.588 87.021-83.588 48.067 0 87.029 37.417 87.029 83.588z"
                fill="#FFFFFF"></path><path
                d="M246.188 743.794c-49.638 0-90.021-38.85-90.021-86.602 0-47.745 40.383-86.588 90.021-86.588 49.642 0 90.029 38.843 90.029 86.588 0 47.752-40.387 86.602-90.029 86.602z m0-167.19c-46.329 0-84.021 36.151-84.021 80.588 0 44.444 37.692 80.602 84.021 80.602 46.333 0 84.029-36.157 84.029-80.602 0-44.436-37.696-80.588-84.029-80.588z"
                fill="#440A0A"></path><path
                d="M309.872 656.757c0 33.159-27.986 60.035-62.491 60.035-34.51 0-62.487-26.876-62.487-60.035 0-33.16 27.977-60.022 62.487-60.022 34.505 0.001 62.491 26.862 62.491 60.022z"
                fill="#440A0A"></path><path
                d="M271.322 657.558c0 11.747-9.918 21.282-22.151 21.282-12.237 0-22.152-9.535-22.152-21.282 0-11.758 9.916-21.277 22.152-21.277 12.233-0.002 22.151 9.519 22.151 21.277z"
                fill="#FFFFFF"></path><path
                d="M875.521 642.811c0 46.175-38.963 83.603-87.027 83.603-48.061 0-87.021-37.428-87.021-83.603 0-46.173 38.962-83.587 87.021-83.587 48.066 0 87.027 37.414 87.027 83.587z"
                fill="#FFFFFF"></path><path
                d="M788.494 729.413c-49.638 0-90.021-38.85-90.021-86.603 0-47.744 40.384-86.587 90.021-86.587 49.642 0 90.027 38.843 90.027 86.587 0 47.753-40.385 86.603-90.027 86.603z m0-167.189c-46.33 0-84.021 36.151-84.021 80.587 0 44.444 37.691 80.603 84.021 80.603 46.333 0 84.027-36.158 84.027-80.603 0-44.436-37.694-80.587-84.027-80.587z"
                fill="#440A0A"></path><path
                d="M852.174 642.374c0 33.159-27.979 60.037-62.486 60.037-34.512 0-62.487-26.878-62.487-60.037 0-33.161 27.977-60.023 62.487-60.023 34.506-0.001 62.486 26.862 62.486 60.023z"
                fill="#440A0A"></path><path
                d="M813.628 643.173c0 11.75-9.919 21.278-22.153 21.278-12.233 0-22.151-9.528-22.151-21.278 0-11.759 9.919-21.275 22.151-21.275 12.235-0.002 22.153 9.516 22.153 21.275z"
                fill="#FFFFFF"></path><path
                d="M518.135 469.838h56.847v12.556h-56.847z"
                fill="#FFFFFF"></path><path
                d="M522.818 468.694c0 7.902-0.648 14.309-1.445 14.309h-30.37c-0.799 0-1.446-6.406-1.446-14.309V440.06c0-7.912 0.647-14.315 1.446-14.315h30.37c0.797 0 1.445 6.403 1.445 14.315v28.634z"
                fill="#EA0606">
                </path>
            </svg>
          </span>
        </button>
      </div>

      <div style="padding: 0 20px">
        <!-- 卡片 -->
        <div class="card-wrap" v-show="card !== 4">
          <button v-for="entry in tabs" :key="entry.id" type="button" class="card-content shadow-box-mini"
                  :aria-pressed="card === entry.id" @click="changeCard(entry.id)">
            <el-avatar :size="86" :src="entry.image">{{ entry.title[0] }}</el-avatar>
            <span class="card-right">
              <span class="card-title">{{ entry.title }}</span>
              <span class="card-desc">{{ entry.hint }}</span>
            </span>
          </button>
        </div>

        <div class="card-container">
          <section v-if="card === 1 && dates.length" class="milestones" aria-label="点点滴滴">
            <p>根据公开的在一起时间计算，日期按北京时间显示。</p>
            <ol>
              <li v-for="item in dates" :key="item.date">
                <time :datetime="item.date">{{ item.date }}</time>
                <span>{{ item.title }}</span>
              </li>
            </ol>
          </section>
          <PhotoAlbum v-if="card === 2" />
          <div v-if="card === 3" class="comment-content">
            <comment :source="$constant.userId" :type="'love'" :userId="$constant.userId"></comment>
          </div>
        </div>

        <div v-show="card === 4">
          <ContentState v-if="wallLoading" loading text="正在加载表白墙…" />
          <ContentState v-else-if="wallFailed" text="表白墙加载失败" retry @retry="getRandomFamily" />
          <ContentState v-else-if="!randomFamily.length" text="暂时没有公开的入住卡片" />
          <div class="family-container" v-if="randomFamily.length">
            <div v-for="item in randomFamily" :key="item.id" role="button" tabindex="0"
                 @click="changeFamily(item)" @keydown.enter.prevent="changeFamily(item)" @keydown.space.prevent="changeFamily(item)">
              <div class="family-wrap"
                   :style="{ background: 'url(' + item.bgCover + ') center center / cover no-repeat' }">
                <div>
                  <el-avatar class="family-avatar" :src="item.manCover">{{ initial(item.manName) }}</el-avatar>
                  <div class="family-title">
                    {{ item.manName }}
                  </div>
                </div>
                <div>
                  <img class="family-img" :src="$constant.loveLike" alt="心心">
                </div>
                <div>
                  <el-avatar class="family-avatar" :src="item.womanCover">{{ initial(item.womanName) }}</el-avatar>
                  <div class="family-title">
                    {{ item.womanName }}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <ContentState v-if="editorFailed" retry text="申请资料加载失败" @retry="addFamily" />
          <div class="family-bottom-wrap">
            <div v-show="moreFamilies" class="family-bottom" role="button" tabindex="0" @keydown.enter.prevent="getRandomFamily()"
                 style="background-color: var(--maxLightRed)" @click="getRandomFamily()">
              <span style="line-height: 50px">
                换一换
              </span>
              <span style="vertical-align:middle">
                <svg viewBox="0 0 1024 1024" width="30" height="30"><path
                    d="M952 511.5L567.4 183v164.3s-251.3 30.3-369.1 131.2C76.4 582.9 73 840 73 840l20.4-2s72.9-164 258.5-162.3c99.9 0.9 171.3 0.8 215.6 0.6V840L952 511.5z"
                    fill="#FF9D3A"></path>
                </svg>
              </span>
            </div>
            <div class="family-bottom" role="button" tabindex="0" style="background-color: var(--lightGreen)" @keydown.enter.prevent="addFamily()" @click="addFamily()">
              <span style="line-height: 50px">
                {{ editorLoading ? '读取申请中…' : '申请入住' }}
              </span>
              <span style="vertical-align:middle">
                <svg viewBox="0 0 1024 1024" width="30" height="30"><path
                    d="M731.0848 143.7696c-125.0816-54.528-270.7456 2.6624-325.2736 127.7952l-3.7376 8.6016-8.6016-3.7376c-125.0816-54.5792-270.6944 2.6112-325.2224 127.744-54.528 125.0816 2.6624 270.7456 127.7952 325.2736l368.0256 160.4096c51.712 22.528 111.872-1.1264 134.4-52.7872l0.0512-0.1024c0-0.0512 0.0512-0.1024 0.0512-0.1536l160.3072-367.7696c54.528-125.1328-2.6624-270.7456-127.7952-325.2736z"
                    fill="#F85F69"></path><path
                    d="M586.9568 433.8688c72.2432-31.488 156.3136 1.536 187.8016 73.7792l2.1504 4.9664 4.9664-2.1504c72.2432-31.488 156.3136 1.536 187.8016 73.7792 31.488 72.2432-1.536 156.3136-73.7792 187.8016l-212.48 92.6208c-29.8496 13.0048-64.5632-0.6144-77.568-30.464v-0.0512c0-0.0512-0.0512-0.0512-0.0512-0.1024l-92.5696-212.3264c-31.488-72.2944 1.536-156.3648 73.728-187.8528z"
                    fill="#F85F69"></path><path
                    d="M781.8752 510.4128l-4.9664 2.1504-2.1504-4.9664c-31.488-72.2432-115.5584-105.2672-187.8016-73.7792s-105.2672 115.5584-73.7792 187.8016l92.5696 212.3264c0 0.0512 0.0512 0.0512 0.0512 0.1024v0.0512c12.3904 28.3648 44.3904 42.0864 73.1648 32.1536a101.4784 101.4784 0 0 0 19.4048-29.2352l0.0512-0.1024c0-0.0512 0.0512-0.1024 0.0512-0.1536l147.4048-338.0736c-21.248-1.024-43.1104 2.6624-64 11.7248z"
                    fill="#F33B3D"></path>
                </svg>
              </span>
            </div>
          </div>
        </div>
      </div>

      <el-dialog title="入住表白墙" :show-close="!submitting" :close-on-press-escape="!submitting"
                 v-model="loveDialogVisible"
                 width="min(92vw, 680px)"
                 :close-on-click-modal="false"
                 :append-to-body="true"
                 destroy-on-close
                 center>
        <div>
          <div class="form-main">
            <img :src="$constant.friendLetterMiddle" style="width: 100%"/>
            <div>
              <div>
                <div class="myCenter form-friend">
                  <div class="user-content">
                    <div>
                      <div class="form-title">
                        背景封面&nbsp;
                      </div>
                      <div style=" display: flex">
                        <el-input maxlength="256" v-model="userLove.bgCover"></el-input>
                        <div style="margin: 3px 0 0 10px">
                          <proButton :info="'上传背景'"
                                     @click="openPicture('bgCover')"
                                     :before="$constant.before_color_1"
                                     :after="$constant.after_color_1">
                          </proButton>
                        </div>
                      </div>
                    </div>
                    <div>
                      <div class="form-title">
                        男生头像&nbsp;
                      </div>
                      <div style=" display: flex">
                        <el-input maxlength="256" v-model="userLove.manCover"></el-input>
                        <div style="margin: 3px 0 0 10px">
                          <proButton :info="'上传头像'"
                                     @click="openPicture('manCover')"
                                     :before="$constant.before_color_1"
                                     :after="$constant.after_color_1">
                          </proButton>
                        </div>
                      </div>
                    </div>
                    <div>
                      <div class="form-title">
                        女生头像&nbsp;
                      </div>
                      <div style=" display: flex">
                        <el-input maxlength="256" v-model="userLove.womanCover"></el-input>
                        <div style="margin: 3px 0 0 10px">
                          <proButton :info="'上传头像'"
                                     @click="openPicture('womanCover')"
                                     :before="$constant.before_color_1"
                                     :after="$constant.after_color_1">
                          </proButton>
                        </div>
                      </div>
                    </div>
                    <div>
                      <div class="form-title">
                        男生昵称&nbsp;
                      </div>
                      <div>
                        <el-input maxlength="10" v-model="userLove.manName"></el-input>
                      </div>
                    </div>
                    <div>
                      <div class="form-title">
                        女生昵称&nbsp;
                      </div>
                      <div>
                        <el-input maxlength="10" v-model="userLove.womanName"></el-input>
                      </div>
                    </div>
                    <div>
                      <div class="form-title">
                        计时时间&nbsp;
                      </div>
                      <div>
                        <el-date-picker
                            v-model="userLove.timing"
                            value-format="YYYY-MM-DD HH:mm:ss"
                            type="datetime"
                            align="center"
                            placeholder="选择计时时间">
                        </el-date-picker>
                      </div>
                    </div>
                    <div>
                      <div class="form-title">
                        倒计时标题
                      </div>
                      <div>
                        <el-input maxlength="20" v-model="userLove.countdownTitle"></el-input>
                      </div>
                    </div>
                    <div>
                      <div class="form-title">
                        倒计时时间
                      </div>
                      <div>
                        <el-date-picker
                            v-model="userLove.countdownTime"
                            value-format="YYYY-MM-DD HH:mm:ss"
                            type="datetime"
                            align="center"
                            placeholder="选择倒计时时间">
                        </el-date-picker>
                      </div>
                    </div>
                    <div>
                      <div class="form-title">
                        告白信&nbsp;&nbsp;
                      </div>
                      <div>
                        <el-input type="textarea"
                                  show-word-limit
                                  maxlength="1000"
                                  v-model="userLove.familyInfo"></el-input>
                      </div>
                    </div>
                  </div>
                </div>
                <div class="myCenter" style="margin-top: 20px">
                  <proButton :info="submitting ? '提交中…' : '提交'"
                             @click.stop="submitLove()"
                             :before="$constant.before_color_2"
                             :after="$constant.after_color_2">
                  </proButton>
                </div>
              </div>
              <div>
                <img :src="$constant.friendLetterBiLi" style="width: 100%;margin: 5px auto"/>
              </div>
              <p class="apply-note">日期按北京时间填写。公开后会展示封面、昵称与在一起时间。</p>
              <p v-if="draftCountdown !== null" class="apply-note">{{ userLove.countdownTitle || '倒计时' }} {{ timeRemaining(draftCountdown, now) }}</p>
            </div>
          </div>
        </div>
      </el-dialog>

      <el-dialog title="图片"
                 v-model="addPictureDialog"
                 width="min(92vw, 440px)"
                 :append-to-body="true"
                 :close-on-click-modal="false"
                 destroy-on-close
                 center>
        <div>
          <uploadPicture scope="web" :prefix="'love-album'" @addPicture="addPicture" :maxSize="2"
                         :maxNumber="1"></uploadPicture>
        </div>
      </el-dialog>
    </div>
  </div>
</template>

<script setup>
import {computed, defineAsyncComponent, inject, onMounted, onBeforeUnmount, reactive, ref, watch} from 'vue'
import {ElMessage} from 'element-plus'
import {useAuthStore, useUiStore} from '@/stores'
import ContentState from '@/components/base/ContentState.vue'
import {elapsedTime, milestones, parseLoveDate, timeRemaining} from './loveTime'
import {familyApi} from '@/api/index.js'
import ProButton from "@/components/base/ProButton.vue";

// 获取注入的全局属性
const $constant = inject('$constant')

// 状态管理
const auth = useAuthStore()
const ui = useUiStore()

// 异步导入组件
const PhotoAlbum = defineAsyncComponent(() => import("@/components/business/travel/PhotoAlbum.vue"))

const comment = defineAsyncComponent(() => import("@/components/business/comment/CommentList.vue"))
const uploadPicture = defineAsyncComponent(() => import("@/components/media/UploadPicture.vue"))

// 响应式数据
const card = ref(1)
const loveDialogVisible = ref(false)
const addPictureDialog = ref(false)
const pictureType = ref("")

const emptyFamily = () => ({
  bgCover: "", manCover: "", womanCover: "", manName: "", womanName: "",
  countdownTitle: "", countdownTime: "", timing: "", familyInfo: ""
})
const userLove = reactive(emptyFamily())
const submitting = ref(false)
const editorLoading = ref(false)
const editorFailed = ref(false)
const ownerLoading = ref(true)
const ownerFailed = ref(false)
const wallLoading = ref(false)
const wallFailed = ref(false)
const randomFamily = ref([])
const moreFamilies = ref(false)
const adminLove = ref(null)
const selected = ref(null)
const love = computed(() => selected.value ?? adminLove.value ?? {})
const initial = name => Array.from(name?.trim() || '♡')[0]
const units = { year: '年', month: '月', day: '天', hour: '时', minute: '分', second: '秒' }
const now = ref(Date.now())
const start = computed(() => parseLoveDate(love.value.timing))
const countdown = computed(() => parseLoveDate(love.value.countdownTime))
const draftCountdown = computed(() => parseLoveDate(userLove.countdownTime))
const timing = computed(() => start.value === null ? null : elapsedTime(start.value, now.value))
const dates = computed(() => start.value === null ? [] : milestones(start.value, now.value))
const tabs = computed(() => [
  ...(start.value === null ? [] : [{ id: 1, title: '点点滴滴', hint: '看看我们的纪念日', image: $constant.loveLike }]),
  { id: 2, title: '时光相册', hint: '记录美好瞬间', image: $constant.lovePhoto },
  { id: 3, title: '祝福板', hint: '写下对我们的祝福', image: $constant.loveMessage },
])

let timer
let disposed = false
let editorVersion = 0
let ownerVersion = 0

function clearEditor() {
  editorVersion++
  editorLoading.value = editorFailed.value = submitting.value = false
  loveDialogVisible.value = addPictureDialog.value = false
  Object.assign(userLove, emptyFamily())
}
watch(() => auth.web.generation, clearEditor, { flush: 'sync' })

// 方法
const openPicture = (type) => {
  pictureType.value = type
  addPictureDialog.value = true
}

const addPicture = (res) => {
  if (pictureType.value === "bgCover") {
    userLove.bgCover = res
  } else if (pictureType.value === "manCover") {
    userLove.manCover = res
  } else if (pictureType.value === "womanCover") {
    userLove.womanCover = res
  }

  pictureType.value = ""
  addPictureDialog.value = false
}

const submitLove = async () => {
  if (submitting.value) return
  if (userLove.bgCover.trim() === "") {
    ElMessage({
      message: "你还没设置背景封面呢~",
      type: "warning"
    })
    return
  }

  if (userLove.manCover.trim() === "") {
    ElMessage({
      message: "你还没设置男生头像呢~",
      type: "warning"
    })
    return
  }

  if (userLove.womanCover.trim() === "") {
    ElMessage({
      message: "你还没设置女生头像呢~",
      type: "warning"
    })
    return
  }

  if (userLove.manName.trim() === "") {
    ElMessage({
      message: "你还没写男生昵称呢~",
      type: "warning"
    })
    return
  }

  if (userLove.womanName.trim() === "") {
    ElMessage({
      message: "你还没写女生昵称呢~",
      type: "warning"
    })
    return
  }

  if (!userLove.timing?.trim()) {
    ElMessage({
      message: "你还没设置计时时间呢~",
      type: "warning"
    })
    return
  }

  if (parseLoveDate(userLove.timing) === null || (userLove.countdownTime && draftCountdown.value === null)) {
    ElMessage.warning('请选择有效日期')
    return
  }

  const version = editorVersion
  const snapshot = auth.snapshot('web')
  if (version !== editorVersion || auth.web.status !== 'verified') return ui.openAuthModal()
  submitting.value = true
  try {
    await familyApi.saveFamily({ ...userLove }, 'web')
    if (disposed || version !== editorVersion || !auth.matches(snapshot)) return
    ElMessage.success(auth.webIsBoss ? '小窝卡片已更新' : '提交成功，待管理员审核！')
    clearEditor()
    selected.value = null
    if (auth.webIsBoss) void getAdminFamily()
    void getRandomFamily()
  } catch {
    // 由请求拦截器提示，保留表单。
  } finally {
    if (version === editorVersion) submitting.value = false
  }
}

async function addFamily() {
  if (editorLoading.value || submitting.value) return
  const snapshot = auth.snapshot('web')
  if (auth.web.status !== 'verified') return ui.openAuthModal()
  const version = ++editorVersion
  editorLoading.value = true
  editorFailed.value = false
  try {
    const mine = await familyApi.getMyFamily()
    if (disposed || version !== editorVersion || !auth.matches(snapshot)) return
    for (const key of Object.keys(emptyFamily())) userLove[key] = mine?.[key] ?? ''
    loveDialogVisible.value = true
  } catch {
    if (version === editorVersion) editorFailed.value = true
  } finally {
    if (version === editorVersion) editorLoading.value = false
  }
}

function changeFamily(family) {
  selected.value = family
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

async function getAdminFamily() {
  const version = ++ownerVersion
  ownerLoading.value = true
  ownerFailed.value = false
  try {
    const owner = await familyApi.getAdminFamily()
    if (!disposed && version === ownerVersion) adminLove.value = owner
  } catch {
    if (version === ownerVersion) ownerFailed.value = true
  } finally {
    if (version === ownerVersion) ownerLoading.value = false
  }
}

function changeCard(next) {
  if (card.value === 4) selected.value = null
  card.value = next
  if (next === 4 && !randomFamily.value.length) void getRandomFamily()
}

async function getRandomFamily() {
  if (wallLoading.value) return
  wallLoading.value = true
  wallFailed.value = false
  try {
    const rows = await familyApi.listRandomFamily(11)
    if (disposed) return
    moreFamilies.value = rows.length > 10
    const offset = moreFamilies.value && randomFamily.value[0]?.id === rows[0]?.id ? 1 : 0
    randomFamily.value = rows.slice(offset, offset + 10)
  } catch {
    wallFailed.value = true
  } finally {
    wallLoading.value = false
  }
}

onMounted(() => {
  void getAdminFamily()
  timer = setInterval(() => { now.value = Date.now() }, 1000)
})
onBeforeUnmount(() => {
  disposed = true
  ownerVersion++
  editorVersion++
  clearInterval(timer)
})
</script>

<style scoped>

.love-container {
  background-image: linear-gradient(to right, rgba(37, 82, 110, 0.1) 1px, var(--background) 1px), linear-gradient(to bottom, rgba(37, 82, 110, 0.1) 1px, var(--background) 1px);
  background-size: 3rem 3rem;
  display: flex; /* 解决 容器margin折叠问题*/
  flex-direction: column;
}

.bg-wrap {
  height: 55vh;
  position: relative;
  overflow: hidden;
}

.bg-wrap.vacant { display: grid; place-items: center; height: auto; padding: 80px 16px 16px; background: var(--background); }
.love-clock { width: 100%; box-sizing: border-box; }
.time-part { white-space: nowrap; margin: 0 4px; }
.apply-note { font-size: 13px; text-align: center; color: var(--greyFont); line-height: 1.8; }
.love-image::before {
  content: "";
  position: absolute;
  width: 100%;
  height: 100%;
  background-color: var(--miniMask);
}

.love-wrap {
  width: 90%;
  box-sizing: border-box;
  background: rgba(255, 255, 255, 0.1);
  max-width: 950px;
  border-radius: 3em;
  display: flex;
  align-items: center;
  justify-content: space-around;
  padding: 50px 70px 30px 70px;
}

.love-avatar {
  border: rgba(255, 255, 255, 0.2) 4px solid;
  width: 150px;
  height: 150px;
}

.love-wrap > div, .family-wrap > div { min-width: 0; text-align: center; overflow-wrap: anywhere; }
.love-title, .family-title { text-shadow: 0 1px 4px #0009; }
.love-avatar, .family-avatar { font-size: 24px; background: var(--card-bg); color: var(--articleFontColor); }
.love-title {
  margin-top: 15px;
  text-align: center;
  font-size: 25px;
  font-weight: 700;
  color: var(--white);
}

.love-img {
  animation: imgScale 2s linear infinite;
  width: 120px;
  height: 120px;
}

/* bannerWave1/2 已随模板删除：规格 §6.5 禁止非首页页面出现波浪接缝 */

.love-content {
  flex-direction: column;
  width: min(100%, 1200px);
  overflow: hidden;
  margin: 20px auto 0;
  user-select: none;
}

.love-time-title1 {
  font-size: 2rem;
  font-weight: 600;
  letter-spacing: 0.2rem;
  line-height: 4rem;
  text-align: center;
  background-image: linear-gradient(270deg, #ff4500, #ffa500, #ffd700, #90ee90, #00ffff, #1e90ff, #9370db, #ff69b4, #ff4500);
  -webkit-background-clip: text;
  animation: jianBian 60s linear infinite;
  background-size: 3000px 100%;
  color: rgba(0, 0, 0, 0);
}

.love-time-title2 {
  text-align: center;
  font-size: 1.5rem;
  line-height: 4rem;
  font-weight: 600;
  letter-spacing: 2px;
}

.love-time1 {
  text-align: center;
  font-size: 2rem;
  font-weight: 700;
}

.love-time1-item {
  font-size: 4rem;
  font-weight: 700;
}

.card-wrap {
  max-width: 1200px;
  margin: 0 auto;
  display: flex;
  justify-content: center;
  padding: 20px 0;
}

.card-content {
  display: flex;
  align-items: center;
  text-align: left;
  color: var(--fontColor);
  border: 1px solid transparent;
  font: inherit;
  padding: 25px;
  margin: 25px auto;
  border-radius: 20px;
  max-width: 780px;
  cursor: pointer;
  transition: all 0.3s;
  background: var(--background);
}

.card-content[aria-pressed="true"] { border-color: var(--themeBackground); }
.card-title, .card-desc { display: block; }
.milestones {
  box-sizing: border-box;
  max-width: 660px;
  margin: 0 auto;
  background: var(--background);
  border-radius: 16px;
  border: 1px solid var(--lightGray);
  padding: 20px clamp(16px, 4vw, 32px);
}
.milestones p { color: var(--greyFont); margin: 0 0 18px; font-size: 13px; line-height: 1.7; }
.milestones ol { list-style: none; padding: 0; margin: 0 0 0 5px; }
.milestones li { display: flex; flex-wrap: wrap; gap: 6px 20px; padding: 8px 0 15px 20px; position: relative; border-left: 1px solid var(--lightGray); }
.milestones li:last-child { padding-bottom: 8px; }
.milestones li::before { content: ''; position: absolute; left: -5px; top: 15px; width: 9px; height: 9px; border-radius: 50%; background: var(--themeBackground); }
.milestones time { font-size: 14px; font-variant-numeric: tabular-nums; }
.milestones li span { font-weight: 600; }

.card-content:hover,
.family-button:hover,
.family-wrap:hover {
  transform: translateY(-6px);
}

.card-right {
  margin-left: 20px;
}

.card-title {
  font-size: 1.6rem;
  letter-spacing: 0.2rem;
  line-height: 3.5rem;
  font-weight: 700;
}

.card-desc {
  font-size: 1.1rem;
  letter-spacing: 0.2rem;
  color: #777777;
}

.card-container {
  max-width: 1500px;
  margin: 20px auto 40px;
}

.comment-content {
  max-width: 1000px;
  margin: 0 auto;
}

.family-button {
  position: relative;
  display: block;
  width: min(90%, 350px);
  padding: 0;
  border: none;
  text-align: left;
  font: inherit;
  overflow: hidden;
  height: 150px;
  color: var(--white);
  margin: 50px auto 15px;
  border-radius: 20px;
  max-width: 350px;
  cursor: pointer;
  transition: all 0.3s;
  /* 表白墙小车背景*/
  background: var(--loveCarBg) center center / cover no-repeat;
  user-select: none;
}

.family-button::before {
  content: "";
  inset: 0;
  position: absolute;
  width: 100%;
  height: 100%;
  background-color: var(--miniMask);
}

.family-button-title {
  position: absolute;
  top: 0;
  left: 0;
  line-height: 150px;
  margin-left: 20px;
  font-size: 25px;
  font-weight: 700;
  color: var(--white);
}

.family-button-car {
  position: absolute;
  top: 0;
  left: 0;
  margin-left: 220px;
  margin-top: 55px;
  animation: passing 4s linear infinite;
}

.family-container {
  display: flex;
  justify-content: space-around;
  flex-wrap: wrap;
  margin-bottom: 40px;
}

.family-wrap {
  cursor: pointer;
  width: 350px;
  border-radius: 20px;
  display: flex;
  align-items: center;
  justify-content: space-around;
  padding: 15px 25px 5px 25px;
  margin: 20px;
  transition: all 0.3s;
  user-select: none;
}

.family-avatar {
  border: rgba(255, 255, 255, 0.2) 4px solid;
  width: 90px;
  height: 90px;
}

.family-title {
  margin-top: 15px;
  text-align: center;
  font-size: 20px;
  font-weight: 700;
  color: var(--white);
}

.family-img {
  animation: imgScale 2s linear infinite;
  width: 60px;
  height: 60px;
}

.family-bottom-wrap {
  display: flex;
  justify-content: space-around;
  margin: 0 0 40px;
}

.family-bottom {
  color: var(--white);
  border-radius: 3rem;
  width: 150px;
  text-align: center;
  height: 50px;
  cursor: pointer;
  user-select: none;
}

.form-main {
  animation: hideToShow 2s;
  border-radius: 12px;
  overflow: hidden;
}

.user-content > div {
  height: 65px;
  display: flex;
  align-items: center;
}

.user-content :deep(.el-input__inner) {
  border: none;
  height: 40px;
  width: 250px;
  background: var(--whiteMask);
}

.user-content :deep(.el-textarea__inner) {
  border: none;
  width: 250px;
  background: var(--whiteMask);
}

.user-content :deep(.el-input__count) {
  background: var(--transparent);
  user-select: none;
}

.form-friend {
  background-color: #eeeeee;
  padding: 20px 0;
}

.form-title {
  margin: 10px;
  text-align: center;
}

@media screen and (max-width: 1200px) {
  .user-content > div {
    display: unset;
    align-items: unset;
  }
}

@media screen and (max-width: 800px) {
  .love-wrap {
    border-radius: 1.5em;
    padding: 40px 30px 10px 30px;
  }

  .love-avatar {
    width: 120px;
    height: 120px;
  }

  .love-img {
    width: 100px;
    height: 100px;
  }

  .love-time1 {
    font-size: 1.4rem;
  }

  .love-time1-item {
    font-size: 3rem;
  }
}

@media screen and (max-width: 600px) {
  .love-content > div { min-width: 0; padding-inline: 12px; overflow-wrap: anywhere; }
  .love-time-title1 { font-size: clamp(20px, 6vw, 28px); }
  .love-time1 { line-height: 2; }
  .love-title, .family-title { overflow-wrap: anywhere; font-size: 16px; }
  .love-wrap > div, .family-wrap > div { min-width: 0; text-align: center; }
  .family-container > div { width: 100%; max-width: 350px; }
  .family-wrap { box-sizing: border-box; width: 100%; margin: 14px 0; padding: 14px 8px; }
  .family-avatar { width: min(22vw, 90px); height: min(22vw, 90px); }
  .family-bottom { width: min(44vw, 150px); }
  .family-button-car { margin-left: 65%; }
  .card-content { padding: 12px 16px; margin: 12px auto; align-items: center; }
  .card-content :deep(.el-avatar) { width: 68px; height: 68px; }
  .card-right { margin-left: 12px; }
  .card-title { font-size: 20px; line-height: 1.8; }
  .card-desc { font-size: 14px; letter-spacing: 1px; }
  .user-content { width: 100%; min-width: 0; padding: 0 12px; }
  .user-content :deep(.el-input) { min-width: 0; width: 100%; }
  .love-wrap {
    padding: 30px 10px 10px;
  }

  .love-avatar {
    width: min(25vw, 100px);
    height: min(25vw, 100px);
  }

  .love-img {
    width: min(18vw, 80px);
    height: min(18vw, 80px);
  }

  .love-time1 {
    font-size: 1rem;
  }

  .love-time1-item {
    font-size: 1.8rem;
  }

  .love-time-title2 {
    font-size: 1.2rem;
  }

  .user-content :deep(.el-textarea__inner) {
    width: 100%;
  }

  .user-content :deep(.el-input__inner) {
    width: 100%;
  }


}

@media screen and (max-width: 1150px) {
  .card-wrap {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    padding: 8px 0;
  }

  .card-content { width: 100%; }

  .family-button {
    max-width: 780px;
  }
}

</style>
