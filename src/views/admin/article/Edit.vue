<template>
  <div class="page-container">
    <ProFormCard title="文章信息" :icon="Document">
      <el-form v-loading="loadingArticle" :model="article" :rules="rules" ref="ruleForm" label-width="132px"
               class="pro-form pro-form--page">
      <el-form-item label="标题" prop="articleTitle">
        <!-- 后端仅校验非空（Schema maxLength=200），这里限制 100 字符 -->
        <el-input maxlength="100" v-model="article.articleTitle"></el-input>
      </el-form-item>

      <el-form-item label="视频链接" prop="videoUrl">
        <el-input class="pro-field--full" maxlength="1000" v-model="article.videoUrl"></el-input>
      </el-form-item>

      <el-form-item label="内容" prop="articleContent">
        <component v-if="MdEditor" :is="MdEditor" :on-upload-img="imgAdd" v-model="article.articleContent" />
        <div v-else-if="editorFailed" class="editor-fallback">
          <p role="alert">编辑器加载失败，可继续编辑 Markdown 源码。
            <el-button link type="primary" @click="loadEditor">重新加载</el-button>
          </p>
          <el-input type="textarea" aria-label="Markdown 正文" :rows="16" v-model="article.articleContent" />
        </div>
        <div v-else class="editor-placeholder" role="status">正在加载编辑器…</div>
        <span v-if="pendingUploads" role="status">正在上传正文图片…</span>
      </el-form-item>

      <el-form-item label="是否启用评论" prop="commentStatus">
        <el-tag :type="article.commentStatus === false ? 'danger' : 'success'"
                disable-transitions>
          {{article.commentStatus === false ? '否' : '是'}}
        </el-tag>
        <el-switch v-model="article.commentStatus"></el-switch>
      </el-form-item>

      <el-form-item label="是否推荐" prop="recommendStatus">
        <el-tag :type="article.recommendStatus === false ? 'danger' : 'success'"
                disable-transitions>
          {{article.recommendStatus === false ? '否' : '是'}}
        </el-tag>
        <el-switch v-model="article.recommendStatus"></el-switch>
      </el-form-item>

      <el-form-item label="是否可见" prop="viewStatus">
        <el-tag :type="article.viewStatus === false ? 'danger' : 'success'"
                disable-transitions>
          {{article.viewStatus === false ? '否' : '是'}}
        </el-tag>
        <el-switch v-model="article.viewStatus"></el-switch>
      </el-form-item>

      <el-form-item v-if="article.viewStatus === false" label="不可见时的访问密码" prop="password">
        <el-input maxlength="30" v-model="article.password"></el-input>
      </el-form-item>

      <el-form-item v-if="article.viewStatus === false" label="密码提示" prop="tips">
        <el-input maxlength="60" v-model="article.tips"></el-input>
      </el-form-item>

      <el-form-item prop="articleCover">
        <template #label>
          <span class="field-label">添加封面
            <el-tooltip content="建议 16:10，可从图片库选择或当场上传" placement="top">
              <el-icon class="label-tip"><QuestionFilled /></el-icon>
            </el-tooltip>
          </span>
        </template>
        <div class="cover-field">
          <div v-if="article.articleCover" class="cover-card">
            <el-image :src="article.articleCover" fit="cover" class="cover-img">
              <template #error>
                <div class="cover-broken"><el-icon><Picture /></el-icon></div>
              </template>
            </el-image>
            <div class="cover-mask">
              <span class="cover-op" title="预览" @click="coverPreviewVisible = true"><el-icon><View /></el-icon></span>
              <span class="cover-op" title="删除" @click="clearCover"><el-icon><Delete /></el-icon></span>
            </div>
          </div>
          <div v-else class="cover-add" @click="coverPickerVisible = true">
            <el-icon class="cover-add-icon"><Plus /></el-icon>
            <span>添加封面</span>
          </div>
          <el-button class="cover-pick-btn" size="small" @click="coverPickerVisible = true">
            {{ article.articleCover ? '更换封面' : '从图片库选择' }}
          </el-button>
        </div>
        <el-image-viewer
          v-if="coverPreviewVisible"
          :url-list="[article.articleCover]"
          hide-on-click-modal
          @close="coverPreviewVisible = false" />
      </el-form-item>

      <el-form-item prop="categoryId">
        <template #label>
          <span class="field-label">分类专栏
            <el-tooltip content="为文章选择一个所属分类" placement="top">
              <el-icon class="label-tip"><QuestionFilled /></el-icon>
            </el-tooltip>
          </span>
        </template>
        <div class="picker-field">
          <el-popover
            v-model:visible="categoryPickerVisible"
            trigger="click"
            placement="bottom-start"
            :width="300"
            :offset="6"
            popper-class="opt-popover">
            <template #reference>
              <span v-if="selectedCategory" class="sel-chip">
                {{ selectedCategory.label }}
                <el-icon class="chip-x" @click.stop="clearCategory"><Close /></el-icon>
              </span>
              <button v-else type="button" class="add-chip">选择分类专栏</button>
            </template>
            <div class="opt-panel">
              <div class="opt-panel__head">
                <span>分类专栏</span>
                <el-icon class="opt-panel__close" @click="categoryPickerVisible = false"><Close /></el-icon>
              </div>
              <div class="opt-panel__body">
                <button
                  v-for="c in sorts"
                  :key="c.id"
                  type="button"
                  class="opt-row"
                  :class="{ 'is-active': c.id === article.categoryId }"
                  :disabled="c.disabled"
                  @click="chooseCategory(c.id)">
                  {{ c.label }}
                </button>
                <p v-if="!sorts.length" class="opt-empty">暂无分类，请先新建</p>
              </div>
            </div>
          </el-popover>

          <el-popover
            v-model:visible="categoryCreateVisible"
            trigger="click"
            placement="bottom-start"
            :width="280"
            :offset="6"
            popper-class="opt-popover">
            <template #reference>
              <button type="button" class="dashed-btn"><el-icon><Plus /></el-icon> 新建分类专栏</button>
            </template>
            <div class="create-box">
              <el-input
                v-model="newCategoryName"
                placeholder="输入分类名称，回车创建"
                maxlength="30"
                @keyup.enter="submitNewCategory" />
              <el-button type="primary" :loading="creatingCategory" @click="submitNewCategory">创建</el-button>
            </div>
          </el-popover>
        </div>
      </el-form-item>

      <el-form-item prop="tagId">
        <template #label>
          <span class="field-label">文章标签
            <el-tooltip content="标签需归属所选分类，可搜索或回车新建" placement="top">
              <el-icon class="label-tip"><QuestionFilled /></el-icon>
            </el-tooltip>
          </span>
        </template>
        <div class="picker-field">
          <span v-if="selectedTag" class="sel-chip">
            {{ selectedTag.label }}
            <el-icon class="chip-x" @click.stop="clearTag"><Close /></el-icon>
          </span>
          <button type="button" class="dashed-btn" @click="openTagDialog">
            <el-icon><Plus /></el-icon> {{ selectedTag ? '更换文章标签' : '添加文章标签' }}
          </button>
        </div>
      </el-form-item>
      </el-form>
      <template #actions>
        <el-button type="primary" plain :disabled="!!pendingUploads || loadingArticle" @click="submitForm('ruleForm')">{{ isCreateEntry ? '保存并发布' : '确认修改并发布' }}</el-button>
        <el-button type="warning" plain :disabled="!!pendingUploads || loadingArticle" @click="submitDraft">存为草稿</el-button>
        <el-button type="danger" plain @click="resetForm('ruleForm')">重置所有修改</el-button>
      </template>
    </ProFormCard>

    <!-- 封面选图容器：没有合适素材时可在弹窗内直接上传 -->
    <ImagePickerDialog
      v-model="coverPickerVisible"
      title="选择文章封面"
      scope="admin"
      source="library"
      scene="article-cover"
      upload-prefix="article-cover"
      :max-size="8"
      @confirm="applyCoverPick" />

    <!-- 标签选择弹窗（对齐参考图4：搜索 + 候选标签 + 回车新建） -->
    <el-dialog
      v-model="tagDialogVisible"
      title="标签"
      width="560px"
      top="10vh"
      append-to-body
      class="tag-dialog">
      <el-input
        v-model="newTagName"
        class="tag-search"
        clearable
        placeholder="请输入文字搜索，Enter 键可添加自定义标签"
        @keyup.enter="submitNewTag">
        <template #prefix><el-icon><Search /></el-icon></template>
      </el-input>
      <p v-if="!article.categoryId" class="tag-tip">请先选择分类专栏：新建标签需归属某个分类</p>
      <div class="tag-list">
        <button
          v-for="t in dialogTagOptions"
          :key="t.id"
          type="button"
          class="tag-chip"
          :class="{ 'is-active': t.id === article.tagId }"
          @click="chooseTag(t.id)">
          {{ t.label }}
        </button>
        <p v-if="!dialogTagOptions.length" class="opt-empty">没有匹配的标签，可输入名称回车新建</p>
      </div>
      <template #footer>
        <div class="tag-footer">
          <span class="tag-foot">
            <template v-if="selectedTag">已选：<b>{{ selectedTag.label }}</b></template>
            <template v-else>点击标签选择，或输入名称回车新建</template>
          </span>
          <el-button @click="tagDialogVisible = false">关闭</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, shallowRef, reactive, onMounted, onActivated, watch, computed, nextTick } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Document, Plus, Close, Search, View, Delete, Picture, QuestionFilled,
} from '@element-plus/icons-vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores'
import { uploadApi, articleApi, categoryApi, tagApi } from '@/api/index.js'
import { isCancel } from 'axios'
import { onBeforeUnmount } from 'vue'

