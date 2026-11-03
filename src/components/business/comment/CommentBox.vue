<template>
  <div class="comment-compose">
    <!-- 协议行（右上角对齐） -->
    <p class="compose-agreement">
      评论即代表你已阅读并同意<a href="/agreement" target="_blank" rel="noopener">评论协议</a>。
    </p>

    <div class="compose-inner desktop-compose-inner">
      <!-- 游客身份行 -->
      <div class="compose-guest-row">
        <div class="compose-guest-field">
          <input class="compose-guest-input" v-model="guest.name" placeholder="昵称（必填）" aria-label="昵称（必填）" autocomplete="nickname" maxlength="32" />
        </div>
        <div class="compose-guest-field">
          <input class="compose-guest-input" v-model="guest.email" placeholder="邮箱（QQ 邮箱可自动获取头像）" aria-label="邮箱（QQ 邮箱可自动获取头像）" autocomplete="email" maxlength="128" />
        </div>
        <div class="compose-guest-field">
          <input class="compose-guest-input" v-model="guest.website" placeholder="网址（选填）" aria-label="网址（选填）" autocomplete="url" maxlength="255" />
        </div>
      </div>

      <textarea
        ref="textareaRef"
        id="comment-content"
        class="comment-textarea"
        v-model="commentContent"
        placeholder="Welcome to comment. (Email is required to receive replies. Login is unnecessary)"
        aria-label="评论内容"
        autocomplete="off"
        rows="4"
        maxlength="2000"></textarea>

      <!-- 蜜罐（反垃圾，视觉隐藏） -->
      <div class="compose-honeypot" aria-hidden="true">
        <label for="comment-hp">附加信息</label>
        <input id="comment-hp" type="text" name="hp_field" tabindex="-1" autocomplete="off" v-model="honeypot" />
      </div>

      <div class="compose-actions">
        <div class="compose-tools">
          <button class="compose-tool md-tool" type="button" title="支持轻量 Markdown" @click="noopMd">MD</button>
          <button ref="emojiBtnRef" class="compose-tool emoji-tool-btn" type="button" title="表情包" :class="{ active: showEmoji }" @click="toggleEmoji">
            <svg viewBox="0 0 24 24" width="1.35em" height="1.35em" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="m15 8l-1 1l1 1M9 8v2m12 2a9 9 0 1 1-18 0a9 9 0 0 1 18 0m-9 6a4 4 0 0 1-4-4v-.167c0-.46.373-.833.833-.833h6.334c.46 0 .833.373.833.833V14a4 4 0 0 1-4 4"/></svg>
          </button>
          <button class="compose-tool neutral-tool" type="button" title="预览" @click="noopPreview">
            <svg viewBox="0 0 24 24" width="1.35em" height="1.35em" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" d="M21 12c0 1.5-4.03 6-9 6s-9-4.5-9-6s4.03-6 9-6s9 4.5 9 6Z"/><path fill="none" stroke="currentColor" stroke-width="2" d="M14 12a2 2 0 1 1-4 0a2 2 0 0 1 4 0Z"/></svg>
          </button>
          <label class="compose-guest-notify" title="有人回复时，邮件通知我">
            <input type="checkbox" v-model="notify" />
            <span class="notify-text-full">有人回复时，邮件通知我</span>
          </label>
        </div>

        <div class="compose-submit-area">
          <span class="compose-word-count">{{ commentContent.length }} 字</span>
          <button class="compose-btn compose-login-btn" type="button" @click="goLogin">登录</button>
          <button class="compose-btn compose-submit-btn" type="button" :disabled="!commentContent.trim()" @click="submitComment">提交</button>
        </div>
      </div>
    </div>

    <!-- 表情面板 -->
    <EmojiPicker ref="emojiPickerRef" class="compose-emoji-pop" :visible="showEmoji" @pick="addEmoji" />

    <el-dialog title="图片"
               v-model="showPicture"
               width="25%"
               :append-to-body="true"
               :close-on-click-modal="false"
               destroy-on-close
               center>
      <div>
        <uploadPicture scope="web" :prefix="'commentPicture'" @addPicture="addPicture" :maxSize="2"
                       :maxNumber="1"></uploadPicture>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, inject, watch, onBeforeUnmount } from 'vue'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores'
