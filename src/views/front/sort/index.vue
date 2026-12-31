<template>
  <div>
    <!-- 两句诗 -->
    <div class="my-animation-slide-top">
      <twoPoem></twoPoem>
    </div>

    <div class="my-animation-slide-bottom sort-container">
      <!-- 标签 -->
      <div class="sort-warp shadow-box" v-if="!$common.isEmpty(category) && !$common.isEmpty(categoryTags)">
        <div v-for="(tag, index) in categoryTags" :key="index"
             :class="{isActive: !$common.isEmpty(tagId) && String(tagId) === String(tag.id)}"
             @click="listArticle(tag)">
          <proTag :info="tag.countOfTag ? tag.name + ' ' + tag.countOfTag : tag.name"
                  :color="$constant.before_color_list[Math.floor(Math.random() * 6)]"
                  style="margin: 12px">
          </proTag>
        </div>
      </div>

      <!-- 文章 -->
      <div class="article-wrap">
        <articleList :articleList="articles"></articleList>
        <div class="pagination-wrap">
          <ArticlePagination
              v-if="pagination.total>10"
              v-model:current-page="pagination.pageNum"
              :page-size="pagination.pageSize"
              :total="pagination.total"
              @update:current-page="getArticles"
          />
          <div v-else style="user-select: none">
            ~~到底啦~~
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import ArticlePagination from '@/components/business/article/ArticlePagination.vue'
import {computed, defineAsyncComponent, inject, onMounted, ref, watch} from 'vue'
import {useRoute, useRouter} from 'vue-router'
import {useSortInfoStore} from '@/stores'
import {articleApi} from '@/api/index.js'
import {listPublicTag} from '@/api/modules/tag'

const route = useRoute()
const router = useRouter()
// 获取注入的全局属性
const $common = inject('$common')
const $constant = inject('$constant')

const sortInfoStore = useSortInfoStore()

const twoPoem = defineAsyncComponent(() => import("../../../components/business/two-poem/TwoPoem.vue"))
const proTag = defineAsyncComponent(() => import("../../../components/base/ProTag.vue"))
const articleList = defineAsyncComponent(() => import("../../../components/business/article/ArticleList.vue"))



const categoryId = computed(() => route.query.sortId)
const tagId = computed(() => route.query.labelId)
const category = computed(() => sortInfoStore.sortInfo?.find(item => String(item.id) === categoryId.value))
const categoryTags = ref([])
const pagination = ref({ pageNum: 1, pageSize: 10, total: 0 })
const articles = ref([])
let sequence = 0

onMounted(() => sortInfoStore.loadCategories())
watch(categoryId, async (id, _, onCleanup) => {
  let stale = false
  onCleanup(() => { stale = true })
  categoryTags.value = []
  if (!id) return
  try {
    const tags = await listPublicTag(id)
    if (!stale) categoryTags.value = tags ?? []
  } catch { /* 请求拦截器负责提示 */ }
}, { immediate: true })

const listArticle = (tag) => {
  const labelId = String(tag.id) === tagId.value ? undefined : String(tag.id)
  router.push({ query: { ...route.query, labelId } })
}

const getArticles = async () => {
  const requestId = ++sequence
  const { pageNum, pageSize } = pagination.value
  try {
    const res = await articleApi.getArticleList({
      pageNum, pageSize, categoryId: categoryId.value, tagId: tagId.value
    })
    if (requestId !== sequence) return
    articles.value = res.list ?? []
    pagination.value.total = res.total ?? 0
  } catch { /* 请求拦截器负责提示 */ }
}

watch([categoryId, tagId], () => {
  pagination.value.pageNum = 1
  pagination.value.total = 0
  articles.value = []
  getArticles()
}, { immediate: true })
</script>

<style scoped>
.sort-container {
  /*background: var(--background);*/
  display: flex; /* 解决margin折叠问题*/
  flex-direction: column;
}

.sort-warp {
  background: var(--cntr-bg);
  width: 70%;
  max-width: 780px;
  margin: 0 auto;
  padding: 20px;
  border-radius: 10px;
  display: flex;
  flex-wrap: wrap;

}

.article-wrap {
  background: var(--cntr-bg);
  width: 75%;
  margin: 40px auto;
  min-height: 600px;
  border-radius: 15px;
  box-shadow: var(--card-box-shadow);
  padding: 60px;
}

.isActive {
  animation: scale 1.5s ease-in-out infinite;
}

.pagination-wrap {
  display: flex;
  justify-content: center;
  margin-top: 40px;
}

.pagination {
  padding: 13px 15px;
  border: 1px solid var(--lightGray);
  border-radius: 3rem;
  color: var(--greyFont);
  width: 100px;
  user-select: none;
  cursor: pointer;
  text-align: center;
}

.pagination:hover {
  border: 1px solid var(--themeBackground);
  color: var(--themeBackground);
  box-shadow: 0 0 5px var(--themeBackground);
}


@media screen and (max-width: 900px) {
  .sort-warp {
    width: 90%;
  }

  .article-wrap {
    width: 90%;
  }
}
</style>