// 组件导入
import ImagePickerDialog from '../../../components/media/ImagePickerDialog.vue'
const MdEditor = shallowRef(null)
const editorFailed = ref(false)
const loadEditor = async () => {
  editorFailed.value = false
  try {
    MdEditor.value = (await import('./markdownEditor')).default
  } catch {
    editorFailed.value = true
  }
}

// 组件 name 用于后台 keep-alive 的 include 命中：仅本页跨页签缓存，保留未保存的编辑内容
defineOptions({ name: 'ArticleEdit' })

// 使用store
const auth = useAuthStore()
let disposed = false
onBeforeUnmount(() => { disposed = true })

// 路由相关
const route = useRoute()
const router = useRouter()

// 获取路由参数
const id = computed(() => route.query.id)
// 仅从列表「新增文章」按钮进入（无 id 且非草稿新建）时主按钮显示“保存并发布”；
// 编辑已有文章、编辑草稿、草稿箱“新建草稿”等其他入口一律显示“确认修改并发布”。
const isCreateEntry = computed(() => !route.query.id && route.query.draft !== '1')

// 响应式数据
const ruleForm = ref(null)
// 默认表单工厂：新增/重置时基于它回填（含 id:null，避免沿用上次编辑残留的 id）
const defaultArticle = () => ({
  id: null,
  articleTitle: "",
  articleContent: "",
  commentStatus: true,
  recommendStatus: false,
  viewStatus: true,
  publishStatus: 1,
  password: "",
  tips: "",
  articleCover: "",
  videoUrl: "",
  categoryId: null,
  tagId: null
})
const article = reactive(defaultArticle())
// 回显文章期间置为 true，避免 categoryId 监听器误清空刚回填的 tagId
const loadingArticle = ref(false)
const sorts = ref([])
const labels = ref([])
const rules = {
  articleTitle: [
    {required: true, message: '请输入标题', trigger: 'change'}
  ],
  articleContent: [
    {required: true, message: '请输入内容', trigger: 'change'}
  ],
  commentStatus: [
    {required: true, message: '是否启用评论', trigger: 'change'}
  ],
  recommendStatus: [
    {required: true, message: '是否推荐', trigger: 'change'}
  ],
  viewStatus: [
    {required: true, message: '是否可见', trigger: 'change'}
  ],
  articleCover: [
    {required: true, message: '封面', trigger: 'change'}
  ],
  categoryId: [
    {required: true, message: '分类', trigger: 'change'}
  ],
  tagId: [
    {required: true, message: '标签', trigger: 'blur'}
  ]
}

