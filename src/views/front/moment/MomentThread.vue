<template>
  <section class="moment-thread" aria-label="动态评论">
    <div v-if="comments.length" class="comments-list">
      <div v-for="item in comments" :key="item.id" class="comment-item">
        <span class="comment-author">{{ item.username || '匿名' }}</span>
        <template v-if="item.parentId && item.parentId !== '0'">
          回复 <span class="comment-author">{{ item.parentUsername || '匿名' }}</span>
        </template>：<MomentText :content="item.content" />
        <CommentActions :actions="actions" :item="item" :disabled="sending" @reply="open(item)" />
      </div>
    </div>
    <ContentState v-if="loading" loading compact text="正在加载评论…" />
    <ContentState v-else-if="failed" compact retry text="评论暂时无法加载" @retry="loadComments" />
    <button v-else-if="total > comments.length" class="more-comments" type="button" @click="loadComments">
      查看全部 {{ total }} 条评论
    </button>

    <div v-if="expanded" ref="box" class="comment-box">
      <div v-if="reply" class="reply-label">
        回复 {{ reply.username || '匿名' }}
        <button type="button" :disabled="sending" @click="reply = undefined">取消回复</button>
      </div>
      <textarea ref="textarea" v-model="draft" :disabled="sending" class="comment-textarea"
                aria-label="评论内容" placeholder="写下你的评论…" maxlength="200" rows="2"
                @keydown.ctrl.enter.prevent="submitComment" @keydown.meta.enter.prevent="submitComment"></textarea>
      <div class="comment-toolbar">
        <button type="button" title="表情" :aria-expanded="emoji" :disabled="sending" @click="emoji = !emoji">
          <el-icon><ChatDotRound /></el-icon>
        </button>
        <button type="button" title="图片" :disabled="sending" @click="picture = true; emoji = false">
          <el-icon><Picture /></el-icon>
        </button>
        <span>{{ draft.length }} / 200</span>
      </div>
      <div class="comment-toolbar send-row">
        <label class="notify"><input v-model="notifyReply" type="checkbox" :disabled="sending" /> 回复时邮件通知我</label>
        <button type="button" class="ct-send" :disabled="sending || !draft.trim()" @click="submitComment">
          {{ sending ? '发送中…' : '发送' }}
        </button>
      </div>
      <EmojiPicker v-if="emoji" visible @pick="insertToken" />
      <el-dialog v-if="picture" v-model="picture" title="添加图片" width="min(420px, 92vw)" append-to-body destroy-on-close>
        <UploadPicture scope="web" prefix="comment-image" :max-size="2" :max-number="1" @add-picture="addPicture" />
      </el-dialog>
    </div>
  </section>
</template>

<script setup lang="ts">
import { defineAsyncComponent, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { ChatDotRound, Picture } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useUserStore } from '@/stores'
import { getComments, postComment, type MomentComment, type MomentItem } from '@/api/modules/moment'
import ContentState from '@/components/base/ContentState.vue'
import MomentText from '@/components/business/comment/CommentText.vue'
import CommentActions from '@/components/business/comment/CommentActions.vue'
import { useCommentActions } from '@/composables/useCommentActions'

const EmojiPicker = defineAsyncComponent(() => import('@/components/business/comment/EmojiPicker.vue'))
const UploadPicture = defineAsyncComponent(() => import('@/components/media/UploadPicture.vue'))
const props = defineProps<{ moment: MomentItem }>()
const emit = defineEmits<{ login: []; count: [value: number] }>()
const user = useUserStore()
const comments = ref<MomentComment[]>([])
const total = ref(0)
const loading = ref(false)
const failed = ref(false)
const sending = ref(false)
const expanded = ref(false)
const draft = ref('')
const notifyReply = ref(false)
const reply = ref<MomentComment>()
const emoji = ref(false)
const picture = ref(false)
const box = ref<HTMLElement>()
const textarea = ref<HTMLTextAreaElement>()
let generation = 0
let requestId = 0
let confirming = false

async function loadComments() {
  const version = ++requestId
  loading.value = true
  failed.value = false
  try {
    const items = await getComments(props.moment.id)
    if (version !== requestId) return
    comments.value = items
    total.value = items.length
    emit('count', items.length)
  } catch {
    if (version === requestId) failed.value = true
  } finally {
    if (version === requestId) loading.value = false
  }
}

function open(target?: MomentComment) {
  if (!user.currentUser?.id) return emit('login')
  if (sending.value) return
  reply.value = target
  expanded.value = true
  nextTick(() => textarea.value?.focus())
}

function close() {
  expanded.value = false
  emoji.value = false
  picture.value = false
  reply.value = undefined
  draft.value = ''
  notifyReply.value = false
}

