<template>
  <div class="draft-page">
    <!-- 工具栏 -->
    <div class="draft-toolbar">
      <div class="tb-left">
        <el-icon class="tb-icon"><Tickets /></el-icon>
        <span class="tb-title">草稿箱</span>
        <span class="tb-count">共 {{ total }} 篇草稿</span>
      </div>
      <div class="tb-right">
        <el-input
          v-model="query.titleKey"
          placeholder="搜索草稿标题"
          clearable
          class="tb-search"
          @keyup.enter="searchDrafts"
          @clear="searchDrafts"
        >
          <template #prefix><el-icon><Search /></el-icon></template>
        </el-input>
        <el-button type="primary" plain :icon="Plus" @click="createDraft">新建草稿</el-button>
      </div>
    </div>

    <!-- 卡片区 -->
    <div v-loading="loading" class="draft-body">
      <div v-if="drafts.length" class="draft-grid">
        <el-card
          v-for="d in drafts"
          :key="d.id"
          class="draft-card"
          shadow="hover"
          :body-style="{ padding: '0' }"
        >
          <div class="dc-cover" :style="coverStyle(d.articleCover)">
            <el-tag class="dc-badge" type="info" effect="dark" size="small">草稿</el-tag>
          </div>
          <div class="dc-info">
            <div class="dc-title" :title="d.articleTitle">{{ d.articleTitle || '（未命名草稿）' }}</div>
            <div class="dc-meta">
              <span class="dc-meta-item"><el-icon><Folder /></el-icon>{{ d.categoryName || '未分类' }}</span>
              <span v-if="d.tagName" class="dc-meta-item"><el-icon><CollectionTag /></el-icon>{{ d.tagName }}</span>
            </div>
            <div class="dc-time">更新于 {{ formatDateTime(d.updateTime || d.createTime) }}</div>
          </div>
          <div class="dc-actions">
            <el-button size="small" type="primary" plain :icon="EditPen" @click="editDraft(d)">编辑</el-button>
            <el-button size="small" type="success" plain :icon="Promotion" @click="publishDraft(d)">发布</el-button>
            <el-button size="small" type="danger" plain :icon="Delete" @click="removeDraft(d)">删除</el-button>
          </div>
        </el-card>
      </div>

      <el-empty
        v-else-if="!loading"
        description="草稿箱为空：新建草稿与发布依赖后端文章状态字段，就绪后即可在此管理草稿"
      />
    </div>

    <!-- 分页 -->
    <div v-if="total > query.pageSize" class="draft-pager">
      <el-pagination
        background
        layout="prev, pager, next"
        :total="total"
        :page-size="query.pageSize"
        :current-page="query.pageNum"
        @current-change="onPageChange"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import router from '@/router'
import { articleApi } from '@/api/index.js'
import { formatDateTime } from '@/utils/time/timeFormat'
import {
  Tickets, Search, Plus, EditPen, Promotion, Delete, Folder, CollectionTag,
} from '@element-plus/icons-vue'

interface DraftItem {
  id: string
  articleTitle: string
  articleCover?: string
  categoryName?: string
  tagName?: string
  publishStatus?: number
  createTime?: string
  updateTime?: string
  [key: string]: any
}

const loading = ref(false)
const drafts = ref<DraftItem[]>([])
const total = ref(0)
const query = reactive({
  pageNum: 1,
  pageSize: 12,
  titleKey: '',
})

// 草稿封面：无封面时给一枚淡色占位渐变，避免卡片塌陷
const coverStyle = (cover?: string) => {
  if (cover && /^(https?:)?\/\//.test(cover)) {
    return { backgroundImage: `url(${cover})` }
  }
  return {}
}

