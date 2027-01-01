<template>
  <span class="comment-actions">
    <button type="button" class="like" :aria-pressed="actions.liked.has(item.id)"
            :aria-label="likeLabel" :title="likeLabel"
            :disabled="disabled || actions.loading || actions.pending.has(item.id)" @click="actions.like(item)">
      <svg v-if="!actions.failed" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
        <path d="M7 10h-4v11h4zm0 0 4-5c1-1 0-3 2-3s3 3 2 7h5a2 2 0 0 1 2 2l-2 8a3 3 0 0 1-3 2H7z"
              stroke="currentColor" stroke-linejoin="round" stroke-width="1.8" fill="none" />
      </svg>
      {{ actions.failed ? '重试点赞状态' : count }}
    </button>
    <button type="button" class="reply-link" :disabled="disabled" :aria-label="'回复 ' + (item.username || '匿名')"
            @click="$emit('reply')">回复</button>
    <button type="button" class="moderate" :disabled="disabled || actions.busy.has(item.id) || actions.reported.has(item.id)"
            @click="actions.moderate(item)">
      {{ actions.owns(item) ? '删除' : actions.reported.has(item.id) ? '已举报' : '举报' }}
    </button>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { CommentActions } from '@/composables/useCommentActions'
import type { LikeableComment } from '@/composables/useCommentLikes'

const props = defineProps<{
  item: LikeableComment & { username?: string }
  actions: CommentActions
  disabled?: boolean
}>()
defineEmits<{ reply: [] }>()
const count = computed(() => props.item.likeCount ?? props.item.likeCnt ?? 0)
const likeLabel = computed(() => props.actions.failed ? '重试获取点赞状态'
  : (props.actions.liked.has(props.item.id) ? '取消点赞' : '点赞') + '评论，当前 ' + count.value + ' 个赞')
</script>

<style scoped>
.comment-actions { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 2px; vertical-align: middle; }
button {
  display: inline-flex; align-items: center; justify-content: center; gap: 5px;
  background: transparent; border: none; border-radius: 6px; color: var(--greyFont);
  cursor: pointer; font: inherit; font-size: 13px; min-height: 32px; padding: 4px 7px;
}
button:hover, .like[aria-pressed="true"] { color: var(--primary-blue); background: var(--favoriteBg); }
.like[aria-pressed="true"] path { fill: currentColor; }
.moderate:hover { color: var(--el-color-danger); }
button:disabled { opacity: .65; cursor: default; }
@media (max-width: 640px) {
  button { min-height: 40px; min-width: 40px; }
}
</style>
