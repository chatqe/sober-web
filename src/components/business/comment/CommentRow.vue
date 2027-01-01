<template>
  <article :class="reply ? 'comment-reply' : 'comment-thread'">
    <div class="comment-avatar">
      <img v-if="item.avatar && !failedAvatar" :src="item.avatar" :alt="name" loading="lazy" @error="failedAvatar = true" />
      <span v-else>{{ Array.from(name)[0] }}</span>
    </div>
    <div class="comment-content-area">
      <div class="comment-topline">
        <div class="comment-author-line">
          <strong class="comment-author">{{ name }}</strong>
          <span v-if="item.userId && item.userId === owner" class="comment-master">主人翁</span>
          <span v-if="reply && item.parentUsername" class="comment-reply-label">回复 @{{ item.parentUsername }}</span>
          <time>{{ (item.createTime || '').slice(0, 16) }}</time>
        </div>
        <CommentActions :item="item" :actions="actions" :disabled="disabled" @reply="$emit('reply')" />
      </div>
      <div class="comment-text" :class="{ collapsed: collapsible && !expanded }">
        <CommentText :content="item.commentContent" formatting />
      </div>
      <button v-if="collapsible" class="comment-fold-btn" type="button" :aria-expanded="expanded" @click="expanded = !expanded">
        {{ expanded ? '收起' : '展开' }}
      </button>
      <div v-if="city || item.browser || item.os" class="comment-source-line">
        <span v-if="city" :title="item.ipLocation"><el-icon><Location /></el-icon>{{ city }}</span>
        <span v-if="item.browser"><el-icon><Connection /></el-icon>{{ item.browser }}</span>
        <span v-if="item.os">
          <el-icon><Iphone v-if="item.deviceType === 'Mobile' || item.deviceType === 'Pad'" /><Monitor v-else /></el-icon>
          {{ item.os }}
        </span>
      </div>
      <slot />
    </div>
  </article>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { Connection, Iphone, Location, Monitor } from '@element-plus/icons-vue'
import type { Comment } from '@/types'
import type { CommentActions as Actions } from '@/composables/useCommentActions'
import CommentActions from './CommentActions.vue'
import CommentText from './CommentText.vue'

const props = defineProps<{ item: Comment; owner: string; actions: Actions; reply?: boolean; disabled?: boolean }>()
defineEmits<{ reply: [] }>()
const failedAvatar = ref(false)
const expanded = ref(false)
const name = computed(() => props.item.username || '匿名')
const collapsible = computed(() => props.item.commentContent.length > 160 || props.item.commentContent.split('\n').length > 5)
const city = computed(() => (props.item.ipLocation as string | undefined)?.split('|')
  .map(text => text.trim()).filter(text => text && text !== '0').pop())
</script>

<style scoped>
.comment-thread, .comment-reply {
  display: flex; gap: 14px; position: relative; min-width: 0; text-align: left;
  padding: 18px 0; color: var(--articleFontColor);
}
.comment-thread + .comment-thread { border-top: 1px solid var(--borderColor); }
.comment-avatar {
  display: grid; place-items: center; width: 44px; height: 44px; border-radius: 50%;
  flex: none; overflow: hidden; color: white; background: var(--primary-blue); font-size: 16px; font-weight: 600;
}
.comment-avatar img { width: 100%; height: 100%; object-fit: cover; }
.comment-content-area { flex: 1; min-width: 0; overflow-wrap: anywhere; }
.comment-topline, .comment-author-line, .comment-source-line {
  display: flex; flex-wrap: wrap; align-items: center; gap: 4px 9px;
}
.comment-topline { justify-content: space-between; margin-bottom: 4px; }
.comment-author-line { min-width: 0; }
.comment-author { font-size: 15px; font-weight: 600; }
.comment-master { color: var(--el-color-success); border: 1px solid currentColor; border-radius: 4px; font-size: 12px; padding: 1px 4px; }
time, .comment-reply-label { font-size: 12px; color: var(--greyFont); }
.comment-text { font-size: 15px; line-height: 1.8; }
.collapsed { max-height: 9em; overflow: hidden; }
.comment-fold-btn {
  color: var(--primary-blue); border: none; background: none; padding: 6px 0; font-size: 13px; cursor: pointer;
}
.comment-source-line { margin-top: 9px; gap: 5px; }
.comment-source-line span {
  display: inline-flex; align-items: center; gap: 4px; font-size: 12px; line-height: 1.6; min-width: 0;
  color: var(--greyFont); background: var(--favoriteBg); border-radius: 5px; padding: 1px 6px;
}
.comment-reply { gap: 10px; padding: 12px 0 4px; }
.comment-reply .comment-avatar { width: 30px; height: 30px; font-size: 13px; }
.comment-reply::before {
  content: ''; position: absolute; top: 0; left: -14px; width: 10px; height: 26px;
  border-bottom: 1px solid var(--borderColor); border-left: 1px solid var(--borderColor);
  border-bottom-left-radius: 8px;
}
@media (max-width: 640px) {
  .comment-thread { gap: 9px; }
  .comment-avatar { width: 34px; height: 34px; }
  .comment-reply { gap: 7px; }
  .comment-reply .comment-avatar { width: 26px; height: 26px; }
  .comment-topline { align-items: flex-start; gap: 0; }
}
</style>