import EmojiPicker from '@/components/business/comment/EmojiPicker.vue'
import uploadPicture from '@/components/media/UploadPicture.vue'

const $common = inject('$common')

const props = defineProps({
  disableGraffiti: { type: Boolean, default: false }
})
const emit = defineEmits(['showGraffiti', 'submitComment'])

const userStore = useUserStore()

const textareaRef = ref(null)
const emojiBtnRef = ref(null)
const emojiPickerRef = ref(null)
const commentContent = ref('')
const showEmoji = ref(false)
const showPicture = ref(false)
const notify = ref(false)
const honeypot = ref('')
const picture = reactive({ name: userStore.currentUser?.username || '', url: '' })
const guest = reactive({ name: '', email: '', website: '' })

function toggleEmoji() {
  showEmoji.value = !showEmoji.value
}

/** 点击表情面板与切换按钮之外的区域时收起面板（pointerdown 早于按钮 click，不会与切换冲突） */
function onDocPointerDown(e) {
  if (!showEmoji.value) return
  const target = e.target
  const inBtn = emojiBtnRef.value && emojiBtnRef.value.contains(target)
  const pickerEl = emojiPickerRef.value && emojiPickerRef.value.$el
  const inPanel = pickerEl && pickerEl.contains && pickerEl.contains(target)
  if (!inBtn && !inPanel) showEmoji.value = false
}

watch(showEmoji, (open) => {
  if (open) document.addEventListener('pointerdown', onDocPointerDown, true)
  else document.removeEventListener('pointerdown', onDocPointerDown, true)
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onDocPointerDown, true)
})

/** 在光标处插入 token */
function insertAtCursor(token) {
  const ta = textareaRef.value
  if (!ta) {
    commentContent.value += token
    return
  }
  const start = ta.selectionStart ?? commentContent.value.length
  const end = ta.selectionEnd ?? commentContent.value.length
  commentContent.value =
    commentContent.value.slice(0, start) + token + commentContent.value.slice(end)
  requestAnimationFrame(() => {
    ta.focus()
    const pos = start + token.length
    ta.setSelectionRange(pos, pos)
  })
}

function addEmoji(token) {
  insertAtCursor(token)
}

function openPicture() {
  if (!$common.isEmpty(userStore.currentUser)) {
    showPicture.value = true
  } else {
    ElMessage.error('请先登录！')
  }
}

function addPicture(res) {
  picture.url = res
  savePicture()
}

function savePicture() {
  const img = `[${picture.name},${picture.url}]`
  insertAtCursor(img)
  picture.url = ''
  showPicture.value = false
}

// 以下三项为 ragnote 存在但本站后端尚未支撑的能力，UI 已复刻、行为占位（见交付说明的功能清单）
function noopMd() { insertAtCursor('**') }
function noopPreview() { ElMessage.info('预览功能待接入') }
function goLogin() { ElMessage.info('请使用右上角登录') }

function submitComment() {
  if (honeypot.value) return // 蜜罐命中，静默丢弃
  if ($common.isEmpty(userStore.currentUser)) {
    ElMessage.error('请先登录！')
    return
  }
  if (commentContent.value.trim() === '') {
    ElMessage.warning('你还没写呢~')
    return
  }
  emit('submitComment', commentContent.value.trim())
  commentContent.value = ''
  showEmoji.value = false
}
</script>

<style scoped>
.comment-compose {
  margin-bottom: 22px;
}

.compose-agreement {
  margin: 0 0 8px;
  color: var(--greyFont);
  font-size: 12px;
  line-height: 1.5;
  text-align: right;
}

.compose-agreement a {
  color: var(--primary-blue);
  text-decoration: none;
  transition: color 0.18s;
}

.compose-agreement a:hover {
  text-decoration: underline;
  text-underline-offset: 2px;
}

