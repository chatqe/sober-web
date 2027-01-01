<template>
  <div class="message-input-wrap shadow-box" :class="{ 'guest-book-input-wrap': compact }" @keydown.esc="showEmoji = false">
    <div class="message-input-header">
      <span class="message-input-title">💬 说点什么吧</span>
      <span v-if="total !== undefined" class="message-total">{{ total }} 条留言</span>
    </div>
    <textarea ref="input" v-model="draft" class="message-textarea" aria-label="留言内容"
              placeholder="写下你的留言..." maxlength="1000" :disabled="saving" />
    <div class="message-input-footer">
      <button type="button" class="message-emoji-btn" aria-label="选择表情" :aria-expanded="showEmoji"
              :disabled="saving" @click="showEmoji = !showEmoji">😊</button>
      <router-link v-if="needsEmail" class="bind-email" to="/user">去个人中心绑定邮箱</router-link>
      <button v-else type="button" class="message-submit-btn" :disabled="saving" @click="send">
        {{ saving ? '提交中…' : (user ? '发布留言' : '登录留言') }}
      </button>
    </div>
    <div v-if="showEmoji" class="message-emoji-panel">
      <EmojiPicker visible @pick="insertEmoji" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { defineAsyncComponent, nextTick, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { useMessageComposer } from '@/composables/useMessageBoard'

defineProps<{ compact?: boolean; total?: number }>()
const emit = defineEmits<{ saved: [] }>()
const EmojiPicker = defineAsyncComponent(() => import('@/components/business/comment/EmojiPicker.vue'))
const { user, needsEmail, draft, saving, submit } = useMessageComposer()
const showEmoji = ref(false)
const input = ref<HTMLTextAreaElement>()

function insertEmoji(token: string) {
  if (saving.value) return
  const start = input.value?.selectionStart ?? draft.value.length
  const end = input.value?.selectionEnd ?? start
  const next = draft.value.slice(0, start) + token + draft.value.slice(end)
  if (next.length > 1000) {
    ElMessage.warning('插入表情后超过 1000 字，请先缩短内容')
    return
  }
  draft.value = next
  showEmoji.value = false
  nextTick(() => {
    input.value?.focus()
    input.value?.setSelectionRange(start + token.length, start + token.length)
  })
}

async function send() {
  if (await submit()) {
    showEmoji.value = false
    emit('saved')
  }
}
</script>

<style scoped>
.message-input-wrap {
  box-sizing: border-box;
  width: 75%;
  max-width: 780px;
  margin: 0 auto 60px;
  padding: 30px 40px;
  background: var(--card-bg);
  border-radius: 15px;
}
.guest-book-input-wrap { width: 100%; margin-bottom: 20px; padding: 24px 30px; }
.message-input-header, .message-input-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.message-input-header { margin-bottom: 12px; }
.message-input-title { font-size: 16px; font-weight: 600; color: var(--fontColor); }
.message-total { font-size: 13px; color: var(--articleFontColor); }
.message-textarea {
  box-sizing: border-box;
  display: block;
  width: 100%;
  min-height: 120px;
  padding: 12px;
  border: 1px solid var(--lightGray);
  border-radius: 8px;
  resize: vertical;
  font: inherit;
  font-size: 14px;
  line-height: 1.6;
  background: var(--card-bg);
  color: var(--fontColor);
}
.guest-book-input-wrap .message-textarea { min-height: 100px; }
.message-textarea:focus { outline: 1px solid var(--themeBackground); }
.message-input-footer, .message-emoji-panel { margin-top: 12px; }
.message-emoji-btn { padding: 4px; font-size: 20px; cursor: pointer; background: none; border: none; }
.message-submit-btn {
  background: var(--themeBackground);
  color: #33230a;
  font-weight: 600;
  border: none;
  padding: 8px 24px;
  border-radius: 20px;
  font-size: 14px;
  cursor: pointer;
}
.message-submit-btn:hover { opacity: .85; }
.message-submit-btn:disabled { opacity: .6; cursor: progress; }
.bind-email { font-size: 14px; color: var(--primary-blue, var(--el-color-primary)); }
@media (max-width: 900px) {
  .message-input-wrap { width: 90%; padding: 20px; }
  .guest-book-input-wrap { width: 100%; }
}
</style>
