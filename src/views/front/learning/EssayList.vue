<template>
  <main class="learning-page">
    <header class="learning-heading"><div><p class="eyebrow">YOUR READING SHELF</p><h1>范文库</h1></div><button :disabled="loading" @click="refresh">刷新</button></header>
    <nav class="learning-nav" aria-label="英语学习"><router-link to="/learning">今日词表</router-link><router-link to="/learning/essays" aria-current="page">范文库</router-link></nav>
    <p class="muted">{{ data?.context.account ? `${data.context.account.name} · ` : '' }}只展示当前账号已保存的范文。草稿可在后台继续编辑。</p>
    <p v-if="error" class="notice" role="alert">{{ error }}</p><p v-if="loading" role="status">正在整理书架…</p>
    <section v-else-if="data && !data.context.account" class="panel empty"><h2>先选择一个墨墨账号</h2><router-link to="/admin/learning/accounts">管理账号</router-link></section>
    <section v-else-if="data && !data.page.list?.length" class="panel empty"><h2>还没有保存的范文</h2><p>从每日词表创建提示词，生成范文后在后台粘贴保存。</p><div class="actions"><router-link to="/learning">去看今日单词</router-link><router-link to="/admin/learning/essays">查看后台草稿</router-link></div></section>
    <template v-else-if="data">
      <article v-for="essay in data.page.list" :key="essay.id" class="essay-card"><p class="muted">{{ essay.studyDate }} · {{ essay.wordCount }} 词</p><h2><router-link :to="`/learning/essays/${essay.id}`">{{ essay.title }}</router-link></h2><p class="essay-preview">{{ essay.contentPreview }}</p><router-link :to="`/learning/essays/${essay.id}`">阅读范文 →</router-link></article>
      <nav class="pagination" aria-label="范文分页"><button :disabled="loading || pageNum === 1" @click="changePage(-1)">上一页</button><span class="muted">第 {{ pageNum }} 页 · 共 {{ data.page.total ?? 0 }} 篇</span><button :disabled="loading || pageNum * pageSize >= (data.page.total ?? 0)" @click="changePage(1)">下一页</button></nav>
    </template>
  </main>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { learningWebApi } from '@/api/modules/learning'
import { useLearningResource } from '@/composables/useLearningContext'
import './learning.css'
type Shelf = { context: Awaited<ReturnType<typeof learningWebApi.context>>; page: Awaited<ReturnType<typeof learningWebApi.listEssays>> }
const { data, loading, error, run } = useLearningResource<Shelf>()
const pageNum = ref(1), pageSize = 10
function load() {
  const page = pageNum.value
  return run(async () => {
    const context = await learningWebApi.context()
    const result = context.account?.id ? await learningWebApi.listEssays({ accountId: context.account.id, pageNum: String(page), pageSize: String(pageSize) }) : { list: [], total: 0 }
    return { context, page: result }
  })
}
function refresh() { pageNum.value = 1; void load() }
function changePage(delta: number) { pageNum.value += delta; void load() }
onMounted(load)
</script>