// 监听分类ID变化（options 与文章详情的 ID 均为字符串，直接严格相等比较）
watch(() => article.categoryId, (newVal, oldVal) => {
  // 回显文章时跳过 tagId 重置：否则加载新文章会因 categoryId 变化把刚回填的 tagId 清空
  if (!loadingArticle.value && oldVal !== null) {
    article.tagId = null;
  }
}, { immediate: false })

// 编辑器一次传入一组文件，回调接收按选择顺序排列的地址数组。
const pendingUploads = ref(0)
let editVersion = 0
const imgAdd = async (files, insertImages) => {
  const version = editVersion
  const owner = auth.snapshot('admin')
  const active = () => !disposed && version === editVersion && auth.matches(owner)
  const urls = []
  const store = localStorage.getItem('defaultStoreType')
  pendingUploads.value++
  try {
    for (const file of files) {
      if (!active()) return
      try {
        const result = await uploadApi.uploadMedia(file, 'admin', 'article-content',
          store, import.meta.env.VITE_QINIU_URL, import.meta.env.VITE_QINIU_DOWNLOAD)
        if (!active() || !auth.matches(result.snapshot)) return
        urls.push(result.url)
      } catch (error) {
        if (!active() || isCancel(error)) return
        ElMessage.error(error?.message ? file.name + ' 上传失败，' + error.message : file.name + ' 上传失败，请重试')
      }
    }
    if (active() && urls.length) insertImages(urls)
  } finally {
    if (version === editVersion) pendingUploads.value--
  }
}

