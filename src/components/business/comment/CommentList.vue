<template>
  <div class="comment-section article-comments">
    <!-- 评论框 -->
    <commentBox @showGraffiti="isGraffiti = !isGraffiti"
                @submitComment="submitComment">
    </commentBox>

    <!-- 评论内容 -->
    <template v-if="comments.length > 0">
      <!-- 工具栏：数量 + 排序切换 -->
      <div class="comment-list-toolbar">
        <span class="comment-count">{{ total }} 条评论</span>
        <div class="comment-sort-switch">
          <button type="button" class="comment-sort-btn" :class="{ active: sortMode === 'oldest' }" @click="setSort('oldest')">按正序</button>
          <button type="button" class="comment-sort-btn" :class="{ active: sortMode === 'newest' }" @click="setSort('newest')">按倒序</button>
          <button type="button" class="comment-sort-btn" :class="{ active: sortMode === 'hot' }" @click="setSort('hot')">按热度</button>
        </div>
      </div>

      <div class="comment-list-wrap">
        <article class="comment-thread"
                 :class="{ 'has-replies': hasReplies(item) }"
                 v-for="(item, index) in sortedComments"
                 :key="index">
          <div class="comment-card">
            <!-- 头像 -->
            <div class="comment-avatar comment-avatar-image" v-if="item.avatar && !avatarFailed.has(item.id)">
              <img :src="item.avatar" :alt="item.username" @error="markAvatarFailed(item.id)" />
            </div>
            <div class="comment-avatar guest-avatar" v-else>
              <span class="guest-avatar-mark">{{ (item.username || '?').slice(0, 1) }}</span>
            </div>

            <div class="comment-content-area">
              <div class="comment-topline">
                <div class="comment-head-content">
                  <div class="comment-author-line">
                    <span class="comment-author">{{ item.username }}</span>
                    <span class="comment-master" v-if="item.userId === userId">主人翁</span>
                    <span class="comment-time">{{ formatDate(item.createTime) }}</span>
                  </div>
                </div>
                <div class="comment-actions comment-actions-inline">
                  <button type="button" class="comment-action-btn like" :aria-pressed="false" :aria-label="'点赞评论，当前 ' + (item.likeCount || 0) + ' 个赞'">
                    <svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2" d="M7.845 18.797C8.67 20.152 10.213 21 11.904 21h2.013a6 6 0 0 0 5.919-5.014l.776-4.657A2 2 0 0 0 18.639 9H13.5a.503.503 0 0 1-.5-.5c-.01-1.235-.074-2.65-.499-3.5c-.5-1-1.156-1.5-2-1.5S8.892 4.373 9 5.281c.108.909-.078 2.625-.5 3.719S7 11.961 7 14c0 1.007.113 2.126.262 3.168c.086.598.289 1.146.583 1.63Zm0 0A4.5 4.5 0 0 1 6.5 19C5.12 19 4 17.5 4 14.5S5.12 10 6.5 10c.641 0 1.214-.137 1.718-.333"/></svg>
                    <span class="comment-action-count">{{ item.likeCount || 0 }}</span>
                  </button>
                  <button type="button" class="comment-action-btn report" title="举报评论" aria-label="举报评论" @click="onReport">
                    <svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><path fill="currentColor" d="M13.992 16c-.044 1.356-.119 2.762-.872 3.938c-.288.449-.65.857-1.107 1.14c-1.107.686-2.53.522-3.383-.477a2.67 2.67 0 0 1-.639-1.548c-.016-.245.024-.465.035-.708l-.012-.688c-.054-.859-.209-1.719-.537-2.516c-.261-.066-.326-.091-.612-.121c-.29-.03-.602-.01-.89-.064c-.907-.171-1.631-.788-2.1-1.562c-.698-1.152-.876-2.573-.876-3.894c0-1.895.455-4.518 2.469-5.31c.636-.25 1.294-.209 1.955-.108C8.589 2.724 10.093 2.045 11.879 2h2.062c.504.012.816.031 1.313.127c2.917.565 5.012 2.815 5.564 5.699l.787 4.721c.159 1.265-.423 2.512-1.572 3.114c-.428.224-.875.32-1.353.339Zm4.814-2.017c.58-.095.882-.637.813-1.187l-.766-4.594c-.396-2.069-1.878-3.702-3.98-4.109a5 5 0 0 0-.98-.093h-1.964c-1.044.026-2.05.379-2.783 1.145c-.728.762-.876 1.584-.995 2.597c-.148 1.261-.259 2.537.062 3.78c.283 1.095.828 2.075 1.223 3.126c.173.458.295.931.387 1.412c.094.485.156.978.187 1.471l.015.9c-.016.374-.098.776.285 1.002c.545.322 1.1-.483 1.29-.872c.317-.651.346-1.449.378-2.158c.027-.611-.084-1.27.303-1.797c.279-.381.679-.569 1.139-.606h5.179Z"/></svg>
                  </button>
                  <button type="button" class="comment-action-btn reply" title="回复" aria-label="回复" @click="replyDialog(item, item)">
                    <svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="2" d="M3 6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-3.697a1 1 0 0 0-.555.168l-2.61 1.74a.25.25 0 0 1-.277 0l-2.61-1.74A1 1 0 0 0 8.698 18H5a2 2 0 0 1-2-2z"/></svg>
                  </button>
                </div>
              </div>

              <div class="comment-text-wrap" :class="{ 'is-collapsible': isLong(item), 'is-collapsed': isLong(item) && !isExpanded(item) }">
                <div class="comment-text comment-markdown"><span v-html="item.commentContent"></span></div>
              </div>
              <button v-if="isLong(item)" type="button" class="comment-fold-btn" @click="toggleExpand(item)">
                {{ isExpanded(item) ? '收起' : '展开' }}
              </button>

              <!-- 来源信息：城市 / 浏览器+版本 / 设备+系统版本（复刻 ragnote 三徽标，缺数据不渲染） -->
              <span class="comment-meta-line comment-source-line" v-if="hasSource(item)">
                <span class="comment-source-badge" v-if="cityOf(item.ipLocation)" :title="item.ipLocation">
                  <svg class="badge-icon" viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" d="M15 11a3 3 0 1 1-6 0a3 3 0 0 1 6 0Z"/><path fill="none" stroke="currentColor" stroke-width="2" d="M20 11c0 5.396-5.896 9.108-7.565 10.05a.87.87 0 0 1-.87 0C9.895 20.108 4 16.396 4 11a8 8 0 1 1 16 0Z"/></svg>
                  {{ cityOf(item.ipLocation) }}
                </span>
                <span class="comment-source-badge" v-if="browserText(item)">
                  <svg class="badge-icon" viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.6 2.7 3.6 5.8 3.6 9s-1 6.3-3.6 9c-2.6-2.7-3.6-5.8-3.6-9s1-6.3 3.6-9Z"/></g></svg>
                  {{ browserText(item) }}
                </span>
                <span class="comment-source-badge" v-if="deviceText(item)">
                  <svg v-if="item.deviceType === 'Mobile' || item.deviceType === 'Pad'" class="badge-icon" viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" d="M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z"/><path fill="none" stroke="currentColor" stroke-width="2" d="M11 18h2"/></svg>
                  <svg v-else class="badge-icon" viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" d="M3 5h18a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z"/><path fill="none" stroke="currentColor" stroke-width="2" d="M8 20h8M12 16v4"/></svg>
                  {{ deviceText(item) }}
                </span>
              </span>

              <!-- 回复 -->
              <div class="comment-replies" v-if="hasReplies(item)">
                <article class="comment-reply" v-for="(childItem, i) in item.childComments.list" :key="i">
                  <div class="comment-avatar reply-avatar comment-avatar-image" v-if="childItem.avatar && !avatarFailed.has(childItem.id)">
                    <img :src="childItem.avatar" :alt="childItem.username" @error="markAvatarFailed(childItem.id)" />
                  </div>
                  <div class="comment-avatar reply-avatar guest-avatar" v-else>
                    <span class="guest-avatar-mark">{{ (childItem.username || '?').slice(0, 1) }}</span>
                  </div>
                  <div class="comment-content-area reply-content-area">
                    <div class="comment-topline">
                      <div class="comment-head-content">
                        <div class="comment-author-line">
                          <span class="comment-author">{{ childItem.username }}</span>
                          <span class="comment-master" v-if="childItem.userId === userId">主人翁</span>
                          <span class="comment-time">{{ formatDate(childItem.createTime) }}</span>
                          <span class="comment-reply-label" v-if="childItem.parentUsername"> @{{ childItem.parentUsername }}</span>
                        </div>
                      </div>
                      <div class="comment-actions comment-actions-inline">
                        <button type="button" class="comment-action-btn like" :aria-label="'点赞回复，当前 ' + (childItem.likeCount || 0) + ' 个赞'">
                          <svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2" d="M7.845 18.797C8.67 20.152 10.213 21 11.904 21h2.013a6 6 0 0 0 5.919-5.014l.776-4.657A2 2 0 0 0 18.639 9H13.5a.503.503 0 0 1-.5-.5c-.01-1.235-.074-2.65-.499-3.5c-.5-1-1.156-1.5-2-1.5S8.892 4.373 9 5.281c.108.909-.078 2.625-.5 3.719S7 11.961 7 14c0 1.007.113 2.126.262 3.168c.086.598.289 1.146.583 1.63Zm0 0A4.5 4.5 0 0 1 6.5 19C5.12 19 4 17.5 4 14.5S5.12 10 6.5 10c.641 0 1.214-.137 1.718-.333"/></svg>
                          <span class="comment-action-count">{{ childItem.likeCount || 0 }}</span>
                        </button>
                        <button type="button" class="comment-action-btn report" title="举报评论" aria-label="举报评论" @click="onReport">
                          <svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><path fill="currentColor" d="M13.992 16c-.044 1.356-.119 2.762-.872 3.938c-.288.449-.65.857-1.107 1.14c-1.107.686-2.53.522-3.383-.477a2.67 2.67 0 0 1-.639-1.548c-.016-.245.024-.465.035-.708l-.012-.688c-.054-.859-.209-1.719-.537-2.516c-.261-.066-.326-.091-.612-.121c-.29-.03-.602-.01-.89-.064c-.907-.171-1.631-.788-2.1-1.562c-.698-1.152-.876-2.573-.876-3.894c0-1.895.455-4.518 2.469-5.31c.636-.25 1.294-.209 1.955-.108C8.589 2.724 10.093 2.045 11.879 2h2.062c.504.012.816.031 1.313.127c2.917.565 5.012 2.815 5.564 5.699l.787 4.721c.159 1.265-.423 2.512-1.572 3.114c-.428.224-.875.32-1.353.339Zm4.814-2.017c.58-.095.882-.637.813-1.187l-.766-4.594c-.396-2.069-1.878-3.702-3.98-4.109a5 5 0 0 0-.98-.093h-1.964c-1.044.026-2.05.379-2.783 1.145c-.728.762-.876 1.584-.995 2.597c-.148 1.261-.259 2.537.062 3.78c.283 1.095.828 2.075 1.223 3.126c.173.458.295.931.387 1.412c.094.485.156.978.187 1.471l.015.9c-.016.374-.098.776.285 1.002c.545.322 1.1-.483 1.29-.872c.317-.651.346-1.449.378-2.158c.027-.611-.084-1.27.303-1.797c.279-.381.679-.569 1.139-.606h5.179Z"/></svg>
                        </button>
                        <button type="button" class="comment-action-btn reply" :title="'回复 @' + childItem.username" :aria-label="'回复 @' + childItem.username" @click="replyDialog(childItem, item)">
                          <svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="2" d="M3 6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-3.697a1 1 0 0 0-.555.168l-2.61 1.74a.25.25 0 0 1-.277 0l-2.61-1.74A1 1 0 0 0 8.698 18H5a2 2 0 0 1-2-2z"/></svg>
                        </button>
                      </div>
                    </div>
                    <div class="comment-text-wrap">
                      <div class="comment-text comment-markdown"><span v-html="childItem.commentContent"></span></div>
                    </div>
                    <!-- 回复来源徽标 -->
                    <span class="comment-meta-line comment-source-line" v-if="hasSource(childItem)">
                      <span class="comment-source-badge" v-if="cityOf(childItem.ipLocation)" :title="childItem.ipLocation">
                        <svg class="badge-icon" viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" d="M15 11a3 3 0 1 1-6 0a3 3 0 0 1 6 0Z"/><path fill="none" stroke="currentColor" stroke-width="2" d="M20 11c0 5.396-5.896 9.108-7.565 10.05a.87.87 0 0 1-.87 0C9.895 20.108 4 16.396 4 11a8 8 0 1 1 16 0Z"/></svg>
                        {{ cityOf(childItem.ipLocation) }}
                      </span>
                      <span class="comment-source-badge" v-if="browserText(childItem)">
                        <svg class="badge-icon" viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.6 2.7 3.6 5.8 3.6 9s-1 6.3-3.6 9c-2.6-2.7-3.6-5.8-3.6-9s1-6.3 3.6-9Z"/></g></svg>
                        {{ browserText(childItem) }}
                      </span>
                      <span class="comment-source-badge" v-if="deviceText(childItem)">
                        <svg v-if="childItem.deviceType === 'Mobile' || childItem.deviceType === 'Pad'" class="badge-icon" viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" d="M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z"/><path fill="none" stroke="currentColor" stroke-width="2" d="M11 18h2"/></svg>
                        <svg v-else class="badge-icon" viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" d="M3 5h18a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z"/><path fill="none" stroke="currentColor" stroke-width="2" d="M8 20h8M12 16v4"/></svg>
                        {{ deviceText(childItem) }}
                      </span>
                    </span>
                  </div>
                </article>

                <button type="button" class="comment-reply-toggle"
                        v-if="item.childComments.list.length < item.childComments.total"
                        @click="toChildPage(item)">
                  展开更多回复
                </button>
              </div>
            </div>
          </div>
        </article>
      </div>

      <!-- 分页 -->
      <proPage :current="pagination.current"
               :size="pagination.size"
               :total="pagination.total"
               :buttonSize="6"
               :color="$constant.commentPageColor"
               @toPage="toPage">
      </proPage>
    </template>

    <div v-else class="comment-empty">
      <i>来发第一个留言啦~</i>
    </div>

    <el-dialog title="留言"
               v-model="replyDialogVisible"
               width="30%"
               :before-close="handleClose"
               :append-to-body="true"
               :close-on-click-modal="false"
               destroy-on-close
               center>
      <div>
        <commentBox :disableGraffiti="true"
                    @submitComment="submitReply">
        </commentBox>
      </div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, nextTick, inject } from 'vue'
