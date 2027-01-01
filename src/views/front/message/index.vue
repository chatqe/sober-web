<template>
  <div>
    <div class="my-animation-slide-top"><TwoPoem /></div>
    <div class="my-animation-slide-bottom message-container">
      <div class="message-wrap shadow-box" :aria-busy="loading">
        <ContentState v-if="loading" loading :compact="loaded" text="正在加载留言…" />
        <ContentState v-else-if="failedPage" retry :compact="loaded" text="留言加载失败" @retry="loadPage(failedPage)" />
        <div v-else-if="!comments.length" class="message-empty">还没有留言，来做第一个留言的人吧~</div>

        <article v-for="item in comments" :key="item.id" class="message-card">
          <div class="message-card-header">
            <el-avatar :size="40" :src="item.avatar" class="message-avatar" />
            <div class="message-card-info">
              <span class="message-username">{{ item.nickname }}</span>
              <span v-if="item.createTime" class="message-time">{{ $common.getDateDiff(item.createTime) }}</span>
            </div>
            <div class="message-card-meta">
              <span v-if="item.isTop === 1" class="message-top-tag">置顶</span>
              <button type="button" class="message-reply-count" :aria-expanded="!!threads[item.id]?.open"
                      :aria-label="`${threads[item.id]?.open ? '收起' : '查看'} ${item.replyCount || 0} 条回复`"
                      @click="toggleReplies(item)">
                💬 {{ item.replyCount || 0 }}
              </button>
            </div>
          </div>
          <div class="message-card-content"><CommentText :content="item.content || ''" emoji-only /></div>

          <div v-if="threads[item.id]?.open" class="message-replies">
            <ContentState v-if="threads[item.id].loading" loading compact text="正在加载回复…" />
            <ContentState v-else-if="threads[item.id].failed" retry compact text="回复加载失败" @retry="loadReplies(item)" />
            <ContentState v-else-if="!threads[item.id].replies?.length" compact text="暂无回复" />
            <div v-for="reply in threads[item.id].replies?.slice(0, threads[item.id].expanded ? undefined : 3)"
                 :key="reply.id" class="message-reply">
              <el-avatar :size="32" :src="reply.avatar" class="message-reply-avatar" />
              <div class="message-reply-content">
                <div class="message-reply-header">
                  <span class="message-reply-username">{{ reply.nickname }}</span>
                  <span v-if="reply.isAdmin === 1" class="message-admin-tag">管理员</span>
                  <span v-if="reply.createTime" class="message-reply-time">{{ $common.getDateDiff(reply.createTime) }}</span>
                </div>
                <div v-if="reply.replyToName" class="message-reply-to-user">
                  回复 <span class="highlight">@{{ reply.replyToName }}</span>：
                </div>
                <div class="message-reply-text"><CommentText :content="reply.content || ''" emoji-only /></div>
              </div>
            </div>
            <button v-if="!threads[item.id].expanded && (threads[item.id].replies?.length ?? 0) > 3" type="button"
                    class="message-expand" @click="threads[item.id].expanded = true">
              展开 {{ (threads[item.id].replies?.length ?? 0) - 3 }} 条回复
            </button>
          </div>
        </article>

        <ProPage v-bind="pagination" :color="$constant.commentPageColor" @to-page="loadPage" />
      </div>
      <MessageEditor :total="loaded ? pagination.total : undefined" @saved="loadPage(1)" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { defineAsyncComponent, inject } from 'vue'
import type { CommonUtils, AppConstants } from '@/types'
import ContentState from '@/components/base/ContentState.vue'
import ProPage from '@/components/base/ProPage.vue'
import CommentText from '@/components/business/comment/CommentText.vue'
import MessageEditor from '@/components/business/message/MessageEditor.vue'
import { useMessageBoard, useMessageReplies } from '@/composables/useMessageBoard'

