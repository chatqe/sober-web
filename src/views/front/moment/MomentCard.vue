<template>
  <div class="moment-card">
    <!-- 左列：头像（朋友圈风格） -->
    <div class="moment-col-avatar">
      <el-avatar :src="moment.authorAvatar || defaultAvatar" :size="40" class="moment-avatar" />
    </div>

    <!-- 右列：昵称 + 内容 + 图片 + 时间/操作 + 互动区 -->
    <div class="moment-body">
      <div class="moment-author">{{ moment.authorName || '匿名' }}</div>

      <!-- 文字内容 -->
      <div v-if="(moment as any).contentSummary" class="moment-content" v-html="renderContent((moment as any).contentSummary)"></div>
      <div v-else-if="(moment as any).content" class="moment-content" v-html="renderContent((moment as any).content)"></div>

      <!-- 图片网格 -->
      <div v-if="imageList.length" class="moment-images" :class="getGridClass(imageList.length)">
        <el-image
          v-for="(img, idx) in imageList"
          :key="idx"
          :src="img.url"
          :preview-src-list="imageList.map(i => i.url)"
          :initial-index="idx"
          fit="cover"
          lazy
          class="moment-img"
        />
      </div>
      <div v-else-if="moment.hasImages" class="moment-images-placeholder">
        <span class="placeholder-icon">🖼️</span>
        <span>含图片</span>
      </div>

      <!-- 时间 + 操作胶囊（···） -->
      <div class="moment-meta">
        <span class="moment-time">{{ formatTime(moment.createTime) }}</span>
        <div class="moment-meta-right">
          <el-popover
            ref="popRef"
            placement="bottom-end"
            trigger="click"
            :width="canManage ? 216 : 150"
            popper-class="moment-action-popper"
          >
            <template #reference>
              <button class="moment-more-btn" type="button" aria-label="互动操作">···</button>
            </template>
            <div class="action-bar">
              <button class="ab-item" type="button" @click="onLikeFromPopover">
                <svg class="ab-ico" viewBox="0 0 1024 1024" width="16" height="16" aria-hidden="true">
                  <path
                    d="M512 896l-64-58C224 644 96 528 96 384 96 268 188 176 304 176c66 0 128 30 168 82 40-52 102-82 168-82 116 0 208 92 208 208 0 144-128 260-352 454l-64 58z"
                    :fill="moment.liked ? '#fa5151' : 'none'"
                    :stroke="moment.liked ? '#fa5151' : '#fff'"
                    stroke-width="56"
                  />
                </svg>
                <span>{{ moment.liked ? '取消' : '赞' }}</span>
              </button>
              <span class="ab-divider"></span>
              <button class="ab-item" type="button" @click="onCommentFromPopover">
                <svg class="ab-ico" viewBox="0 0 1024 1024" width="16" height="16" aria-hidden="true">
                  <path
                    fill="#fff"
                    d="M512 128C265 128 64 296 64 504c0 118 62 224 160 294-8 44-32 92-64 128 60-8 116-32 158-62 48 14 98 22 158 22 247 0 448-168 448-376S759 128 512 128z"
                  />
                </svg>
                <span>评论</span>
              </button>
              <template v-if="canManage">
                <span class="ab-divider"></span>
                <button class="ab-item" type="button" @click="handleDelete">
                  <svg class="ab-ico" viewBox="0 0 1024 1024" width="16" height="16" aria-hidden="true">
                    <path
                      fill="#fff"
                      d="M384 128h256l32 64h160v64H192v-64h160l32-64zM256 288h512l-32 576c-2 26-24 48-50 48H338c-26 0-48-22-50-48l-32-576z"
                    />
                  </svg>
                  <span>删除</span>
                </button>
              </template>
            </div>
          </el-popover>
          <!-- 小心心上升特效层 -->
          <span class="heart-layer" aria-hidden="true">
            <span v-for="b in heartBursts" :key="b" class="heart-burst">
              <i class="hf hf-a">♥</i>
              <i class="hf hf-b">♥</i>
              <i class="hf hf-c">♥</i>
            </span>
          </span>
        </div>
      </div>

      <!-- 互动区：直接展示点赞（爱心+用户名）与评论（作者：内容） -->
      <div v-if="likeUsers.length || comments.length" class="moment-interaction">
        <div v-if="likeUsers.length" class="likes-line">
          <svg class="likes-heart" viewBox="0 0 1024 1024" width="15" height="15" aria-hidden="true">
            <path
              fill="none"
              stroke="#576b95"
              stroke-width="56"
              d="M512 896l-64-58C224 644 96 528 96 384 96 268 188 176 304 176c66 0 128 30 168 82 40-52 102-82 168-82 116 0 208 92 208 208 0 144-128 260-352 454l-64 58z"
            />
          </svg>
          <span class="likes-names">{{ likeUsers.map((u) => u.username || '匿名').join('，') }}</span>
        </div>
        <div v-if="comments.length" class="comments-list">
          <div v-for="c in comments" :key="c.id" class="comment-item">
            <span class="comment-author">{{ c.username || '匿名' }}：</span>
            <span class="comment-text">{{ c.content }}</span>
          </div>
        </div>
      </div>

      <!-- 评论输入框容器（点击 ··· → 评论 后展开；失焦按内容决定弹窗或收起） -->
      <transition name="slide-down">
        <div v-if="showCommentInput" ref="commentBoxRef" class="comment-box">
          <textarea
            ref="textareaRef"
            v-model="commentText"
            class="comment-textarea"
            placeholder="评论"
            maxlength="200"
            rows="2"
            @keydown.ctrl.enter="submitComment"
          ></textarea>
          <div class="comment-toolbar">
            <button class="ct-icon" type="button" title="表情" @click="noop">
              <svg viewBox="0 0 1024 1024" width="20" height="20" aria-hidden="true">
                <circle cx="512" cy="512" r="384" fill="none" stroke="#8a8a8a" stroke-width="48" />
                <circle cx="400" cy="430" r="40" fill="#8a8a8a" />
                <circle cx="624" cy="430" r="40" fill="#8a8a8a" />
                <path d="M360 600a180 180 0 0 0 304 0" fill="none" stroke="#8a8a8a" stroke-width="48" stroke-linecap="round" />
              </svg>
            </button>
            <button class="ct-icon" type="button" title="图片" @click="noop">
              <svg viewBox="0 0 1024 1024" width="20" height="20" aria-hidden="true">
                <rect x="128" y="192" width="768" height="640" rx="48" fill="none" stroke="#8a8a8a" stroke-width="48" />
                <circle cx="360" cy="400" r="56" fill="#8a8a8a" />
                <path d="M192 768l224-256 176 192 128-128 112 128" fill="none" stroke="#8a8a8a" stroke-width="48" stroke-linejoin="round" />
              </svg>
            </button>
            <button
              class="ct-send"
              type="button"
              :disabled="!commentText.trim()"
              @click="submitComment"
            >发送</button>
          </div>
        </div>
      </transition>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, inject, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useAuthStore, useUserStore } from '@/stores'