// ===== 封面：预览 / 图片库选择 / 清除 =====
const coverPickerVisible = ref(false)
const coverPreviewVisible = ref(false)
// 图片库选图：选中即回填封面地址（弹窗内也可直接上传）
const applyCoverPick = (file, url) => {
  article.articleCover = url
}
const clearCover = () => {
  article.articleCover = ''
}

// ===== 分类专栏 / 文章标签：单选样式化选择器（对齐参考图，数据模型仍为 categoryId/tagId 单值）=====
const categoryPickerVisible = ref(false)
const categoryCreateVisible = ref(false)
const tagDialogVisible = ref(false)
const newCategoryName = ref('')
const creatingCategory = ref(false)
const newTagName = ref('')
const creatingTag = ref(false)

const selectedCategory = computed(
  () => sorts.value.find(s => s.id === article.categoryId) || null
)
const selectedTag = computed(
  () => labels.value.find(l => l.id === article.tagId) || null
)
// 标签弹窗候选：已选分类则按分类过滤，否则展示全部；再按搜索词过滤
const dialogTagOptions = computed(() => {
  const base = article.categoryId
    ? labels.value.filter(l => l.categoryId === article.categoryId)
    : labels.value
  const kw = newTagName.value.trim().toLowerCase()
  return kw ? base.filter(l => (l.label || '').toLowerCase().includes(kw)) : base
})

const chooseCategory = (id) => {
  article.categoryId = id
  categoryPickerVisible.value = false
}
const clearCategory = () => {
  article.categoryId = null
}
// 新建分类后重取 options 并按名称回填选中（save 接口不保证回传新 id）
const submitNewCategory = async () => {
  const name = newCategoryName.value.trim()
  if (!name) {
    ElMessage.warning('请输入分类名称')
    return
  }
  creatingCategory.value = true
  try {
    await categoryApi.saveAdminCategory({ name })
    await getSortAndLabel()
    const created = sorts.value.find(s => s.label === name)
    if (created) article.categoryId = created.id
    newCategoryName.value = ''
    categoryCreateVisible.value = false
    ElMessage.success('分类已创建')
  } catch {
    // 错误提示由请求拦截器统一发出（见 README 错误提示唯一来源契约）
  } finally {
    creatingCategory.value = false
  }
}

const openTagDialog = () => {
  newTagName.value = ''
  tagDialogVisible.value = true
}
const chooseTag = (id) => {
  article.tagId = id
  tagDialogVisible.value = false
}
const clearTag = () => {
  article.tagId = null
}
// 新建标签：后端 TagSaveReqDTO 要求 categoryId，故必须先选分类
const submitNewTag = async () => {
  const name = newTagName.value.trim()
  if (!name) {
    ElMessage.warning('请输入标签名称')
    return
  }
  if (!article.categoryId) {
    ElMessage.warning('请先选择分类专栏，标签需归属某个分类')
    return
  }
  creatingTag.value = true
  try {
    await tagApi.save({ categoryId: article.categoryId, name })
    await getSortAndLabel()
    const created = labels.value.find(l => l.label === name && l.categoryId === article.categoryId)
    if (created) article.tagId = created.id
    newTagName.value = ''
    tagDialogVisible.value = false
    ElMessage.success('标签已创建')
  } catch {
    // 错误提示由请求拦截器统一发出
  } finally {
    creatingTag.value = false
  }
}

