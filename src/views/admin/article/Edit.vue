<template>
  <div class="page-container">
    <ProFormCard title="文章信息" :icon="Document">
      <el-form :model="article" :rules="rules" ref="ruleForm" label-width="132px"
               class="pro-form pro-form--page">
      <el-form-item label="标题" prop="articleTitle">
        <!-- 后端仅校验非空（Schema maxLength=200），这里限制 100 字符 -->
        <el-input maxlength="100" v-model="article.articleTitle"></el-input>
      </el-form-item>

      <el-form-item label="视频链接" prop="videoUrl">
        <el-input class="pro-field--full" maxlength="1000" v-model="article.videoUrl"></el-input>
      </el-form-item>

      <el-form-item label="内容" prop="articleContent">
        <MdEditor ref="md" @upload-image="imgAdd" v-model="article.articleContent" />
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

      <el-form-item label="封面" prop="articleCover">
        <div class="field-inline">
          <el-input v-model="article.articleCover"></el-input>
          <el-button @click="coverPickerVisible = true">从图片库选择</el-button>
          <TableThumb class="table-td-thumb" :src="article.articleCover" />
        </div>
        <uploadPicture scope="admin" class="form-uploader" :prefix="'articleCover'" @addPicture="addArticleCover"
                       :maxSize="8"
                       :maxNumber="1"></uploadPicture>
      </el-form-item>
      <el-form-item label="分类" prop="categoryId">
        <el-select v-model="article.categoryId" placeholder="请选择分类">
          <el-option
            v-for="item in sorts"
            :key="item.id"
            :label="item.label"
            :value="item.id"
            :disabled="item.disabled">
          </el-option>
        </el-select>
      </el-form-item>
      <el-form-item label="标签" prop="tagId">
        <el-select v-model="article.tagId" placeholder="请选择标签">
          <el-option
            v-for="item in labelsTemp"
            :key="item.id"
            :label="item.label"
            :value="item.id">
          </el-option>
        </el-select>
      </el-form-item>
      </el-form>
      <template #actions>
        <el-button type="primary" @click="submitForm('ruleForm')">保存并发布</el-button>
        <el-button type="warning" plain @click="submitDraft">存为草稿</el-button>
        <el-button type="danger" @click="resetForm('ruleForm')">重置所有修改</el-button>
      </template>
    </ProFormCard>

    <!-- 封面选图容器：没有合适素材时可在弹窗内直接上传 -->
    <ImagePickerDialog
      v-model="coverPickerVisible"
      title="选择文章封面"
      scope="admin"
      source="library"
      upload-prefix="articleCover"
      :max-size="8"
      @confirm="applyCoverPick" />
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, onActivated, watch, computed, nextTick } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Document } from '@element-plus/icons-vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore, useAuthStore } from '@/stores'
import { uploadApi, articleApi, categoryApi } from '@/api/index.js'
import { isCancel } from 'axios'
import { onBeforeUnmount } from 'vue'

// 组件导入
import uploadPicture from '../../../components/media/UploadPicture.vue'
import ImagePickerDialog from '../../../components/media/ImagePickerDialog.vue'
import { MdEditor } from 'md-editor-v3'
import 'md-editor-v3/lib/style.css'

// 组件 name 用于后台 keep-alive 的 include 命中：仅本页跨页签缓存，保留未保存的编辑内容
defineOptions({ name: 'ArticleEdit' })

// 使用store
const userStore = useUserStore()
const auth = useAuthStore()
let disposed = false
onBeforeUnmount(() => { disposed = true })

// 路由相关
const route = useRoute()
const router = useRouter()

// 获取路由参数
const id = computed(() => route.query.id)

// 响应式数据
const md = ref(null)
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
let loadingArticle = false
const sorts = ref([])
const labels = ref([])
const labelsTemp = ref([])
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
  if (!loadingArticle && oldVal !== null) {
    article.tagId = null;
  }
  if (newVal && labels.value.length > 0) {
    labelsTemp.value = labels.value.filter(l => l.categoryId === newVal);
  } else if (!newVal) {
    labelsTemp.value = labels.value;
  }
}, { immediate: false })

// 图片添加处理
const imgAdd = async (file, insertImage) => {
  try {
    const result = await uploadApi.uploadMedia(file, 'admin', 'articlePicture',
      localStorage.getItem('defaultStoreType'), import.meta.env.VITE_QINIU_URL,
      import.meta.env.VITE_QINIU_DOWNLOAD);
    if (!disposed && auth.matches(result.snapshot)) insertImage(result.url);
  } catch (error) {
    if (!disposed && !isCancel(error)) ElMessage.error(error.message || '上传失败');
    return false;
  }
}

// 添加文章封面
const addArticleCover = (res) => {
  article.articleCover = res;
}

// 图片库选图：选中即回填封面地址
const coverPickerVisible = ref(false);
const applyCoverPick = (file, url) => {
  article.articleCover = url;
};

// 获取分类和标签（仅加载选项；文章回显统一交给 loadForRoute 编排，保证选项先于文章就绪）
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
  loadingArticle = true
  try {
    // getAdminArticleById 已经返回剥壳后的文章对象，不能再取 res.data
    const res = await articleApi.getAdminArticleById(id.value)
    if (res) {
      Object.assign(article, res);
    }
  } catch (error) {
    ElMessage({
      message: error.message || '获取文章失败',
      type: "error"
    });
  } finally {
    await nextTick()
    loadingArticle = false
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
  if (!optionsLoaded.value) {
    await getSortAndLabel()
  }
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
  .page-container { display: flex; flex-direction: column; gap: 16px; }
  .table-td-thumb {
    border-radius: 2px;
    width: 40px;
    height: 40px;
  }
  .el-switch { margin-left: 10px; }
</style>
