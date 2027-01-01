<template>
  <section class="comment-section article-comments" aria-label="评论区">
    <CommentBox :key="sourceKey" :send="publish" :busy="sending" />

    <div ref="toolbar" class="comment-list-toolbar">
      <button v-if="countFailed" type="button" class="retry" @click="loadCount">重试获取评论数</button>
      <span v-else class="comment-count">{{ count == null ? '评论' : count + ' 条评论' }}</span>
      <div class="comment-sort-switch" role="group" aria-label="评论排序">
        <button v-for="sort in sorts" :key="sort.id" type="button" class="comment-sort-btn"
                :disabled="sending" :aria-pressed="order === sort.id" @click="setOrder(sort.id)">
          {{ sort.label }}
        </button>
      </div>
    </div>
    <ContentState v-if="loading" loading compact text="正在加载评论…" />
    <ContentState v-else-if="loadFailed" compact retry text="评论暂时无法加载" @retry="refresh()" />
    <div v-else-if="!comments.length" class="comment-empty">还没有评论，来分享你的想法吧。</div>
    <div v-else class="comment-list-wrap">
      <CommentRow v-for="item in comments" :key="item.id" :item="item" :owner="userId" :actions="actions"
                  :disabled="sending" @reply="openReply(item, item)">
        <div class="comment-replies" v-if="item.childComments && (item.childComments.total || failedReplies.has(item.id) || loadingReplies.has(item.id))">
          <CommentRow v-for="reply in item.childComments.list" :key="reply.id" :item="reply" :owner="userId"
                      :actions="actions" reply :disabled="sending" @reply="openReply(reply, item)" />
          <button v-if="failedReplies.has(item.id) || loadingReplies.has(item.id) || remaining(item) > 0"
                  type="button" class="comment-reply-toggle" :disabled="loadingReplies.has(item.id) || sending"
                  @click="readReplies(item, failedReplies.get(item.id))">
            {{ loadingReplies.has(item.id) ? '加载中…' : failedReplies.has(item.id) ? '重试加载回复' : '展开更多回复（' + remaining(item) + '）' }}
          </button>
          <CommentRow v-for="reply in recent.get(item.id)" :key="reply.id" :item="reply" :owner="userId"
                      :actions="actions" reply :disabled="sending" @reply="openReply(reply, item)" />
        </div>
      </CommentRow>
      <nav v-if="page.total > page.size" class="comment-pagination" aria-label="评论分页">
        <button type="button" :disabled="page.current <= 1 || sending" @click="toPage(page.current - 1)">上一页</button>
        <span>{{ page.current }} / {{ pageCount }}</span>
        <button type="button" :disabled="page.current >= pageCount || sending" @click="toPage(page.current + 1)">下一页</button>
      </nav>
    </div>

    <el-dialog v-model="dialog" width="min(520px, 94vw)" :title="'回复 @' + (target?.parent.username || '匿名')"
               class="comment-reply-dialog" append-to-body destroy-on-close :close-on-click-modal="false" :close-on-press-escape="!sending"
               :show-close="!sending" @opened="replyBox?.focus()" @closed="target = undefined">
      <div class="reply-quote" v-if="target">{{ target.parent.commentContent }}</div>
      <CommentBox v-if="target" ref="replyBox" reply :busy="sending" :send="sendReply" />
    </el-dialog>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue'
import { useUiStore, useUserStore } from '@/stores'
import { useCommentThreads, type ReplyTarget } from '@/composables/useCommentThreads'
import { useCommentActions } from '@/composables/useCommentActions'
import type { CommentOrder } from '@/api/modules/comment'
import type { Comment } from '@/types'
import CommentBox from './CommentBox.vue'
import CommentRow from './CommentRow.vue'
import ContentState from '@/components/base/ContentState.vue'