import { ElMessage } from 'element-plus'
import { commentApi } from '@/api/index.js'
import commentBox from './CommentBox.vue'
import proPage from '../../base/ProPage.vue'
import { getCommentTotal } from '@/api/modules/comment.js'

// 导入类型
import type { CommonUtils, AppConstants, Comment } from '@/types'

// 注入全局属性
const $common = inject<CommonUtils>('$common')!
const $constant = inject<AppConstants>('$constant')!

// Props定义
// source/userId 是业务主键与用户主键（后端 Long），ID 全链路字符串，不得在组件内做数字归一
const props = defineProps<{
  source: string
  type: string
  userId: string
}>()

// 响应式数据
const isGraffiti = ref(false)
const total = ref<number>(0)
const replyDialogVisible = ref(false)
const floorComment = reactive<Comment>({id: '', source: '', type: '', userId: '', likeCount: 0, commentContent: '', commentInfo: '', createTime: ''})
const replyComment = reactive<Comment>({id: '', source: '', type: '', userId: '', likeCount: 0, commentContent: '', commentInfo: '', createTime: ''})
const comments = ref<Comment[]>([])
const commentContentRef = ref<HTMLElement | null>(null)

type SortMode = 'default' | 'newest' | 'oldest' | 'hot'
const sortMode = ref<SortMode>('default')

