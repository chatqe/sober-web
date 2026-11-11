<template>
  <main class="learning-page">
    <header class="learning-heading">
      <div><p class="eyebrow">PRIVATE LEARNING</p><h1>每日单词</h1></div>
      <button :disabled="loading" @click="load">{{ loading ? '刷新中…' : '刷新词表' }}</button>
    </header>
    <nav class="learning-nav" aria-label="英语学习"><router-link to="/learning" aria-current="page">今日词表</router-link><router-link to="/learning/essays">范文库</router-link></nav>
    <p class="muted">同步词表，带去 DeepSeek 创作，再把范文留在这里。仅自己可见。</p>
    <p v-if="error" class="notice" role="alert">{{ error }}</p>
    <p v-if="loading" role="status">正在读取今日学习记录…</p>
    <section v-else-if="!error && !account" class="panel empty"><h2>还没有选择墨墨账号</h2><p>请先在后台添加并启用一个账号。</p><router-link to="/admin/learning/accounts">管理墨墨账号</router-link></section>
    <template v-else-if="account">
      <section class="panel">
        <div class="section-heading"><h2>{{ account.name }}</h2><router-link to="/admin/learning/sync">同步管理</router-link></div>
        <p v-if="account.lastSyncStatus === 'FAILED'" class="notice" role="status">最近一次同步失败：{{ account.lastSyncMessage }}。下方如有词表，仍是上次成功的快照。</p>
        <template v-if="snapshot">
          <p class="muted">学习日期 {{ snapshot.studyDate }} · 同步于 {{ formatBeijingTime(snapshot.syncedAt) }}（北京时间）</p>
          <dl class="stats"><div><dt>今日已完成 / 计划</dt><dd>{{ snapshot.finished }} / {{ snapshot.total }}</dd></div><div><dt>学习时长</dt><dd>{{ formatStudyTime(snapshot.studyTimeMs) }}</dd></div><div><dt>本次获取</dt><dd>{{ snapshot.wordCount }} 词</dd></div></dl>
        </template>
        <div v-else class="empty"><h3>今天还没有有效词表</h3><p>先打开墨墨 App 并开启自动同步，再到后台手动同步；没有数据不代表学习量为零。</p><router-link to="/admin/learning/sync">同步今日词表</router-link></div>
      </section>
      <template v-if="snapshot">
        <p v-if="snapshot.limited" class="notice" role="status">词表可能不完整，以下及提示词仅包含本次获取的单词，不代表今日全量。</p>
        <section class="panel"><div class="section-heading"><h2>今日词表</h2><span class="muted">{{ snapshot.wordCount }} words</span></div>
          <ul class="word-list"><li v-for="word in snapshot.words" :key="word.vocId"><strong>{{ word.spelling }}</strong><small>{{ word.isNew ? '新词' : '复习' }} · {{ word.isFinished ? '已完成' : '待完成' }}</small></li></ul>
        </section>
        <section class="panel"><h2>让单词成为一篇故事</h2><p class="muted">生成提示词会保存一份草稿，固定关联当前词表。复制后手动粘贴到 DeepSeek，生成结果再到后台保存。</p>
          <button class="primary" :disabled="draftLoading || loading || !snapshot.wordCount" @click="create(snapshot.id)">{{ draftLoading ? '保存草稿中…' : '生成提示词' }}</button>
          <p v-if="draftError" class="notice" role="alert">{{ draftError }}</p>
        </section>
      </template>
    </template>
    <section v-if="draft" class="panel">
      <h2>提示词已存入草稿</h2><p class="muted">来源：{{ draft.accountName }} · {{ draft.studyDate }} · {{ draft.wordCount }} 词。切换账号不会改变此草稿。</p>
      <label class="prompt-label" for="learning-prompt">复制到 DeepSeek 的提示词</label><textarea id="learning-prompt" :value="draft.prompt" rows="10" readonly />
      <div class="actions"><button :disabled="copying" @click="copy">复制提示词</button><router-link :to="{ path: '/admin/learning/essays', query: { essayId: draft.id } }">前往后台粘贴范文</router-link></div>
      <p v-if="copyMessage" role="status" class="muted">{{ copyMessage }}</p>
    </section>
  </main>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { learningWebApi } from '@/api/modules/learning'
import { useLearningContext, useLearningDraft, formatBeijingTime, formatStudyTime } from '@/composables/useLearningContext'
import './learning.css'
const { account, snapshot, loading, error, load } = useLearningContext(learningWebApi.context)
const { draft, loading: draftLoading, error: draftError, create, copy, copying, copyMessage } = useLearningDraft(learningWebApi.createDraft)
onMounted(load)
</script>