const $common = inject<CommonUtils>('$common')!
const $constant = inject<AppConstants>('$constant')!
const TwoPoem = defineAsyncComponent(() => import('@/components/business/two-poem/TwoPoem.vue'))
const { comments, pagination, loading, loaded, failedPage, loadPage } = useMessageBoard()
const { threads, toggleReplies, loadReplies } = useMessageReplies(comments)
</script>

<style scoped>
.message-container {
  display: flex;
  flex-direction: column;
}

.message-wrap {
  box-sizing: border-box;
  background: var(--card-bg);
  width: 75%;
  max-width: 780px;
  margin: 0 auto 40px;
  padding: 30px 40px;
  border-radius: 15px;
}

.message-empty {
  text-align: center;
  padding: 60px 20px;
  color: var(--articleFontColor);
  font-size: 14px;
}

/* 留言卡片 */
.message-card {
  border-bottom: 1px solid var(--lightGray);
  padding: 20px 0;
}

.message-card:last-of-type {
  border-bottom: none;
}

.message-card-header {
  display: flex;
  align-items: center;
  margin-bottom: 12px;
}

.message-avatar {
  border-radius: 8px;
  flex-shrink: 0;
}

.message-card-info {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 8px;
  margin-left: 12px;
}

.message-username {
  font-weight: 600;
  color: var(--orangeRed);
  font-size: 14px;
}

.message-time {
  font-size: 12px;
  color: var(--articleFontColor);
}

.message-card-meta {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}

.message-top-tag {
  background: var(--themeBackground);
  color: #33230a;
  font-weight: 600;
  font-size: 11px;
  padding: 2px 6px;
  border-radius: 4px;
}

.message-reply-count {
  background: transparent;
  border: none;
  padding: 6px 0;
  font-size: 12px;
  color: var(--articleFontColor);
  cursor: pointer;
  user-select: none;
  transition: color 0.2s;
}

.message-reply-count:hover {
  color: var(--themeBackground);
}

.message-card-content {
  padding: 12px 0;
  line-height: 1.6;
  color: var(--articleFontColor);
  word-break: break-word;
}

/* 回复列表 */
.message-replies {
  margin-top: 12px;
  padding-top: 12px;
}

.message-reply {
  display: flex;
  gap: 10px;
  margin-bottom: 12px;
}

.message-reply-avatar {
  border-radius: 6px;
  flex-shrink: 0;
}

.message-reply-content {
  flex: 1;
  font-size: 13px;
  background: var(--background);
  padding: 10px 14px;
  border-radius: 10px;
}

.message-reply-header {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 4px;
}

.message-reply-username {
  font-weight: 600;
  color: var(--orangeRed);
}

.message-admin-tag {
  background: var(--blue);
  color: #0a253c;
  font-weight: 600;
  font-size: 11px;
  padding: 1px 4px;
  border-radius: 3px;
}

.message-reply-time {
  font-size: 11px;
  color: var(--articleFontColor);
}

.message-reply-to-user {
  font-size: 12px;
  color: var(--articleFontColor);
  margin-bottom: 2px;
}

.highlight {
  color: var(--blue);
  font-weight: 600;
}

.message-reply-text {
  color: var(--articleFontColor);
  line-height: 1.5;
  word-break: break-word;
}

.message-expand {
  background: none;
  border: none;
  display: block;
  margin: 0 auto;
  text-align: center;
  font-size: 12px;
  color: var(--articleFontColor);
  cursor: pointer;
  padding: 6px;
}

.message-expand:hover {
  text-decoration: underline;
}

.message-card-info, .message-reply-header {
  flex-wrap: wrap;
  row-gap: 4px;
}
.message-card-info, .message-reply-content {
  min-width: 0;
  overflow-wrap: anywhere;
}
@media (max-width: 900px) {
  .message-wrap { width: 90%; padding: 16px 20px; margin-bottom: 20px; }
}
@media (max-width: 480px) {
  .message-card-info { align-items: flex-start; flex-direction: column; }
  .message-card-meta { gap: 6px; }
  .message-reply-content { padding: 9px 10px; }
}
</style>
