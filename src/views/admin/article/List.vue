<template>
  <div class="page-container">
    <ProTable
      v-model:page="pagination.current"
      :page-size="pagination.size"
      :total="pagination.total"
      @page-change="handlePageChange"
      @refresh="getArticles"
    >
      <template #toolbar>
        <el-select v-model="pagination.cateId" placeholder="分类" class="filter-select">
          <el-option v-for="item in sorts" :key="item.id" :label="item.label" :value="item.id" />
        </el-select>
        <el-select v-model="pagination.tagId" placeholder="标签" class="filter-select">
          <el-option v-for="item in labelsTemp" :key="item.id" :label="item.label" :value="item.id" />
        </el-select>
        <el-select v-model="pagination.recommendStatus" placeholder="是否推荐" class="filter-select">
          <el-option key="1" label="是" :value="true"></el-option>
          <el-option key="2" label="否" :value="false"></el-option>
        </el-select>
        <el-input v-model="pagination.titleKey" placeholder="文章标题" class="filter-input" clearable>
          <template #prefix><el-icon size="14"><Document /></el-icon></template>
        </el-input>
        <el-button type="primary" @click="searchArticles()">搜索</el-button>
        <el-button @click="clearSearch()">清除</el-button>
      </template>
      <template #actions>
        <el-button type="primary" @click="$router.push({ path: '/admin/article/edit' })">新增文章</el-button>
      </template>
      <el-table :data="articles" border class="table" stripe header-cell-class-name="table-header">
        <el-table-column prop="id" label="ID" min-width="90" align="center" show-overflow-tooltip />
        <el-table-column prop="authorName" label="作者" width="100" align="left" show-overflow-tooltip />
        <el-table-column prop="articleTitle" label="文章标题" min-width="200" align="left" show-overflow-tooltip />
        <el-table-column prop="categoryName" label="分类" align="left" width="100" show-overflow-tooltip />
        <el-table-column prop="tagName" label="标签" align="left" width="100" show-overflow-tooltip />
        <el-table-column label="是否草稿" align="center" width="90">
          <template #default="scope">
            <el-tag :type="scope.row.publishStatus === 0 ? 'info' : 'success'" disable-transitions size="small">
              {{ scope.row.publishStatus === 0 ? '草稿' : '已发布' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="viewCount" label="浏览" width="70" align="center" />
        <el-table-column prop="likeCount" label="点赞" width="70" align="center" />
        <el-table-column prop="commentCount" label="评论" width="70" align="center" />
        <el-table-column label="封面" align="center" width="70">
          <template #default="scope">
            <TableThumb class="table-td-thumb" :src="scope.row.articleCover" :preview="false" />
          </template>
        </el-table-column>
        <el-table-column label="可见" align="center" width="96">
          <template #default="scope">
            <el-tag :type="scope.row.viewStatus === false ? 'danger' : 'success'" disable-transitions size="small">
              {{ scope.row.viewStatus === false ? '隐藏' : '显示' }}
            </el-tag>
            <el-switch @click="changeStatus(scope.row, 1)" v-model="scope.row.viewStatus" size="small" />
          </template>
        </el-table-column>
        <el-table-column label="评论" align="center" width="96">
          <template #default="scope">
            <el-tag :type="scope.row.commentStatus === false ? 'danger' : 'success'" disable-transitions size="small">
              {{ scope.row.commentStatus === false ? '关闭' : '开启' }}
            </el-tag>
            <el-switch @click="changeStatus(scope.row, 2)" v-model="scope.row.commentStatus" size="small" />
          </template>
        </el-table-column>
        <el-table-column label="推荐" align="center" width="92">
          <template #default="scope">
            <el-tag :type="scope.row.recommendStatus === false ? 'danger' : 'success'" disable-transitions size="small">
              {{ scope.row.recommendStatus === false ? '否' : '是' }}
            </el-tag>
            <el-switch @click="changeStatus(scope.row, 3)" v-model="scope.row.recommendStatus" size="small" />
          </template>
        </el-table-column>
        <el-table-column label="创建时间" align="center" width="170">
          <template #default="{ row }">{{ formatDateTime(row.createTime) }}</template>
        </el-table-column>
        <el-table-column label="修改时间" align="center" width="170">
          <template #default="{ row }">{{ formatDateTime(row.updateTime) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="100" align="center" fixed="right">
          <template #default="scope">
            <TableActions :items="[
              { action: 'edit', onClick: () => handleEdit(scope.row) },
              { action: 'delete', onClick: () => handleDelete(scope.row) },
            ]" />
          </template>
        </el-table-column>
      </el-table>
    </ProTable>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, watch, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import router from '@/router'
import { articleApi, categoryApi } from '@/api/index.js'
import type { CategoryOption, TagOption } from '@/api/types'
import { Document } from '@element-plus/icons-vue'
import { useUserStore, useAuthStore } from '@/stores'
import { formatDateTime } from '@/utils/time/timeFormat'

// 文章行中携带的分类/标签展示对象（来自后台分页列表接口）
// ID 全链路字符串：后端主键均为 Long，经全局约定下发为字符串
interface RowCategory {
  id: string;
  categoryName: string;
}

interface RowTag {
  id: string;
  tagName: string;
}

interface Article {
  id: string;
  username: string;
  articleTitle: string;
  articleCover: string;
  sort: RowCategory;
  label: RowTag;
  viewCount: number;
  likeCount: number;
  commentCount: number;
  viewStatus: boolean;
  commentStatus: boolean;
  recommendStatus: boolean;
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

interface ApiResponse<T> {
  data: T;
  [key: string]: any;
}

interface ArticleListResponse {
  list: Article[];
  total: number;
}

interface ChangeStatusParam {
  articleId: string;
  viewStatus?: boolean;
  commentStatus?: boolean;
  recommendStatus?: boolean;
}

// 使用store和router
const authStore = useAuthStore()
const userStore = useUserStore()

// 响应式数据
const isAdmin = computed(() => authStore.adminIsOwner)
const pagination = reactive<Pagination>({
  current: 1,
  size: 10,
  total: 0,
  titleKey: "",
  recommendStatus: null,
  cateId: null,
  tagId: null
})
const articles = ref<Article[]>([])
const sorts = ref<CategoryOption[]>([])
const labels = ref<TagOption[]>([])
const labelsTemp = ref<TagOption[]>([])

// 监听分类变化，更新标签列表（ID 均为字符串，严格相等比较）
watch(() => pagination.cateId, (newVal) => {
  pagination.tagId = null
  if (newVal && labels.value && labels.value.length > 0) {
    labelsTemp.value = labels.value.filter(l => l.categoryId === newVal)
  }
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
  } catch (error) {
    ElMessage({
      message: error.message || '获取分类和标签失败',
      type: "error"
    })
  }
}

// 清除搜索参数
const clearSearch = (): void => {
  Object.assign(pagination, {
    current: 1,
    size: 10,
    total: 0,
    titleKey: "",
    recommendStatus: null,
    cateId: null,
    tagId: null
  })
  getArticles()
}

// 获取文章列表
const getArticles = async (): Promise<void> => {
  try {
    const res: any = await articleApi.listAdminArticle({
      pageNum: pagination.current,
      pageSize: pagination.size,
      titleKey: pagination.titleKey || undefined,
      recommend: pagination.recommendStatus !== null ? pagination.recommendStatus : undefined,
      cateId: pagination.cateId || undefined,
      tagId: pagination.tagId || undefined,
    })
    if (res && Object.keys(res).length > 0) {
      articles.value = res.list || []
      pagination.total = res.total || 0
    }
  } catch (error) {
    ElMessage({
      message: error.message || '获取文章列表失败',
      type: "error"
    })
  }
}

// 分页变化处理
const handlePageChange = (val: number): void => {
  pagination.current = val
  getArticles()
}

// 搜索文章
const searchArticles = (): void => {
  pagination.total = 0
  pagination.current = 1
  getArticles()
}

// 修改文章状态
const changeStatus = async (article: Article, flag: number): Promise<void> => {
  let param
  if (flag === 1) {
    param = {
      articleId: article.id,
      viewStatus: article.viewStatus
    }
  } else if (flag === 2) {
    param = {
      articleId: article.id,
      commentStatus: article.commentStatus
    }
  } else if (flag === 3) {
    param = {
      articleId: article.id,
      recommendStatus: article.recommendStatus
    }
  }
  try {
    await articleApi.changeArticleStatus(param)
    if (flag === 1) {
      ElMessage({
        duration: 0,
        showClose: true,
        message: "修改成功！注意，文章不可见时必须设置密码才能访问！",
        type: "warning"
      })
    } else {
      ElMessage({
        message: "修改成功！",
        type: "success"
      })
    }
  } catch (error) {
    ElMessage({
      message: error.message || '修改失败',
      type: "error"
    })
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
    await getArticles()
    ElMessage({
      message: "删除成功！",
      type: "success"
    })
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage({
        message: error.message || '删除失败',
        type: "error"
      })
    } else {
      ElMessage({
        type: 'warning',
        message: '已取消删除!'
      })
    }
  }
}

// 编辑文章
const handleEdit = (item: Article): void => {
  router.push({ path: '/admin/article/edit', query: { id: item.id } })
}

// 组件挂载时获取数据
onMounted((): void => {
  getArticles()
  getSortAndLabel()
})
</script>

<style scoped>
.page-container { display: flex; flex-direction: column; gap: 16px; }
.filter-select { width: 120px; }
.filter-input { width: 160px; }
.table-td-thumb {
  display: block;
  margin: auto;
  width: 40px;
  height: 40px;
  border-radius: 6px;
}
</style>
