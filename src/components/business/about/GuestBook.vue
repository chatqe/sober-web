<template>
  <div class="guest-book">
    <MessageEditor compact @saved="loadPage(1)" />
    <div class="guest-book-list-wrap shadow-box" :aria-busy="loading">
      <ContentState v-if="loading" loading :compact="loaded" text="正在加载留言…" />
      <ContentState v-else-if="failedPage" retry :compact="loaded" text="留言加载失败" @retry="loadPage(failedPage)" />
      <div v-else-if="!comments.length" class="guest-book-empty">还没有留言，来做第一个留言的人吧~</div>
      <article v-for="item in comments" :key="item.id" class="guest-book-item">
        <div class="guest-book-item-header">
          <el-avatar :size="36" :src="item.avatar" class="guest-book-avatar" />
          <div class="guest-book-item-info">
            <span class="guest-book-username">{{ item.nickname }}</span>
            <span v-if="item.isTop === 1" class="guest-book-top">置顶</span>
            <span v-if="item.createTime" class="guest-book-time">{{ $common.getDateDiff(item.createTime) }}</span>
          </div>
        </div>
        <div class="guest-book-item-content"><CommentText :content="item.content || ''" emoji-only /></div>
      </article>
      <div v-if="loaded && pagination.total > 0" class="guest-book-list-footer">
        <span class="guest-book-list-total">{{ pagination.total }} 条留言</span>
        <ProPage v-bind="pagination" :color="$constant.commentPageColor" @to-page="loadPage" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { inject } from 'vue'
import ContentState from '@/components/base/ContentState.vue'
import ProPage from '@/components/base/ProPage.vue'
import CommentText from '@/components/business/comment/CommentText.vue'
import MessageEditor from '@/components/business/message/MessageEditor.vue'
import { useMessageBoard } from '@/composables/useMessageBoard'
import type { CommonUtils, AppConstants } from '@/types'

const $common = inject<CommonUtils>('$common')!
const $constant = inject<AppConstants>('$constant')!
const { comments, pagination, loading, loaded, failedPage, loadPage } = useMessageBoard()
</script>

<style scoped>
.guest-book {
  max-width: 780px;
  margin: 0 auto;
}

.guest-book-top { font-size: 12px; color: var(--orangeRed); }

.guest-book-list-wrap {
  background: var(--card-bg);
  padding: 24px 30px;
  border-radius: 15px;
}

.guest-book-empty {
  text-align: center;
  padding: 40px 20px;
  color: var(--articleFontColor);
  font-size: 14px;
}

.guest-book-item {
  border-bottom: 1px solid var(--lightGray);
  padding: 16px 0;
}

.guest-book-item:last-of-type {
  border-bottom: none;
}

.guest-book-item-header {
  display: flex;
  align-items: center;
  margin-bottom: 8px;
}

.guest-book-avatar {
  border-radius: 8px;
  flex-shrink: 0;
}

.guest-book-item-info {
  flex-wrap: wrap;
  overflow-wrap: anywhere;
  min-width: 0;
  flex: 1;
  display: flex;
  align-items: center;
  gap: 8px;
  margin-left: 12px;
}

.guest-book-username {
  font-weight: 600;
  color: var(--orangeRed);
  font-size: 14px;
}

.guest-book-time {
  font-size: 12px;
  color: var(--greyFont);
}

.guest-book-item-content {
  padding: 10px 0;
  line-height: 1.6;
  color: var(--fontColor);
  word-break: break-word;
}

.guest-book-list-footer {
  align-items: center;
  flex-direction: column;
  display: flex;
  justify-content: center;
  padding-top: 16px;
  margin-top: 12px;
  border-top: 1px solid rgba(0, 0, 0, 0.06);
}

.guest-book-list-total {
  font-size: 13px;
  color: var(--greyFont);
}

@media screen and (max-width: 900px) {
  .guest-book-list-wrap {
    padding: 20px;
  }
}
</style>
