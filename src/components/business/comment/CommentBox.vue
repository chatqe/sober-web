<template>
  <div class="comment-compose">
    <div class="compose-account">
      <span v-if="loggedIn">以 <strong>{{ user.currentUser.username || '当前账号' }}</strong> 的身份{{ reply ? '回复' : '评论' }}</span>
      <span v-else>登录后即可参与讨论</span>
      <span v-if="loggedIn" class="shortcut">Ctrl / ⌘ + Enter 发送</span>
    </div>
    <div ref="compose" class="compose-inner" @keydown.esc="emoji = false">
      <div v-if="preview" class="comment-preview" aria-label="预览内容">
        <CommentText :content="previewContent" formatting />
      </div>
      <textarea v-show="!preview" ref="textarea" v-model="draft" class="comment-textarea"
                :placeholder="loggedIn ? (reply ? '写下你的回复…' : '分享你的想法…') : '登录后写下你的想法…'"
                :aria-label="reply ? '回复内容' : '评论内容'" :disabled="busy" :readonly="!loggedIn"
                :rows="reply ? 3 : 4" maxlength="500" @keydown.ctrl.enter.prevent="submit"
                @keydown.meta.enter.prevent="submit" @click="!loggedIn && ui.openAuthModal()" />

      <div v-if="loggedIn" class="compose-tools">
        <button type="button" title="加粗选中文字" aria-label="加粗" :disabled="preview || busy" @click="bold">
          <strong>B</strong>
        </button>
        <button type="button" title="表情" aria-label="表情" :aria-expanded="emoji" :disabled="preview || busy"
                @click="emoji = !emoji"><el-icon><ChatDotRound /></el-icon></button>
        <button type="button" title="图片" aria-label="图片" :disabled="preview || busy"
                @click="picture = true; emoji = false"><el-icon><Picture /></el-icon></button>
        <button type="button" :aria-pressed="preview" :disabled="busy || !draft.trim()" @click="togglePreview">
          {{ preview ? '继续编辑' : '预览' }}
        </button>
        <span class="compose-word-count">{{ draft.length }} / 500</span>
      </div>
      <EmojiPicker v-if="emoji" visible @pick="insert" />
      <div class="compose-actions">
        <label v-if="loggedIn" class="compose-notify" title="仅针对这条评论，通知将发到账号绑定的邮箱">
          <input type="checkbox" v-model="notify" :disabled="busy" /> 有人回复时，邮件通知我
        </label>
        <button v-if="!loggedIn" type="button" class="compose-submit-btn" @click="ui.openAuthModal()">登录评论</button>
        <button v-else type="button" class="compose-submit-btn" :disabled="busy || !draft.trim()" @click="submit">
          {{ busy ? '发送中…' : reply ? '发送回复' : '发表评论' }}
        </button>
      </div>
    </div>
    <el-dialog v-if="picture" v-model="picture" title="添加图片" width="min(420px, 92vw)" append-to-body destroy-on-close>
      <UploadPicture scope="web" prefix="comment-image" :max-size="2" :max-number="1" @add-picture="addPicture" />
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, ref, watch } from 'vue'
import { ChatDotRound, Picture } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { useUiStore, useUserStore } from '@/stores'
import CommentText from './CommentText.vue'

const EmojiPicker = defineAsyncComponent(() => import('./EmojiPicker.vue'))
const UploadPicture = defineAsyncComponent(() => import('@/components/media/UploadPicture.vue'))
const props = defineProps<{
  send: (text: string, notifyReply: boolean) => Promise<boolean>
  busy: boolean
  reply?: boolean
}>()
const user = useUserStore()
const ui = useUiStore()
const loggedIn = computed(() => !!user.currentUser?.id)
const compose = ref<HTMLElement>()
const textarea = ref<HTMLTextAreaElement>()
const draft = ref('')
const notify = ref(false)
const emoji = ref(false)
const preview = ref(false)
const picture = ref(false)
const previewContent = computed(() => draft.value.trim().replace(/</g, '《').replace(/>/g, '》'))
let submitting = false

watch(emoji, (open, _, onCleanup) => {
  if (!open) return
  function outside(event: PointerEvent) {
    if (!compose.value?.contains(event.target as Node)) emoji.value = false
  }
  document.addEventListener('pointerdown', outside)
  onCleanup(() => document.removeEventListener('pointerdown', outside))
})

function focus() {
  textarea.value?.focus()
}