import type { MomentItem } from '@/api/modules/moment'
import * as momentApi from '@/api/modules/moment'

const props = defineProps<{
  moment: MomentItem
}>()

const emit = defineEmits<{
  (e: 'deleted', id: string): void
  (e: 'login'): void
}>()

const $common = inject('$common') as any
const userStore = useUserStore()
const authStore = useAuthStore()

const isLoggedIn = computed(() => !!userStore.currentUser?.id)
// 前台只有站长能发布/修改/删除动态，删除入口按站长身份展示
const canManage = computed(() => authStore.webIsBoss)

const defaultAvatar = 'https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png'

// 图片列表
const imageList = computed(() =>
  ((props.moment as any).mediaList || [])
    .filter((m: any) => m.mediaType === 1)
    .sort((a: any, b: any) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
)

// 点赞用户 + 评论列表（直接展示）
const likeUsers = ref<momentApi.MomentLikeUser[]>([])
const comments = ref<any[]>([])
const commentText = ref('')

// 评论输入框容器（··· → 评论 展开）
const showCommentInput = ref(false)
const commentBoxRef = ref<HTMLElement>()
const textareaRef = ref<HTMLTextAreaElement>()

// ··· 弹层引用与小心心特效队列
const popRef = ref()
const heartBursts = ref<number[]>([])

// 失焦外部点击监听
let outsideHandler: ((e: MouseEvent) => void) | null = null

// 图片网格类名：1 张窄列、2/4 张两列、其余三列（微信九宫格规则）
function getGridClass(count: number) {
  if (count === 1) return 'grid-1'
  if (count === 2 || count === 4) return 'grid-2'
  return 'grid-3'
}

// 时间格式化
function formatTime(timeStr: string) {
  if (!timeStr) return ''
  const date = new Date(timeStr.replace(/-/g, '/'))
  const now = new Date()
  const diff = now.getTime() - date.getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return '刚刚'
  if (mins < 60) return `${mins}分钟前`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}小时前`
  if (hours < 48) return '昨天'
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}天前`
  return timeStr.split(' ')[0]
}