function setSort(mode: SortMode): void {
  sortMode.value = mode
}

const sortedComments = computed<Comment[]>(() => {
  if (sortMode.value === 'default') return comments.value
  const arr = [...comments.value]
  const t = (c: Comment) => new Date((c.createTime || '').replace(/-/g, '/')).getTime() || 0
  if (sortMode.value === 'hot') {
    arr.sort((a, b) => (b.likeCount || 0) - (a.likeCount || 0))
  } else {
    arr.sort((a, b) => sortMode.value === 'newest' ? t(b) - t(a) : t(a) - t(b))
  }
  return arr
})

// 折叠展开
const expandedIds = ref<Set<string>>(new Set())
function plainLen(html: string): number {
  return (html || '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim().length
}
function isLong(item: Comment): boolean {
  return plainLen(item.commentContent) > 160
}
function isExpanded(item: Comment): boolean {
  return !item.id || expandedIds.value.has(item.id)
}
function toggleExpand(item: Comment): void {
  if (!item.id) return
  const s = new Set(expandedIds.value)
  s.has(item.id) ? s.delete(item.id) : s.add(item.id)
  expandedIds.value = s
}

// 头像加载失败回退到游客渐变头像
const avatarFailed = ref<Set<string>>(new Set())
function markAvatarFailed(id?: string): void {
  if (!id) return
  const s = new Set(avatarFailed.value)
  s.add(id)
  avatarFailed.value = s
}

function formatDate(t?: string): string {
  return (t || '').slice(0, 16)
}

// 来源徽标：城市 / 浏览器+版本 / 设备+系统版本（后端提交时解析落库下发，缺数据不渲染）
function cityOf(loc?: string): string {
  if (!loc) return ''
  const parts = loc.split('|').map(s => s.trim()).filter(s => s && s !== '0')
  return parts.length ? parts[parts.length - 1] : ''
}
function browserText(item: Comment): string {
  // browser 已是"名称 版本"合并串（如 Chrome 120）
  return item.browser || ''
}
function deviceText(item: Comment): string {
  // 仅展示操作系统（含版本，如 Windows 10 / Android 13），不显示设备类型文字（PC/Mobile/Pad）
  return item.os || ''
}
function hasSource(item: Comment): boolean {
  return !!(cityOf(item.ipLocation) || browserText(item) || deviceText(item))
}

function onReport(): void {
  ElMessage.info('举报功能待接入')
}

function hasReplies(item: Comment): boolean {
  return !!(item.childComments && !($common.isEmpty(item.childComments.list)))
}

// 分页类型定义
interface Pagination {
  current: number
  size: number
  total: number
  source: string
  commentType: string
  floorCommentId: string | null
}

const pagination = reactive<Pagination>({
  current: 1,
  size: 10,
  total: 0,
  source: props.source,
  commentType: props.type,
  floorCommentId: null
})

// 方法
defineExpose({
  toPage,
  getTotal,
  toChildPage,
  emoji,
  getComments,
  addGraffitiComment,
  submitComment,
  submitReply,
  replyDialog,
  handleClose
})

function toPage(page: number): void {
  pagination.current = page
  window.scrollTo({
    top: commentContentRef.value?.offsetTop || 0
  })
  getComments(pagination)
}

function getTotal(): void {
  getCommentTotal(props.source, props.type)
    .then((res) => {
      // getCommentTotal 已返回后端 data 中的评论数，不能再取 res.data
      total.value = typeof res === 'number' ? res : 0
    })
    .catch((error: any) => {
      ElMessage.error(error.message || '获取评论数量失败')
    })
}

function toChildPage(comment: Comment): void {
  if (!comment.childComments) comment.childComments = { current: 0 }
  comment.childComments.current += 1
  const pageData: Pagination = {
    current: comment.childComments.current,
    size: 5,
    total: 0,
    source: props.source,
    commentType: props.type,
    floorCommentId: comment.id
  }
  getComments(pageData, comment, true)
}

function emoji(commentsList: Comment[], flag: boolean): void {
  commentsList.forEach(c => {
    c.commentContent = c.commentContent.replace(/\n/g, '<br/>')
    c.commentContent = $common.faceReg(c.commentContent)
    c.commentContent = $common.pictureReg(c.commentContent)
    if (flag) {
      if (!c.childComments || !c.childComments.list) return
      if ($common.isEmpty(c.childComments) || $common.isEmpty(c.childComments.list)) return
      c.childComments.list.forEach(cc => {
        // 修复这里的错误，应该是cc.commentContent而不是c.commentContent
        cc.commentContent = cc.commentContent.replace(/\n/g, '<br/>')
        cc.commentContent = $common.faceReg(cc.commentContent)
        cc.commentContent = $common.pictureReg(cc.commentContent)
      })
    }
  })
}

function getComments(pageData: Pagination, comment: Comment = {id: '', source: '', type: '', userId: '', likeCount: 0, commentContent: '', commentInfo: '', createTime: ''}, isToPage: boolean = false): void {
  commentApi.listComment(pageData)
    .then((res) => {
      if (!res || !res.list) return
      if ($common.isEmpty(res) || $common.isEmpty(res.list)) return

      if (!comment || !comment.id) {
        comments.value = res.list
        pageData.total = res.total
        emoji(comments.value, true)
      } else {
        if (isToPage === false) {
          comment.childComments = res
        } else {
          comment.childComments.total = res.total
          if (!comment.childComments.list) comment.childComments.list = []
          comment.childComments.list = comment.childComments.list.concat(res.list)
        }
        emoji(comment.childComments.list, false)
      }

      nextTick(() => {
        $common.imgShow(".comment-section .pictureReg")
      })
    })
    .catch((error: any) => {
      ElMessage.error(error.message || '获取评论失败')
    })
}

function addGraffitiComment(graffitiComment: string): void {
  submitComment(graffitiComment)
}

function submitComment(commentContent: string): void {
  const comment = {
    source: props.source,
    type: props.type,
    commentContent: commentContent
  }

  commentApi.saveComment(comment)
    .then((res) => {
      ElMessage.success('保存成功！')
      Object.assign(pagination, {
        current: 1,
        size: 10,
        total: 0,
        source: props.source,
        commentType: props.type,
        floorCommentId: null
      })
      getComments(pagination)
      getTotal()
    })
    .catch((error: any) => {
      ElMessage.error(error.message || '保存评论失败')
    })
}

function submitReply(commentContent: string): void {
  const comment = {
    source: props.source,
    type: props.type,
    floorCommentId: floorComment.id,
    commentContent: commentContent,
    parentCommentId: replyComment.id,
    parentUserId: replyComment.userId
  }

  const currentFloorComment = { ...floorComment }

  commentApi.saveComment(comment)
    .then((res) => {
      const pageData: Pagination = {
        current: 1,
        size: 5,
        total: 0,
        source: props.source,
        commentType: props.type,
        floorCommentId: currentFloorComment.id
      }
      getComments(pageData, currentFloorComment)
      getTotal()
    })
    .catch((error: any) => {
      ElMessage.error(error.message || '保存回复失败')
    })
  handleClose()
}

function replyDialog(comment: Comment, floorCommentData: Comment): void {
  Object.assign(replyComment, comment)
  Object.assign(floorComment, floorCommentData)
  replyDialogVisible.value = true
}

function handleClose(): void {
  replyDialogVisible.value = false
  Object.keys(floorComment).forEach(key => delete floorComment[key])
  Object.keys(replyComment).forEach(key => delete replyComment[key])
}

// 生命周期钩子
onMounted(() => {
  getComments(pagination)
  getTotal()
})
</script>

<style scoped>
.article-comments {
  margin-top: 15px;
  padding-top: 20px;
  border-top: 1px solid var(--borderColor);
}

/* 工具栏 */
.comment-list-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 20px;
  margin: 28px 0 18px;
}