// 获取分类和标签（与文章并行加载，选中项由 computed 根据 ID 匹配）
const optionsLoaded = ref(false)
const getSortAndLabel = async () => {
  try {
    const res = await categoryApi.getSortAndLabel()
    if (res && Object.keys(res).length > 0) {
      sorts.value = res.sorts;
      labels.value = res.labels;
    }
    optionsLoaded.value = true
  } catch (error) {
    ElMessage({
      message: error.message || '获取分类标签失败',
      type: "error"
    });
  }
}

// 获取文章详情（走后台专用接口，可加载未发布草稿）
const getArticle = async () => {
  const version = editVersion
  loadingArticle.value = true
  try {
    // getAdminArticleById 已经返回剥壳后的文章对象，不能再取 res.data
    const res = await articleApi.getAdminArticleById(id.value)
    if (disposed || version !== editVersion) return
    if (!res) throw new Error('未找到文章')
    Object.assign(article, res)
  } catch (error) {
    if (disposed || version !== editVersion) return
    ElMessage({
      message: error.message || '获取文章失败',
      type: "error"
    });
  } finally {
    await nextTick()
    if (version === editVersion) loadingArticle.value = false
  }
}

// 提交表单（发布：publish_status=1）
const submitForm = (formName) => {
  if (article.viewStatus === false && !article.password) {
    ElMessage({
      message: "文章不可见时必须输入密码！",
      type: "error"
    });
    return;
  }

  ruleForm.value.validate((valid) => {
    if (valid) {
      article.publishStatus = 1
      if (!id.value) {
        saveArticle(article)
      } else {
        article.id = id.value;
        updateArticle(article)
      }
    } else {
      ElMessage({
        message: "请完善必填项！",
        type: "error"
      });
    }
  });
}

// 存为草稿（publish_status=0）：仅要求标题与正文，便于随时暂存
const submitDraft = () => {
  if (!article.articleTitle || !article.articleContent) {
    ElMessage({ message: '草稿至少需要填写标题和正文！', type: 'warning' })
    return
  }
  article.publishStatus = 0
  if (!id.value) {
    saveArticle(article)
  } else {
    article.id = id.value
    updateArticle(article)
  }
}

// 重置表单
const resetForm = (formName) => {
  editVersion++
  pendingUploads.value = 0
  ruleForm.value.resetFields();
  if (id.value) {
    getArticle();
  }
}

// 保存文章
const saveArticle = async (value) => {
  try {
    await ElMessageBox.confirm(value.publishStatus === 0 ? '确认存为草稿？' : '确认保存并发布？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
      center: true
    })

    await articleApi.saveArticle(value)
    ElMessage({
      message: value.publishStatus === 0 ? '已存为草稿！' : "保存成功！",
      type: "success"
    });
    router.push({path: value.publishStatus === 0 ? '/admin/article/draft' : '/admin/article/list'});
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage({
        message: error.message || '保存失败',
        type: "error"
      });
    } else {
      ElMessage({
        type: 'warning',
        message: '已取消保存!'
      });
    }
  }
}

// 更新文章
const updateArticle = async (value) => {
  try {
    await ElMessageBox.confirm(value.publishStatus === 0 ? '确认存为草稿？' : '确认保存并发布？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
      center: true
    })

    await articleApi.updateArticle(value)
    ElMessage({
      message: value.publishStatus === 0 ? '已存为草稿！' : "保存成功！",
      type: "success"
    });
    router.push({path: value.publishStatus === 0 ? '/admin/article/draft' : '/admin/article/list'});
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage({
        message: error.message || '保存失败',
        type: "error"
      });
    } else {
      ElMessage({
        type: 'warning',
        message: '已取消保存!'
      });
    }
  }
}

// 进入/切换到编辑页时按当前 id 拉取最新数据。
// 本页被 keep-alive 缓存，onMounted 只在首次执行；重复编辑同一篇文章时必须靠 onActivated 重新回显，
// 否则会沿用上一次缓存实例的表单状态（可能已过期或未保存）。
const loadForRoute = async () => {
  editVersion++
  pendingUploads.value = 0
  loadingArticle.value = false
  if (!optionsLoaded.value) void getSortAndLabel()
  if (id.value) {
    await getArticle()
  } else {
    // 新增：恢复默认表单，避免沿用上一次编辑的残留
    Object.assign(article, defaultArticle())
    // 从草稿箱“新建草稿”进入（无 id 且 draft=1）：默认发布态为草稿
    if (route.query.draft === '1') {
      article.publishStatus = 0
    }
  }
}