// 内容渲染（换行 + 表情）
function renderContent(content: string) {
  let html = content.replace(/\n/g, '<br/>')
  if ($common?.faceReg) html = $common.faceReg(html)
  if ($common?.pictureReg) html = $common.pictureReg(html)
  return html
}

// 点赞切换（点赞成功后触发小心心上升特效）
async function doLike() {
  if (!isLoggedIn.value) {
    emit('login')
    return
  }
  try {
    if (props.moment.liked) {
      await momentApi.unlikeMoment(props.moment.id)
      props.moment.liked = false
      props.moment.likesCount = Math.max(0, (props.moment.likesCount || 0) - 1)
      loadLikes()
    } else {
      await momentApi.likeMoment(props.moment.id)
      props.moment.liked = true
      props.moment.likesCount = (props.moment.likesCount || 0) + 1
      loadLikes()
      spawnHeartBurst()
    }
  } catch (e: any) {
    ElMessage.error(e.message || '操作失败')
  }
}

// 加载点赞用户列表
async function loadLikes() {
  try {
    likeUsers.value = await momentApi.getLikeUsers(props.moment.id)
  } catch {
    likeUsers.value = []
  }
}

// 加载评论列表
async function loadComments() {
  try {
    comments.value = await momentApi.getComments(props.moment.id)
  } catch (e: any) {
    ElMessage.error(e.message || '加载评论失败')
  }
}

// 关闭 ··· 弹层
function closePopover() {
  popRef.value?.hide?.()
}

// ··· 弹层：点赞入口
function onLikeFromPopover() {
  closePopover()
  doLike()
}

// ··· 弹层：评论入口（需登录，展开评论输入框容器）
function onCommentFromPopover() {
  closePopover()
  if (!isLoggedIn.value) {
    emit('login')
    return
  }
  openCommentInput()
}

// 展开评论输入框并监听外部点击（失焦收起）
function openCommentInput() {
  if (showCommentInput.value) return
  showCommentInput.value = true
  if (comments.value.length === 0 && (props.moment.commentsCount || 0) > 0) {
    loadComments()
  }
  nextTick(() => {
    textareaRef.value?.focus?.()
    outsideHandler = (e: MouseEvent) => {
      const box = commentBoxRef.value as unknown as HTMLElement | undefined
      if (box && !box.contains(e.target as Node)) {
        onCommentBoxBlur()
      }
    }
    document.addEventListener('mousedown', outsideHandler)
  })
}

function detachOutside() {
  if (outsideHandler) {
    document.removeEventListener('mousedown', outsideHandler)
    outsideHandler = null
  }
}

// 收起评论输入框
function closeCommentInput() {
  detachOutside()
  showCommentInput.value = false
  commentText.value = ''
}

// 评论框失焦：有内容则弹窗询问是否发送，无内容直接收起
async function onCommentBoxBlur() {
  detachOutside()
  if (!commentText.value.trim()) {
    showCommentInput.value = false
    return
  }
  try {
    await ElMessageBox.confirm('当前评论尚未发送，是否发送？', '提示', {
      confirmButtonText: '发送',
      cancelButtonText: '放弃',
      type: 'warning',
    })
    await submitComment()
  } catch {
    commentText.value = ''
    showCommentInput.value = false
  }
}

// 表情/图片占位（当前版本仅样式，不接入功能）
function noop() {}

// 小心心上升特效：追加一组并在动画结束后回收
function spawnHeartBurst() {
  const id = Date.now() + Math.random()
  heartBursts.value.push(id)
  setTimeout(() => {
    heartBursts.value = heartBursts.value.filter((x) => x !== id)
  }, 1000)
}

