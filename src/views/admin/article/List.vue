<template>
  <div class="page-container">
    <ProTable
      v-model:page="pagination.current"
      :page-size="pagination.size"
      :total="pagination.total"
      :loading="loading"
      @page-change="handlePageChange"
    >
      <!-- 顶部状态页签：全部 / 已发布 / 草稿箱，带数量 -->
      <template #header>
        <el-tabs v-model="activeTab" class="article-tabs" @tab-change="handleTabChange">
          <el-tab-pane name="all">
            <template #label>
              <span class="tab-label">全部<em>({{ counts.all }})</em></span>
            </template>
          </el-tab-pane>
          <el-tab-pane name="published">
            <template #label>
              <span class="tab-label">已发布<em>({{ counts.published }})</em></span>
            </template>
          </el-tab-pane>
          <el-tab-pane name="draft">
            <template #label>
              <span class="tab-label">草稿箱<em>({{ counts.draft }})</em></span>
            </template>
          </el-tab-pane>
        </el-tabs>
      </template>

      <!-- 筛选栏：仅接后端真实支持的维度（分类 / 标签 / 是否推荐） -->
      <template #toolbar>
        <el-select v-model="pagination.cateId" placeholder="分类专栏：不限" clearable class="filter-select" @change="handleFilterChange">
          <el-option v-for="item in sorts" :key="item.id" :label="item.label" :value="item.id" />
        </el-select>
        <el-select v-model="pagination.tagId" placeholder="标签：不限" clearable class="filter-select" @change="handleFilterChange">
          <el-option v-for="item in labelsTemp" :key="item.id" :label="item.label" :value="item.id" />
        </el-select>
        <el-select v-model="pagination.recommendStatus" placeholder="是否推荐：不限" clearable class="filter-select" @change="handleFilterChange">
          <el-option label="推荐" :value="true" />
          <el-option label="未推荐" :value="false" />
        </el-select>
      </template>

      <!-- 右侧：标题搜索 + 新增 -->
      <template #actions>
        <el-input
          v-model="pagination.titleKey"
          placeholder="请输入标题关键词"
          class="filter-input"
          clearable
          @keyup.enter="searchArticles"
          @clear="searchArticles"
        >
          <template #prefix><el-icon size="14"><Search /></el-icon></template>
        </el-input>
        <el-button type="primary" plain @click="$router.push({ path: '/admin/article/edit' })">新增文章</el-button>
      </template>

      <!-- 卡片式列表（对齐目标样式：封面 + 标题/标签/时间 | 阅读 点赞 评论 | 操作） -->
      <div class="article-list">
        <div class="article-list__head">
          <div class="col-article">文章</div>
          <div class="col-stat">阅读</div>
          <div class="col-stat">点赞</div>
          <div class="col-stat">评论</div>
          <div class="col-status">可见</div>
          <div class="col-status">允许评论</div>
          <div class="col-status">推荐</div>
          <div class="col-actions">操作</div>
        </div>

        <div v-for="row in articles" :key="row.id" class="article-list__row">
          <div class="col-article">
            <TableThumb class="row-cover" :src="row.articleCover" :preview="false" />
            <div class="row-meta">
              <div class="row-title" @click="handleEdit(row)">{{ row.articleTitle }}</div>
              <div class="row-tags">
                <el-tag v-if="row.categoryName" size="small" type="info" effect="light" disable-transitions>{{ row.categoryName }}</el-tag>
                <el-tag v-if="row.tagName" size="small" type="warning" effect="light" disable-transitions>{{ row.tagName }}</el-tag>
                <el-tag v-if="row.recommendStatus" size="small" type="success" effect="light" disable-transitions>推荐</el-tag>
                <el-tag v-if="row.publishStatus === 0" size="small" type="info" effect="plain" disable-transitions>草稿</el-tag>
              </div>
              <div class="row-date">{{ formatDateTime(row.createTime) }}</div>
            </div>
          </div>
          <div class="col-stat">{{ row.viewCount ?? 0 }}</div>
          <div class="col-stat">{{ row.likeCount ?? 0 }}</div>
          <div class="col-stat">{{ row.commentCount ?? 0 }}</div>
          <div class="col-status">
            <el-switch size="small" :model-value="row.viewStatus !== false" @change="(v: any) => toggleStatus(row, 'viewStatus', v === true || v === 1)" />
          </div>
          <div class="col-status">
            <el-switch size="small" :model-value="row.commentStatus !== false" @change="(v: any) => toggleStatus(row, 'commentStatus', v === true || v === 1)" />
          </div>
          <div class="col-status">
            <el-switch size="small" :model-value="row.recommendStatus === true" @change="(v: any) => toggleStatus(row, 'recommendStatus', v === true || v === 1)" />
          </div>
          <div class="col-actions">
            <TableActions :items="[
              { action: 'edit', onClick: () => handleEdit(row) },
              { action: 'view', tooltip: '浏览', onClick: () => handlePreview(row) },
              { action: 'delete', onClick: () => handleDelete(row) },
            ]" />
          </div>
        </div>

        <el-empty v-if="!loading && articles.length === 0" description="暂无文章" />
      </div>
    </ProTable>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import router from '@/router'