.comment-count {
  font-size: 22px;
  font-weight: 700;
  color: var(--articleFontColor);
}

.comment-sort-switch {
  display: inline-flex;
  align-items: center;
  gap: 18px;
  margin-left: auto;
}

.comment-sort-btn {
  border: 0;
  background: transparent;
  color: var(--greyFont);
  font-size: 15px;
  font-weight: 400;
  padding: 0;
  cursor: pointer;
  transition: color 0.2s, opacity 0.2s;
}

.comment-sort-btn:hover {
  color: var(--articleFontColor);
}

.comment-sort-btn.active {
  color: var(--articleFontColor);
  font-weight: 500;
}

/* 线程卡片 */
.comment-thread {
  --thread-root-size: 48px;
  --thread-reply-size: 30px;
  --thread-branch-width: 14px;
  --thread-replies-gap: 14px;
  --thread-line-color: color-mix(in srgb, var(--greyFont) 38%, var(--borderColor));
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 0;
  padding: 18px 0;
}

.comment-thread + .comment-thread {
  margin-top: 6px;
  padding-top: 22px;
  border-top: 1px solid var(--borderColor);
}

.comment-card {
  display: flex;
  gap: 16px;
  position: relative;
}

.comment-thread.has-replies .comment-card::before {
  content: '';
  position: absolute;
  left: calc(var(--thread-root-size) / 2 - 1px);
  top: calc(var(--thread-root-size) + 4px);
  bottom: calc(-1 * var(--thread-replies-gap));
  width: 2px;
  background: var(--thread-line-color);
  pointer-events: none;
}

