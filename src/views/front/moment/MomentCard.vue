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
      <div v-if="moment.content || moment.contentSummary" class="moment-content">
        <MomentText :content="moment.content || moment.contentSummary" />
      </div>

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
            v-if="moment.interactive !== false || canManage"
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
              <template v-if="moment.interactive !== false">
                <button class="ab-item" type="button" :disabled="liking" @click="onLikeFromPopover">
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
              </template>
              <template v-if="canManage">
                <span v-if="moment.interactive !== false" class="ab-divider"></span>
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

      <!-- 点赞与评论 -->
      <div v-if="likeUsers.length" class="moment-interaction">
        <div class="likes-line">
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
      </div>
      <MomentThread v-if="moment.interactive !== false" ref="thread" :moment="moment"
                    @login="emit('login')" @count="emit('update', { commentsCount: $event })" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onBeforeUnmount } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useAuthStore, useUserStore } from '@/stores'
import type { MomentItem } from '@/api/modules/moment'
import * as momentApi from '@/api/modules/moment'
import MomentThread from './MomentThread.vue'
import MomentText from './MomentText.vue'

const props = defineProps<{
  moment: MomentItem
}>()

const emit = defineEmits<{
  (e: 'deleted', id: string): void
  (e: 'login'): void
  (e: 'update', patch: Partial<MomentItem>): void
}>()

const userStore = useUserStore()
const authStore = useAuthStore()

const isLoggedIn = computed(() => !!userStore.currentUser?.id)
// 前台只有站长能发布/修改/删除动态，删除入口按站长身份展示
const canManage = computed(() => authStore.webIsBoss)

const defaultAvatar = 'https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png'

// 图片列表
const imageList = computed(() =>
  (props.moment.mediaList ?? [])
    .filter(m => m.mediaType === 1 && m.url)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
)

const likeUsers = ref<momentApi.MomentLikeUser[]>([])
const thread = ref<InstanceType<typeof MomentThread>>()
const liking = ref(false)
let likesVersion = 0
let itemVersion = 0

// ··· 弹层引用与小心心特效队列
const popRef = ref()
const heartBursts = ref<number[]>([])

// 图片网格类名：1 张窄列、2/4 张两列、其余三列（微信九宫格规则）
function getGridClass(count: number) {
  if (count === 1) return 'grid-1'
  if (count === 2 || count === 4) return 'grid-2'
  return 'grid-3'
}

// 时间格式化
function formatTime(timeStr: string) {
  if (!timeStr) return ''
  const date = new Date(timeStr.replace(' ', 'T'))
  if (!Number.isFinite(date.getTime())) return timeStr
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
  return timeStr.slice(0, 10)
}

// 使用更新事件同步父列表，防止连点同时发出相反请求。
async function doLike() {
  if (liking.value) return
  if (!isLoggedIn.value) return emit('login')
  const current = props.moment
  const version = itemVersion
  const liked = !current.liked
  liking.value = true
  try {
    await (liked ? momentApi.likeMoment : momentApi.unlikeMoment)(current.id)
    if (version !== itemVersion) return
    emit('update', { liked, likesCount: Math.max(0, (current.likesCount || 0) + (liked ? 1 : -1)) })
    if (liked) spawnHeartBurst()
    void loadLikes()
  } catch {
    // 请求层统一提示，保留原有状态。
  } finally {
    if (version === itemVersion) liking.value = false
  }
}

async function loadLikes() {
  const version = ++likesVersion
  try {
    const users = await momentApi.getLikeUsers(props.moment.id)
    if (version === likesVersion) likeUsers.value = users
  } catch {
    // 加载失败时保留已展示的点赞用户。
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
  thread.value?.open()
}

// 小心心上升特效：追加一组并在动画结束后回收
function spawnHeartBurst() {
  const id = Date.now() + Math.random()
  heartBursts.value.push(id)
  setTimeout(() => {
    heartBursts.value = heartBursts.value.filter((x) => x !== id)
  }, 1000)
}

watch([() => props.moment, () => userStore.currentUser?.id], () => {
  itemVersion++
  likesVersion++
  liking.value = false
  likeUsers.value = []
  if (props.moment.interactive !== false && props.moment.likesCount > 0) void loadLikes()
}, { immediate: true })

onBeforeUnmount(() => {
  itemVersion++
  likesVersion++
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
  } catch {
    // 用户取消时无需弹错，接口异常由请求拦截器处理。
  }
}
</script>

<style scoped>
/* ── 条目容器：白底 + 细分割线，无卡片阴影（朋友圈流式布局） ── */
.moment-card {
  display: flex;
  gap: 12px;
  padding: 18px 0;
  border-bottom: 1px solid var(--borderColor);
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
  color: var(--primary-blue);
  line-height: 1.5;
  margin-bottom: 4px;
}

/* 文字内容 */
.moment-content {
  font-size: 15px;
  line-height: 1.7;
  color: var(--articleFontColor);
  word-break: break-word;
  margin-bottom: 10px;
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
  background: var(--favoriteBg);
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
  background: var(--favoriteBg);
  color: var(--primary-blue);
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
  background: var(--favoriteBg);
  border-radius: 4px;
  padding: 8px 12px;
  font-size: 14px;
}

.likes-line {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  color: var(--primary-blue);
  line-height: 1.6;
  word-break: break-word;
}

.likes-heart {
  flex-shrink: 0;
  margin-top: 3px;
}

.likes-names {
  color: var(--primary-blue);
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