import { articleApi, categoryApi } from '@/api/index.js'
import type { CategoryOption, TagOption } from '@/api/types'
import { Search } from '@element-plus/icons-vue'
import { formatDateTime } from '@/utils/time/timeFormat'

// 文章行（来自后台分页列表接口 AdminArticleVO）
// ID 全链路字符串：后端主键均为 Long，经全局约定下发为字符串
interface Article {
  id: string;
  articleTitle: string;
  articleCover: string;
  categoryId?: string;
  categoryName?: string;
  tagId?: string;
  tagName?: string;
  authorName?: string;
  viewCount: number;
  likeCount: number;
  commentCount: number;
  viewStatus: boolean;
  commentStatus: boolean;
  recommendStatus: boolean;
  publishStatus: number;
  createTime: string;
  updateTime: string;
  [key: string]: any;
}

interface Pagination {
  current: number;
  size: number;
  total: number;
  titleKey: string;
  recommendStatus: boolean | null;
  // 后台筛选的分类/标签 ID：options 下发字符串，这里按字符串消费
  cateId: string | null;
  tagId: string | null;
}

type TabKey = 'all' | 'published' | 'draft'

// 页签 -> 后端 publishStatus（undefined=不筛选，1=已发布，0=草稿）
const TAB_PUBLISH: Record<TabKey, number | undefined> = {
  all: undefined,
  published: 1,
  draft: 0
}

// 响应式数据
const activeTab = ref<TabKey>('all')
const loading = ref(false)
const pagination = reactive<Pagination>({
  current: 1,
  size: 10,
  total: 0,
  titleKey: '',
  recommendStatus: null,
  cateId: null,
  tagId: null
})
const counts = reactive({ all: 0, published: 0, draft: 0 })
const articles = ref<Article[]>([])
const sorts = ref<CategoryOption[]>([])
const labels = ref<TagOption[]>([])
const labelsTemp = ref<TagOption[]>([])

// 监听分类变化，联动标签列表（ID 均为字符串，严格相等比较）
watch(() => pagination.cateId, (newVal) => {
  pagination.tagId = null
  if (newVal && labels.value && labels.value.length > 0) {
    labelsTemp.value = labels.value.filter(l => l.categoryId === newVal)
  } else {
    labelsTemp.value = labels.value
  }
})

// 组装当前筛选条件（不含 publishStatus，供列表与计数复用）
const buildFilterParams = () => ({
  titleKey: pagination.titleKey || undefined,
  recommend: pagination.recommendStatus !== null ? pagination.recommendStatus : undefined,
  cateId: pagination.cateId || undefined,
  tagId: pagination.tagId || undefined,
})

// 获取分类和标签
const getSortAndLabel = async (): Promise<void> => {
  try {
    const res = await categoryApi.getSortAndLabel()
    if (res && Object.keys(res).length > 0) {
      // admin options 已返回 {id,label,categoryId}，无需再重命名字段
      sorts.value = res.sorts
      labels.value = res.labels
      labelsTemp.value = res.labels
    }
  } catch (error: any) {
    ElMessage({ message: error.message || '获取分类和标签失败', type: 'error' })
  }
}

// 获取文章列表
const getArticles = async (): Promise<void> => {
  loading.value = true
  try {
    const res: any = await articleApi.listAdminArticle({
      pageNum: pagination.current,
      pageSize: pagination.size,
      ...buildFilterParams(),
      publishStatus: TAB_PUBLISH[activeTab.value],
    })
    articles.value = res?.list || []
    pagination.total = res?.total || 0
  } catch (error: any) {
    ElMessage({ message: error.message || '获取文章列表失败', type: 'error' })
  } finally {
    loading.value = false
  }
}

// 刷新三个页签的数量：并行按 publishStatus 各取一次 total（复用当前筛选）
const refreshCounts = async (): Promise<void> => {
  const base = buildFilterParams()
  try {
    const [all, published, draft] = await Promise.all([
      articleApi.listAdminArticle({ pageNum: 1, pageSize: 1, ...base }),
      articleApi.listAdminArticle({ pageNum: 1, pageSize: 1, ...base, publishStatus: 1 }),
      articleApi.listAdminArticle({ pageNum: 1, pageSize: 1, ...base, publishStatus: 0 }),
    ])
    counts.all = all?.total || 0
    counts.published = published?.total || 0
    counts.draft = draft?.total || 0
  } catch {
    // 计数失败不阻断主流程
  }
}