/* 头像 */
.comment-avatar {
  width: var(--thread-root-size);
  height: var(--thread-root-size);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  font-weight: 800;
  flex-shrink: 0;
  overflow: hidden;
}

.comment-avatar-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

/* 游客头像：蓝色渐变 + 装饰眼睛（复刻 ragnote guest-avatar） */
.guest-avatar {
  position: relative;
  overflow: hidden;
  background: radial-gradient(circle at 68% 30%, rgba(255, 255, 255, 0.28) 0, rgba(255, 255, 255, 0.28) 19%, transparent 20%),
    linear-gradient(145deg, #4f6fe5 0%, #4265d1 58%, #3657bd 100%);
  color: #fff;
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.18) inset;
}

.guest-avatar::before,
.guest-avatar::after {
  content: '';
  position: absolute;
  inset: 25% 33.33%;
  border: 2px solid rgba(255, 255, 255, 0.88);
  border-radius: 999px;
}

.guest-avatar::after {
  inset: 25% 45.83%;
  border-left: 0;
  border-top-left-radius: 0;
  border-bottom-left-radius: 0;
}

.guest-avatar-mark {
  position: relative;
  z-index: 1;
  font-size: 0;
}

.comment-content-area {
  flex: 1 1 0;
  min-width: 0;
  width: 100%;
}