let mountedJustRan = false
onMounted(() => {
  mountedJustRan = true
  void loadEditor()
  loadForRoute()
})

// 首次激活紧随 onMounted，跳过重复加载；之后每次进入编辑页都重新按当前 id 回显
onActivated(() => {
  if (mountedJustRan) {
    mountedJustRan = false
    return
  }
  loadForRoute()
})
</script>

<style scoped>
  .editor-placeholder, .editor-fallback { width: 100%; }
  .editor-placeholder {
    display: grid;
    place-items: center;
    min-height: min(500px, 60vh);
    color: var(--admin-text-muted);
    background: var(--el-fill-color-light);
    border-radius: 6px;
  }
  .page-container { display: flex; flex-direction: column; gap: 16px; }
  .el-switch { margin-left: 10px; }

  /* 字段标题旁的说明图标 */
  .field-label { display: inline-flex; align-items: center; gap: 4px; }
  .label-tip { color: var(--admin-text-muted); font-size: 14px; cursor: help; }

  /* 分类/标签选择行：chip + 虚线按钮横向排列 */
  .picker-field { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; width: 100%; }
  .sel-chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 34px;
    padding: 0 10px;
    border: 1px solid color-mix(in srgb, var(--admin-accent) 40%, transparent);
    border-radius: 8px;
    background: color-mix(in srgb, var(--admin-accent) 14%, var(--admin-card));
    color: var(--admin-accent);
    font-size: 14px;
    cursor: pointer;
  }
  .chip-x { font-size: 13px; color: var(--admin-accent); border-radius: 50%; }
  .chip-x:hover { color: var(--admin-text); }
  .add-chip,
  .dashed-btn {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    height: 34px;
    padding: 0 12px;
    font-size: 14px;
    color: var(--admin-text-regular);
    background: var(--admin-card);
    border: 1px dashed var(--admin-border-hover);
    border-radius: 8px;
    cursor: pointer;
    transition: border-color .15s ease, color .15s ease;
  }
  .add-chip { border-style: solid; }
  .add-chip:hover,
  .dashed-btn:hover { border-color: var(--admin-accent); color: var(--admin-accent); }

  /* 封面：预览卡片 + hover 遮罩操作，或空态添加框 */
  .cover-field { display: flex; align-items: flex-end; gap: 14px; width: 100%; }
  .cover-card {
    position: relative;
    width: 240px;
    height: 150px;
    border-radius: 10px;
    overflow: hidden;
    border: 1px solid var(--admin-border);
    background: var(--admin-subtle);
  }
  .cover-img { width: 100%; height: 100%; display: block; }
  .cover-broken {
    display: flex; align-items: center; justify-content: center;
    width: 100%; height: 100%; color: var(--admin-text-muted); font-size: 26px; background: var(--admin-active-bg);
  }
  .cover-mask {
    position: absolute; inset: 0;
    display: flex; align-items: center; justify-content: center; gap: 18px;
    background: rgba(15, 23, 42, .48);
    opacity: 0; transition: opacity .18s ease;
  }
  .cover-card:hover .cover-mask { opacity: 1; }
  .cover-op {
    display: flex; align-items: center; justify-content: center;
    width: 34px; height: 34px; border-radius: 50%;
    color: #fff; font-size: 17px; cursor: pointer;
    background: rgba(255, 255, 255, .18);
    transition: background .15s ease;
  }
  .cover-op:hover { background: rgba(255, 255, 255, .34); }
  .cover-add {
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px;
    width: 240px; height: 150px;
    color: var(--admin-text-muted); font-size: 14px;
    border: 1px dashed var(--admin-border-hover); border-radius: 10px;
    background: var(--admin-subtle); cursor: pointer;
    transition: border-color .15s ease, color .15s ease;
  }
  .cover-add:hover { border-color: var(--admin-accent); color: var(--admin-accent); }
  .cover-add-icon { font-size: 26px; }
  .cover-pick-btn { margin-bottom: 2px; }

  @media (prefers-reduced-motion: reduce) {
    .cover-mask, .add-chip, .dashed-btn, .cover-add, .cover-op { transition: none; }
  }
</style>