.compose-inner {
  display: flex;
  flex-direction: column;
  border: 1px solid var(--borderColor);
  border-radius: 16px;
  background: var(--background);
  overflow: hidden;
  transition: border-color 0.2s, box-shadow 0.2s;
}

.compose-inner:focus-within {
  border-color: var(--primary-blue);
}

/* 游客身份行：三列等分，虚线分隔 */
.compose-guest-row {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  min-height: 58px;
  border-bottom: 1px dashed var(--borderColor);
}

.compose-guest-field {
  position: relative;
  display: flex;
  align-items: stretch;
  min-width: 0;
}

.compose-guest-field + .compose-guest-field {
  border-left: 1px dashed var(--borderColor);
}

.compose-guest-input {
  width: 100%;
  border: 0;
  background: transparent;
  color: var(--articleFontColor);
  font-family: inherit;
  padding: 0 28px;
  font-size: 15px;
  outline: none;
}

.compose-guest-input::placeholder {
  color: var(--greyFont);
  opacity: 0.82;
}

.comment-textarea {
  width: 100%;
  border: 0;
  background: transparent;
  color: var(--articleFontColor);
  font-family: inherit;
  padding: 20px 28px;
  resize: vertical;
  min-height: 190px;
  outline: none;
  font-size: 18px;
  line-height: 1.7;
}

.comment-textarea::placeholder {
  color: var(--greyFont);
  opacity: 0.9;
  font-weight: 500;
}

.compose-honeypot {
  position: absolute;
  left: -9999px;
  top: -9999px;
  width: 1px;
  height: 1px;
  overflow: hidden;
  opacity: 0;
  pointer-events: none;
}

.compose-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  padding: 10px 18px 12px 20px;
}

.compose-tools,
.compose-submit-area {
  display: inline-flex;
  align-items: center;
  gap: 10px;
}

.compose-tool {
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 32px;
  width: 32px;
  height: 32px;
  color: var(--greyFont);
  font-size: 13px;
  line-height: 1;
  font-weight: 600;
  padding: 0;
  cursor: pointer;
  transition: color 0.2s, background 0.2s, border-color 0.2s;
}

.compose-tool:hover,
.compose-tool.active {
  color: var(--articleFontColor);
  background: var(--miniMask);
}

.compose-guest-notify {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--greyFont);
  cursor: pointer;
  user-select: none;
  white-space: nowrap;
}

.compose-guest-notify input[type="checkbox"] {
  flex: 0 0 auto;
  width: 13px;
  height: 13px;
  accent-color: var(--articleFontColor);
  cursor: pointer;
  margin: 0;
}

.compose-guest-notify:hover {
  color: var(--articleFontColor);
}

.compose-word-count {
  min-width: 46px;
  color: var(--greyFont);
  font-size: 15px;
  text-align: right;
  white-space: nowrap;
  flex-shrink: 0;
}

.compose-btn {
  border: none;
  border-radius: 9px;
  padding: 10px 20px;
  font-size: 14px;
  font-weight: 400;
  cursor: pointer;
  white-space: nowrap;
  transition: color 0.2s, background 0.2s, border-color 0.2s, opacity 0.2s;
}

.compose-login-btn {
  background: transparent;
  color: var(--greyFont);
  border: 1px solid var(--borderColor);
}

.compose-login-btn:hover {
  color: var(--articleFontColor);
}

.compose-submit-btn {
  background: var(--articleFontColor);
  color: var(--background);
  flex-shrink: 0;
}

.compose-submit-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.compose-submit-btn:not(:disabled):active {
  transform: scale(0.97);
}

.compose-emoji-pop {
  margin-top: 10px;
}

@media (max-width: 640px) {
  .compose-guest-row {
    grid-template-columns: 1fr;
  }
  .compose-guest-field + .compose-guest-field {
    border-left: 0;
    border-top: 1px dashed var(--borderColor);
  }
  .compose-actions {
    flex-wrap: wrap;
  }
}
</style>