.comment-topline {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  margin-bottom: 4px;
}

.comment-head-content {
  flex: 1 1 auto;
  min-width: 0;
}

.comment-author-line {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.comment-author {
  font-size: 15px;
  font-weight: 600;
  color: var(--articleFontColor);
}

.comment-master {
  color: #16a34a;
  border: 1px solid #16a34a;
  border-radius: 0.2rem;
  font-size: 12px;
  padding: 1px 5px;
}

.comment-time {
  font-size: 13px;
  color: var(--greyFont);
  flex-shrink: 0;
}

/* 操作按钮 */
.comment-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin-top: 10px;
}

.comment-actions-inline {
  flex: 0 0 auto;
  width: auto;
  margin: 0 0 0 auto;
  justify-content: flex-end;
  flex-wrap: nowrap;
  gap: 10px;
}

.comment-action-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 3px;
  min-width: 18px;
  min-height: 22px;
  border: 0;
  background: transparent;
  color: color-mix(in srgb, var(--greyFont) 82%, var(--articleFontColor));
  padding: 0;
  font-size: 14px;
  cursor: pointer;
  transition: color 0.2s, opacity 0.2s, transform 0.2s;
}

.comment-action-btn:hover {
  color: var(--articleFontColor);
}

.comment-action-count {
  line-height: 1;
}