// 提交评论
async function submitComment() {
  if (!isLoggedIn.value) {
    emit('login')
    return
  }
  const text = commentText.value.trim()
  if (!text) return
  try {
    await momentApi.postComment(props.moment.id, text)
    props.moment.commentsCount++
    await loadComments()
    closeCommentInput()
    ElMessage.success('评论成功')
  } catch (e: any) {
    ElMessage.error(e.message || '评论失败')
  }
}

// 首次挂载：有点赞/评论则直接拉取展示
onMounted(() => {
  if ((props.moment.likesCount || 0) > 0) loadLikes()
  if ((props.moment.commentsCount || 0) > 0) loadComments()
})

onBeforeUnmount(() => {
  detachOutside()
})

// 删除动态
async function handleDelete() {
  try {
    await ElMessageBox.confirm('确认删除这条动态？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
      center: true
    })
    await momentApi.deleteMoment(props.moment.id)
    emit('deleted', props.moment.id)
    ElMessage.success('删除成功')
  } catch (e: any) {
    if (e.name !== 'CanceledError') {
      ElMessage.error(e.message || '删除失败')
    }
  }
}
</script>

<style scoped>
/* ── 条目容器：白底 + 细分割线，无卡片阴影（朋友圈流式布局） ── */
.moment-card {
  display: flex;
  gap: 12px;
  padding: 18px 0;
  border-bottom: 1px solid #f0f0f0;
  animation: card-in 0.3s ease both;
}

.moment-card:last-child {
  border-bottom: none;
}

.moment-card:nth-child(1) { animation-delay: 0.03s; }
.moment-card:nth-child(2) { animation-delay: 0.06s; }
.moment-card:nth-child(3) { animation-delay: 0.09s; }
.moment-card:nth-child(4) { animation-delay: 0.12s; }
.moment-card:nth-child(5) { animation-delay: 0.15s; }

@keyframes card-in {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}

/* ── 左列头像 ── */
.moment-col-avatar {
  flex-shrink: 0;
}

.moment-avatar {
  border-radius: 6px;
  overflow: hidden;
}

/* ── 右列内容体 ── */
.moment-body {
  flex: 1;
  min-width: 0;
}

.moment-author {
  font-size: 15px;
  font-weight: 600;
  color: #576b95;
  line-height: 1.5;
  margin-bottom: 4px;
}

/* 文字内容 */
.moment-content {
  font-size: 15px;
  line-height: 1.7;
  color: #191919;
  word-break: break-word;
  margin-bottom: 10px;
}

.moment-content :deep(img) {
  max-width: 100%;
  border-radius: 4px;
  margin-top: 8px;
  display: block;
}

/* ── 图片九宫格：整体限宽，贴近微信比例 ── */
.moment-images {
  display: grid;
  gap: 5px;
  max-width: 420px;
  margin-bottom: 10px;
}

.grid-1 {
  grid-template-columns: 128px;
}

.grid-2 {
  grid-template-columns: repeat(2, 128px);
}

.grid-3 {
  grid-template-columns: repeat(3, 128px);
}

.moment-img {
  width: 128px;
  height: 128px;
  border-radius: 4px;
  cursor: pointer;
  overflow: hidden;
  background: #f5f5f5;
}

.moment-img:hover {
  opacity: 0.92;
}

