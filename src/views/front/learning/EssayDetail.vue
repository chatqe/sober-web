<template>
  <main class="learning-page">
    <nav class="learning-nav" aria-label="英语学习"><router-link to="/learning/essays">← 返回范文库</router-link><router-link to="/learning">今日词表</router-link></nav>
    <p v-if="loading" role="status">正在打开范文…</p><section v-else-if="error" class="panel empty"><p role="alert">{{ error }}</p><button @click="load">重试</button></section>
    <article v-else-if="data">
      <header><p class="eyebrow">PRIVATE READING</p><h1>{{ data.title }}</h1><p class="muted">{{ data.accountName }} · {{ data.studyDate }} · {{ data.wordCount }} 词</p><p class="muted">更新于 {{ formatBeijingTime(data.updatedAt) }}（北京时间）</p></header>
      <div class="essay-content">{{ data.content }}</div>
      <section class="panel"><h2>这篇范文的来源词表</h2><p class="muted">固定关联创建时的词表快照，不随账号切换或后续同步变化。</p><p v-if="data.limited" class="notice">此快照可能不完整，仅代表当次获取的单词。</p><ul class="word-list"><li v-for="word in data.words" :key="word.vocId">{{ word.spelling }}</li></ul></section>
      <router-link :to="{ path: '/admin/learning/essays', query: { essayId: data.id } }">在后台编辑范文</router-link>
    </article>
  </main>
</template>

<script setup lang="ts">
import { watch } from 'vue'
import { useRoute } from 'vue-router'
import { learningWebApi, type LearningEssayDetailVO } from '@/api/modules/learning'
import { useLearningResource, formatBeijingTime } from '@/composables/useLearningContext'
import './learning.css'
const route = useRoute()
const { data, loading, error, run } = useLearningResource<LearningEssayDetailVO>()
function load() { const id = String(route.params.id); return run(() => learningWebApi.getEssay(id), { message: '范文无法加载，可能已删除或尚未保存。' }) }
watch(() => route.params.id, load, { immediate: true })
</script>