// 列表 + 计数一起刷新
const reload = async (): Promise<void> => {
  await Promise.all([getArticles(), refreshCounts()])
}

// 页签切换
const handleTabChange = (): void => {
  pagination.current = 1
  getArticles()
}

// 筛选变化（分类/标签/推荐）
const handleFilterChange = (): void => {
  pagination.current = 1
  reload()
}

// 搜索
const searchArticles = (): void => {
  pagination.current = 1
  reload()
}

// 分页变化
const handlePageChange = (val: number): void => {
  pagination.current = val
  getArticles()
}

// 状态开关：单向绑定 + 事件新值提交，成功后回填本地值、失败自动回弹
// （参照分类列表页：不读旧值，避免 PUT 永远带旧值导致「点了没效果」）
const toggleStatus = async (row: Article, field: 'viewStatus' | 'commentStatus' | 'recommendStatus', next: boolean): Promise<void> => {
  const param: Record<string, any> = { articleId: row.id }
  param[field] = next
  try {
    await articleApi.changeArticleStatus(param)
    row[field] = next
    if (field === 'viewStatus') {
      ElMessage({ duration: 0, showClose: true, message: '修改成功！注意，文章不可见时必须设置密码才能访问！', type: 'warning' })
    } else {
      ElMessage({ message: '修改成功！', type: 'success' })
    }
  } catch (error: any) {
    ElMessage({ message: error.message || '修改失败', type: 'error' })
  }
}

// 删除文章
const handleDelete = async (item: Article): Promise<void> => {
  try {
    await ElMessageBox.confirm('确认删除？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
      center: true
    })
    await articleApi.deleteArticle({ id: item.id })
    pagination.current = 1
    await reload()
    ElMessage({ message: '删除成功！', type: 'success' })
  } catch (error: any) {
    if (error !== 'cancel') {
      ElMessage({ message: error.message || '删除失败', type: 'error' })
    } else {
      ElMessage({ type: 'warning', message: '已取消删除!' })
    }
  }
}

// 编辑文章
const handleEdit = (item: Article): void => {
  router.push({ path: '/admin/article/edit', query: { id: item.id } })
}

// 前台浏览（新标签打开文章详情页，ID 字符串透传）
const handlePreview = (item: Article): void => {
  window.open(`${window.location.origin}/article?id=${item.id}`, '_blank')
}

// 组件挂载时获取数据
onMounted((): void => {
  reload()
  getSortAndLabel()
})
</script>

<style scoped>
.page-container { display: flex; flex-direction: column; gap: 16px; }
.filter-select { width: 168px; }
.filter-input { width: 220px; }

/* 页签 */
.article-tabs { margin-bottom: 4px; }
.article-tabs :deep(.el-tabs__header) { margin-bottom: 0; }
.tab-label em { font-style: normal; margin-left: 4px; color: var(--admin-text-muted); font-weight: 400; }

/* 卡片式列表 */
.article-list { width: 100%; }
.article-list__head,
.article-list__row {
  display: flex;
  align-items: center;
  gap: 16px;
}
.article-list__head {
  height: 44px;
  padding: 0 12px;
  border-bottom: 1px solid var(--admin-border);
  color: var(--admin-text-regular);
  font-size: 13px;
  font-weight: 600;
}
.article-list__row {
  /* 密度档位：消费 ProTable 下发的 --pro-table-row-padding（默认 16px 12px，紧凑/宽松自动切换） */
  padding: var(--pro-table-row-padding, 16px 12px);
  border-bottom: 1px solid var(--admin-border);
  transition: background-color 0.15s ease;
}
.article-list__row:hover { background: var(--admin-subtle); }

/* 列宽分配：文章列吸收剩余宽度，统计/状态列定宽，操作列靠右 */
.col-article { flex: 1; min-width: 0; display: flex; align-items: center; gap: 14px; }
.col-stat { width: 64px; text-align: center; color: var(--admin-text-regular); font-size: 14px; }
.col-status { width: 72px; display: flex; align-items: center; justify-content: center; }
.col-actions { width: 132px; display: flex; align-items: center; justify-content: flex-end; }

.row-cover {
  flex-shrink: 0;
  width: 128px;
  height: 80px;
  border-radius: 8px;
  overflow: hidden;
  background: var(--admin-active-bg);
}
.row-meta { min-width: 0; display: flex; flex-direction: column; gap: 8px; }
.row-title {
  color: var(--admin-text);
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.row-title:hover { color: #27ba9b; }
.row-tags { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.row-date { color: var(--admin-text-muted); font-size: 12.5px; }

@media (max-width: 900px) {
  .col-stat { width: 48px; }
  .col-status { width: 56px; }
  .row-cover { width: 96px; height: 64px; }
  .col-actions { width: auto; }
}
</style>