.moment-img :deep(.el-image__inner) {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

/* 图片占位符 */
.moment-images-placeholder {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 10px 14px;
  background: #f7f7f7;
  border-radius: 4px;
  font-size: 13px;
  color: #999;
  margin-bottom: 10px;
}

.placeholder-icon {
  font-size: 16px;
}

/* ── 时间 + ··· 操作胶囊 ── */
.moment-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.moment-time {
  font-size: 13px;
  color: #b2b2b2;
}

.moment-more-btn {
  border: none;
  background: #f7f7f7;
  color: #576b95;
  width: 32px;
  height: 24px;
  border-radius: 4px;
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 1px;
  line-height: 1;
  cursor: pointer;
  padding: 0;
  transition: background 0.2s;
}

.moment-more-btn:hover {
  background: #efefef;
}

/* ── 弹层容器定位 ── */
.moment-meta-right {
  display: flex;
  align-items: center;
  position: relative;
}

/* ── ··· 弹层：深色横向操作条（图2） ── */
.action-bar {
  display: flex;
  align-items: stretch;
}

.ab-item {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  padding: 9px 12px;
  border: none;
  background: transparent;
  color: #fff;
  font-size: 13px;
  cursor: pointer;
  white-space: nowrap;
}

.ab-item:hover {
  background: rgba(255, 255, 255, 0.08);
}

.ab-ico {
  display: block;
}

.ab-divider {
  width: 1px;
  background: rgba(255, 255, 255, 0.18);
}

/* ── 小心心上升特效 ── */
.heart-layer {
  position: absolute;
  left: 8px;
  bottom: 16px;
  width: 0;
  height: 0;
  pointer-events: none;
}

.heart-burst {
  position: absolute;
  left: 0;
  bottom: 0;
}

.hf {
  position: absolute;
  left: 0;
  bottom: 0;
  font-style: normal;
  font-size: 15px;
  color: #fa5151;
  opacity: 0;
}

.hf-a { animation: heart-rise 0.9s ease-out forwards; }
.hf-b { animation: heart-rise 0.9s 0.12s ease-out forwards; left: 7px; }
.hf-c { animation: heart-rise 0.9s 0.24s ease-out forwards; left: -7px; }

@keyframes heart-rise {
  0% { transform: translateY(0) scale(0.6); opacity: 0; }
  15% { opacity: 1; }
  100% { transform: translateY(-48px) scale(1.2); opacity: 0; }
}

/* ── 互动区：浅灰底块（点赞 + 评论） ── */
.moment-interaction {
  margin-top: 10px;
  background: #f7f7f7;
  border-radius: 4px;
  padding: 8px 12px;
  font-size: 14px;
}

.likes-line {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  color: #576b95;
  line-height: 1.6;
  word-break: break-word;
}

.likes-heart {
  flex-shrink: 0;
  margin-top: 3px;
}

.likes-names {
  color: #576b95;
}

.likes-line + .comments-list {
  margin-top: 6px;
  padding-top: 6px;
  border-top: 1px solid #ececec;
}

.comments-list {
  max-height: 240px;
  overflow-y: auto;
}

.comment-item {
  line-height: 1.8;
  word-break: break-word;
}

.comment-author {
  font-weight: 600;
  color: #576b95;
}

.comment-text {
  color: #191919;
}

/* 评论输入框（独立容器：表情/图片/发送，无语音图标） */
.comment-box {
  margin-top: 10px;
  background: #fff;
  border: 1px solid #ececec;
  border-radius: 8px;
  padding: 8px 10px;
}

.comment-textarea {
  width: 100%;
  border: none;
  outline: none;
  resize: none;
  background: transparent;
  font-size: 14px;
  line-height: 1.6;
  color: #191919;
  font-family: inherit;
  min-height: 40px;
}

.comment-toolbar {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 4px;
}

.ct-icon {
  border: none;
  background: transparent;
  padding: 2px;
  line-height: 0;
  cursor: pointer;
  display: inline-flex;
}

.ct-send {
  border: none;
  background: #07c160;
  color: #fff;
  font-size: 13px;
  padding: 5px 18px;
  border-radius: 15px;
  cursor: pointer;
  transition: opacity 0.2s;
}

.ct-send:disabled {
  background: #e7e7e7;
  color: #bbb;
  cursor: not-allowed;
}

/* 过渡动画 */
.slide-down-enter-active,
.slide-down-leave-active {
  transition: all 0.25s ease;
}

.slide-down-enter-from,
.slide-down-leave-to {
  opacity: 0;
  max-height: 0;
}

.slide-down-enter-to,
.slide-down-leave-from {
  opacity: 1;
  max-height: 400px;
}

/* ── 响应式：小屏九宫格按容器等分 ── */
@media (max-width: 560px) {
  .moment-images {
    max-width: 100%;
  }

  .grid-1 {
    grid-template-columns: minmax(0, 160px);
  }

  .grid-2 {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .grid-3 {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .moment-img {
    width: 100%;
    height: auto;
    aspect-ratio: 1;
  }
}
</style>

<style>
/* ··· 深色弹层：popper 传送到 body，需全局样式覆盖背景与箭头 */
.moment-action-popper.el-popper {
  background: #4c4c4c !important;
  border: none !important;
  padding: 0 !important;
  border-radius: 8px !important;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.25) !important;
  min-width: auto !important;
}

.moment-action-popper.el-popper .el-popper__arrow::before {
  background: #4c4c4c !important;
  border-color: #4c4c4c !important;
}
</style>