/* 正文 */
.comment-text-wrap {
  position: relative;
}

.comment-text-wrap.is-collapsed {
  line-height: 1.68;
  max-height: 141.12px;
  overflow: hidden;
}

.comment-text {
  font-size: 14px;
  line-height: 1.68;
  color: var(--articleFontColor);
  white-space: pre-wrap;
  word-break: break-word;
}

.comment-markdown {
  white-space: normal;
}

.comment-markdown p {
  margin: 0 0 8px;
}

.comment-markdown p:last-child {
  margin-bottom: 0;
}

.comment-fold-btn {
  display: block;
  margin: 2px 0 0;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--themeBackground);
  font-size: 14px;
  line-height: 1.68;
  text-align: left;
  cursor: pointer;
}

/* 来源信息 */
.comment-meta-line {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  min-width: 0;
  margin-top: 4px;
}

.comment-source-line {
  display: flex;
  align-items: center;
  gap: 4px 14px;
  flex-wrap: wrap;
  margin: 8px 0 0;
}

.comment-source-badge {
  display: inline-flex;
  align-items: center;
  max-width: 220px;
  color: var(--greyFont);
  font-size: 12px;
  line-height: 1.4;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.comment-source-badge .badge-icon {
  flex-shrink: 0;
  margin-right: 4px;
  vertical-align: -0.15em;
}

/* 回复 */
.comment-replies {
  margin-left: calc(var(--thread-root-size) / 2 - 1px);
  margin-top: var(--thread-replies-gap);
  padding-left: var(--thread-branch-width);
  display: flex;
  flex-direction: column;
  gap: 0;
}

.comment-reply {
  --thread-node-top-inset: 0px;
  position: relative;
  display: flex;
  gap: 10px;
  padding: 0 0 10px;
}

.comment-reply + .comment-reply {
  --thread-node-top-inset: 10px;
  padding-top: 10px;
}

.comment-reply::before,
.comment-reply::after {
  content: '';
  position: absolute;
  left: calc(-1 * var(--thread-branch-width));
  top: 0;
  pointer-events: none;
}

.comment-reply::before {
  bottom: 0;
  width: 2px;
  background: var(--thread-line-color);
}

.comment-reply::after {
  box-sizing: border-box;
  width: calc(var(--thread-branch-width) - 4px);
  height: calc(var(--thread-reply-size) / 2 + var(--thread-node-top-inset));
  border-left: 2px solid var(--thread-line-color);
  border-bottom: 2px solid var(--thread-line-color);
  border-bottom-left-radius: 10px;
}

.comment-reply:last-of-type::before {
  display: none;
}

.reply-avatar {
  width: var(--thread-reply-size);
  height: var(--thread-reply-size);
  font-size: 12px;
}

.reply-avatar.guest-avatar::before {
  inset: 8px 11px;
  border-width: 2px;
}

.reply-avatar.guest-avatar::after {
  inset: 8px 15px;
  border-width: 2px;
}

.reply-content-area {
  flex: 1 1 0;
  min-width: 0;
}

.comment-reply-label {
  margin: 0;
  font-size: 12px;
  color: var(--greyFont);
  opacity: 0.82;
}

.comment-reply-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  align-self: flex-start;
  width: fit-content;
  max-width: 100%;
  margin: 12px 0 4px;
  min-height: 36px;
  padding: 8px 20px;
  border: 1px solid var(--borderColor);
  background: transparent;
  color: var(--greyFont);
  border-radius: 999px;
  font-size: 13px;
  font-weight: 700;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  opacity: 0.92;
  transition: color 0.2s, opacity 0.2s, background 0.2s, border-color 0.2s, transform 0.12s;
}

.comment-reply-toggle:hover {
  color: var(--articleFontColor);
  opacity: 1;
}

.comment-reply-toggle:active {
  transform: scale(0.97);
}

.comment-empty {
  text-align: center;
  color: var(--greyFont);
  padding: 24px 0;
}

/* 评论正文里的表情/图片尺寸约束 */
.comment-text :deep(img.faceReg),
.comment-text :deep(img.comment-emoji-img) {
  width: 24px;
  height: 24px;
  vertical-align: -0.35em;
  margin: 0 2px;
  object-fit: contain;
  display: inline-block;
}

.comment-text :deep(img.pictureReg) {
  border-radius: 8px;
  max-width: 250px;
  cursor: pointer;
}

@media (max-width: 640px) {
  .comment-thread {
    --thread-root-size: 40px;
  }
}
</style>