const getDrafts = async (): Promise<void> => {
  loading.value = true
  try {
    const res: any = await articleApi.listAdminArticle({
      pageNum: query.pageNum,
      pageSize: query.pageSize,
      titleKey: query.titleKey || undefined,
      publishStatus: 0,
    })
    const list: DraftItem[] = res?.list || []
    // 防御：仅保留确为草稿(publishStatus===0)的行，避免后端草稿过滤尚未上线时把已发布文章误标为草稿
    drafts.value = list.filter((a) => a.publishStatus === 0)
    total.value = res?.total || 0
  } catch (error: any) {
    ElMessage({ message: error.message || '获取草稿列表失败', type: 'error' })
  } finally {
    loading.value = false
  }
}

const searchDrafts = (): void => {
  query.pageNum = 1
  getDrafts()
}

const onPageChange = (val: number): void => {
  query.pageNum = val
  getDrafts()
}

// 新建草稿：跳转编辑页并带上草稿标记（编辑页保存需后端支持 status=0 落库）
const createDraft = (): void => {
  router.push({ path: '/admin/article/edit', query: { draft: '1' } })
}

const editDraft = (d: DraftItem): void => {
  router.push({ path: '/admin/article/edit', query: { id: d.id } })
}

const publishDraft = async (d: DraftItem): Promise<void> => {
  try {
    await ElMessageBox.confirm(`确认发布草稿《${d.articleTitle || '未命名'}》？`, '发布', {
      confirmButtonText: '发布', cancelButtonText: '取消', type: 'warning', center: true,
    })
    await articleApi.changeArticleStatus({ articleId: d.id, publishStatus: 1 })
    ElMessage.success('已发布！')
    getDrafts()
  } catch (error: any) {
    if (error !== 'cancel') ElMessage({ message: error.message || '发布失败', type: 'error' })
  }
}

const removeDraft = async (d: DraftItem): Promise<void> => {
  try {
    await ElMessageBox.confirm(`确认删除草稿《${d.articleTitle || '未命名'}》？删除后不可恢复。`, '删除', {
      confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning', center: true,
    })
    await articleApi.deleteArticle({ id: d.id })
    ElMessage.success('已删除！')
    getDrafts()
  } catch (error: any) {
    if (error !== 'cancel') ElMessage({ message: error.message || '删除失败', type: 'error' })
  }
}

onMounted(getDrafts)
</script>

<style scoped>
.draft-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 4px;
}

/* ═══ 工具栏 ═══ */
.draft-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  padding: 14px 18px;
  background: var(--admin-card);
  border: 1px solid var(--admin-border);
  border-radius: 12px;
}
.tb-left { display: flex; align-items: center; gap: 10px; }
.tb-icon { font-size: 20px; color: var(--admin-accent); }
.tb-title { font-size: 16px; font-weight: 700; color: var(--admin-text); }
.tb-count { font-size: 13px; color: var(--admin-text-muted); }
.tb-right { display: flex; align-items: center; gap: 10px; }
.tb-search { width: 220px; }

/* ═══ 卡片网格 ═══ */
.draft-body { min-height: 240px; }
.draft-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 16px;
}
.draft-card {
  border-radius: 12px;
  overflow: hidden;
  border: 1px solid var(--admin-border);
}
.dc-cover {
  height: 130px;
  background: var(--admin-active-grad);
  background-size: cover;
  background-position: center;
  position: relative;
}
.dc-badge {
  position: absolute;
  top: 10px;
  left: 10px;
}
.dc-info { padding: 12px 14px 6px; }
.dc-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--admin-text);
  line-height: 1.4;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dc-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 8px;
}
.dc-meta-item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12.5px;
  color: var(--admin-text-secondary);
}
.dc-time { margin-top: 8px; font-size: 12px; color: var(--admin-text-muted); }
.dc-actions {
  display: flex;
  gap: 8px;
  padding: 10px 14px 14px;
  border-top: 1px dashed var(--admin-border);
  margin-top: 6px;
}
.dc-actions .el-button { flex: 1; margin-left: 0; }

/* ═══ 分页 ═══ */
.draft-pager { display: flex; justify-content: center; padding: 8px 0 4px; }
</style>