function insertToken(token: string) {
  if (sending.value) return
  const start = textarea.value?.selectionStart ?? draft.value.length
  const end = textarea.value?.selectionEnd ?? start
  const next = draft.value.slice(0, start) + token + draft.value.slice(end)
  if (next.length > 200) {
    ElMessage.warning('加入后超过 200 个字符，请缩短评论')
    return
  }
  draft.value = next
  emoji.value = false
  nextTick(() => {
    textarea.value?.focus()
    textarea.value?.setSelectionRange(start + token.length, start + token.length)
  })
}

function addPicture(url: string) {
  picture.value = false
  insertToken(`[图片,${url}]`)
}

async function submitComment(event?: KeyboardEvent | MouseEvent) {
  if (sending.value || (event && 'isComposing' in event && event.isComposing)) return
  if (!user.currentUser?.id) return emit('login')
  const text = draft.value.trim()
  if (!text) return
  const version = generation
  sending.value = true
  emoji.value = false
  try {
    await postComment(props.moment.id, text, reply.value?.id, notifyReply.value)
    if (version !== generation) return
    close()
    emit('count', ++total.value)
    ElMessage.success('评论成功')
    // 保存成功后即使刷新失败也只重试读取，避免重复发送。
    void loadComments()
  } catch {
    if (version === generation) nextTick(() => textarea.value?.focus())
  } finally {
    if (version === generation) sending.value = false
  }
}

async function outside(event: PointerEvent) {
  if (confirming || sending.value || picture.value || !box.value || box.value.contains(event.target as Node)) return
  if (event.target instanceof Element && event.target.closest('.comment-actions, .el-message-box')) return
  if (!draft.value.trim()) return close()
  const version = generation
  confirming = true
  try {
    await ElMessageBox.confirm('当前评论尚未发送，是否发送？', '提示', {
      confirmButtonText: '发送', cancelButtonText: '放弃', distinguishCancelAndClose: true,
      type: 'warning',
    })
    if (version === generation) await submitComment()
  } catch (action) {
    if (version === generation && action === 'cancel') close()
  } finally {
    confirming = false
  }
}

watch(expanded, value => {
  if (value) document.addEventListener('pointerdown', outside)
  else document.removeEventListener('pointerdown', outside)
})
watch([() => props.moment, () => user.currentUser?.id], () => {
  generation++
  requestId++
  close()
  sending.value = loading.value = failed.value = false
  total.value = props.moment.commentsCount || 0
  comments.value = props.moment.commentPreview?.map(item => ({ ...item })) ?? []
  if (total.value && !props.moment.commentPreview) void loadComments()
}, { immediate: true })
const actions = useCommentActions(comments, () => props.moment.id, () => emit('login'), () => {
  if (reply.value) close()
  comments.value = []
  void loadComments()
})
onBeforeUnmount(() => {
  generation++
  requestId++
  document.removeEventListener('pointerdown', outside)
})
defineExpose({ open })
</script>

<style scoped>
.moment-thread { font-size: 14px; }
.comments-list {
  max-height: 260px;
  overflow-y: auto;
  margin-top: 8px;
  border-radius: 6px;
  padding: 8px 12px;
  background: var(--favoriteBg);
  color: var(--articleFontColor);
}
.comment-item { line-height: 1.8; overflow-wrap: anywhere; }
.comment-author { color: var(--primary-blue); font-weight: 600; }
button { color: var(--primary-blue); font: inherit; padding: 4px; border: 0; background: transparent; cursor: pointer; }
button:disabled { opacity: .55; cursor: default; }
.notify { display: inline-flex; align-items: center; gap: 4px; font-size: 12px; cursor: pointer; }
.notify input { accent-color: var(--primary-blue); }
.reply-label, .more-comments { font-size: 13px; }
.reply-label { overflow-wrap: anywhere; }
.comment-box {
  margin-top: 10px;
  background: var(--background);
  border: 1px solid var(--borderColor);
  border-radius: 8px;
  padding: 8px 10px;
  color: var(--articleFontColor);
}
.comment-box:focus-within { border-color: var(--primary-blue); }
.comment-textarea {
  width: 100%;
  font-size: 16px;
  border: none;
  outline: none;
  resize: vertical;
  background: transparent;
  color: inherit;
  line-height: 1.6;
  font-family: inherit;
  box-sizing: border-box;
}
.comment-toolbar { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; margin-top: 4px; }
.comment-toolbar span { font-size: 12px; color: var(--greyFont); margin-left: auto; }
.comment-toolbar button { font-size: 20px; display: inline-flex; }
.send-row { justify-content: space-between; gap: 6px; }
.comment-toolbar .ct-send { background: var(--primary-blue); color: white; font-size: 13px; padding: 8px 14px; margin-left: auto; border-radius: 18px; }
</style>