const props = defineProps<{ source: string; type: string; userId: string }>()
const emit = defineEmits<{ count: [value: number] }>()
const user = useUserStore()
const ui = useUiStore()
const toolbar = ref<HTMLElement>()
const dialog = ref(false)
const target = shallowRef<ReplyTarget>()
const replyBox = ref<InstanceType<typeof CommentBox>>()
const sorts = [
  { id: 'oldest', label: '按正序' },
  { id: 'newest', label: '按倒序' },
  { id: 'hot', label: '按热度' },
] as const
const {
  comments, order, page, count, loading, loadFailed, countFailed, sending, sourceKey, recent,
  loadingReplies, failedReplies, loadCount, loadPage, refresh, readReplies, publish,
} = useCommentThreads(props, () => user.currentUser?.id, value => emit('count', value))

const pageCount = computed(() => Math.ceil(page.total / page.size))
const visible = computed(() => [...comments.value, ...Array.from(recent.values()).flat()])
const actions = useCommentActions(visible, () => sourceKey.value, () => ui.openAuthModal(), () => { void refresh() })

function remaining(root: Comment) {
  const child = root.childComments
  return child ? child.total - child.list.length - (recent.get(root.id)?.length ?? 0) : 0
}

function setOrder(value: CommentOrder) {
  if (order.value === value) return
  order.value = value
  void loadPage(1)
}

function toPage(next: number) {
  if (sending.value) return
  toolbar.value?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  void loadPage(next)
}

function openReply(parent: Comment, root: Comment) {
  if (!user.currentUser?.id) return ui.openAuthModal()
  target.value = { parent, root }
  dialog.value = true
}

async function sendReply(text: string, notify: boolean) {
  if (!target.value) return false
  const saved = await publish(text, notify, target.value)
  if (saved) dialog.value = false
  return saved
}

watch(sourceKey, () => {
  dialog.value = false
  target.value = undefined
})
</script>

<style scoped>
.article-comments { margin-top: 15px; padding-top: 20px; border-top: 1px solid var(--borderColor); min-width: 0; }
.comment-list-toolbar {
  display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px;
  margin: 26px 0 8px; scroll-margin-top: 85px; color: var(--articleFontColor);
}
.comment-count { font-size: 20px; font-weight: 700; }
.comment-sort-switch { display: inline-flex; background: var(--favoriteBg); border-radius: 9px; padding: 3px; }
.comment-sort-btn, .comment-reply-toggle, .retry {
  border: none; border-radius: 7px; background: transparent; font-size: 13px; cursor: pointer;
  min-height: 32px; padding: 4px 12px; color: var(--greyFont);
}
.comment-sort-btn[aria-pressed="true"] { background: var(--card-bg); color: var(--primary-blue); font-weight: 600; }
.comment-replies { margin: 8px 0 0 2px; padding-left: 13px; border-left: 1px solid var(--borderColor); }
.comment-reply-toggle, .retry { margin-top: 8px; color: var(--primary-blue); background: var(--favoriteBg); }
.comment-pagination { display: flex; gap: 12px; flex-wrap: wrap; justify-content: center; align-items: center; font-size: 14px; }
.comment-pagination button { color: var(--primary-blue); padding: 10px; background: var(--favoriteBg); border-radius: 6px; border: 0; cursor: pointer; }
.comment-pagination button:disabled { color: var(--greyFont); opacity: .65; cursor: default; }
.comment-empty { padding: 28px 0; text-align: center; color: var(--greyFont); }
.reply-quote {
  margin-bottom: 14px; padding: 8px 12px; border-left: 3px solid var(--primary-blue);
  background: var(--favoriteBg); color: var(--greyFont); font-size: 13px; line-height: 1.6;
  max-height: 5em; overflow: auto; overflow-wrap: anywhere; white-space: pre-wrap;
}
@media (max-width: 640px) {
  .comment-sort-btn, .comment-reply-toggle, .retry { min-height: 40px; }
  .comment-count { font-size: 18px; }
  .comment-sort-btn { padding: 4px 10px; }
  .comment-replies { margin-left: -20px; }
}
</style>

<style>
.comment-reply-dialog .el-dialog__title { overflow-wrap: anywhere; }
.comment-reply-dialog .el-dialog__header { padding-right: 32px; }
@media (max-width: 640px) {
  .comment-reply-dialog { margin-top: 6vh; margin-bottom: 6vh; }
}
</style>