function insert(token: string, selection?: [number, number]) {
  if (props.busy || !loggedIn.value) return
  const start = textarea.value?.selectionStart ?? draft.value.length
  const end = textarea.value?.selectionEnd ?? start
  const value = draft.value.slice(0, start) + token + draft.value.slice(end)
  if (value.length > 500) {
    ElMessage.warning('插入后超过 500 字，请先缩短内容')
    return
  }
  draft.value = value
  emoji.value = false
  nextTick(() => {
    focus()
    textarea.value?.setSelectionRange(start + (selection?.[0] ?? token.length), start + (selection?.[1] ?? token.length))
  })
}

function bold() {
  if (!textarea.value) return
  const { selectionStart, selectionEnd } = textarea.value
  const selected = draft.value.slice(selectionStart, selectionEnd) || '加粗文字'
  insert('**' + selected + '**', [2, 2 + selected.length])
}

function addPicture(url: string) {
  picture.value = false
  insert(`[图片,${url}]`)
}

function togglePreview() {
  preview.value = !preview.value
  emoji.value = false
  if (!preview.value) nextTick(focus)
}

async function submit(event: KeyboardEvent | MouseEvent) {
  if (submitting || props.busy || ('isComposing' in event && event.isComposing)) return
  if (!loggedIn.value) return ui.openAuthModal()
  if (!draft.value.trim()) return
  submitting = true
  emoji.value = false
  try {
    if (await props.send(draft.value.trim(), notify.value)) {
      draft.value = ''
      notify.value = false
      preview.value = false
    } else {
      preview.value = false
      nextTick(focus)
    }
  } finally {
    submitting = false
  }
}

defineExpose({ focus })
</script>

<style scoped>
.comment-compose { color: var(--articleFontColor); text-align: left; }
.compose-account, .compose-tools, .compose-actions {
  display: flex; align-items: center; flex-wrap: wrap; gap: 6px;
  font-size: 13px; color: var(--greyFont);
}
.compose-account { justify-content: space-between; margin: 0 2px 9px; overflow-wrap: anywhere; }
.compose-account strong { color: var(--articleFontColor); }
.shortcut { font-size: 12px; }
.compose-inner {
  border-radius: 12px; border: 1px solid var(--borderColor);
  padding: 12px 14px; background: var(--card-bg); transition: border-color .2s;
}
.compose-inner:focus-within { border-color: var(--primary-blue); }
.comment-textarea, .comment-preview {
  box-sizing: border-box; width: 100%; padding: 2px; border: 0; background: transparent;
  font: inherit; font-size: 15px; line-height: 1.7; resize: vertical; color: inherit;
  min-height: 92px; display: block; outline: none; overflow-wrap: anywhere;
}
.comment-textarea[readonly] { cursor: pointer; }
.comment-textarea::placeholder { color: var(--greyFont); }
button { background: transparent; border: none; color: inherit; font: inherit; cursor: pointer; }
button:disabled { cursor: default; opacity: .5; }
.compose-tools { margin: 6px 0 8px; gap: 2px; }
.compose-tools button {
  min-width: 34px; min-height: 34px; border-radius: 6px; display: inline-flex;
  align-items: center; justify-content: center; padding: 5px 8px;
}
.compose-tools .el-icon, .compose-tools strong { font-size: 18px; }
.compose-tools button:hover, .compose-tools button[aria-expanded="true"], .compose-tools button[aria-pressed="true"] {
  color: var(--primary-blue); background: var(--favoriteBg);
}
.compose-word-count { margin-left: auto; font-size: 12px; }
.compose-actions { border-top: 1px solid var(--borderColor); padding-top: 10px; gap: 8px; }
.compose-notify { display: inline-flex; align-items: center; gap: 5px; cursor: pointer; min-height: 32px; }
.compose-notify input { margin: 0; accent-color: var(--primary-blue); }
.compose-submit-btn {
  margin-left: auto; background: var(--primary-blue); border-radius: 19px; color: white;
  padding: 0 18px; font-weight: 600; min-height: 36px;
}
@media (max-width: 640px) {
  .compose-inner { padding: 10px; }
  .comment-textarea { font-size: 16px; }
  .shortcut { display: none; }
  .compose-tools button, .compose-submit-btn { min-height: 40px; }
  .compose-tools button { min-width: 38px; }
  .compose-notify { font-size: 12px; }
}
</style>
