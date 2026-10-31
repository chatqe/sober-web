<template>
  <div class="article-detail-page">
    <!-- 整页封面主色染色层（全宽模糊封面 + 向下淡出，CSS 背景不受跨域 canvas 污染限制） -->
    <div v-if="!$common.isEmpty(article)" class="ad-page-tint" aria-hidden="true"
         :style="{ backgroundImage: 'url(' + coverSrc + ')' }"></div>
    <div v-if="!$common.isEmpty(article)" class="ad-container my-animation-slide-top">
      <!-- 左侧正文 -->
      <main class="ad-main">
        <!-- 返回 -->
        <button class="ad-back" type="button" @click="goBack">
          <svg class="ad-back-arrow" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="10 6 4 12 10 18"></polyline><line x1="4" y1="12" x2="20" y2="12"></line></svg>
          <span>Back</span>
        </button>

        <!-- 封面（含模糊背景光晕层） -->
        <div class="ad-cover-wrap">
          <div class="ad-cover-backdrop" :style="{ backgroundImage: 'url(' + coverSrc + ')' }" aria-hidden="true"></div>
          <el-image class="ad-cover"
                    lazy
                    :src="coverSrc"
                    fit="cover">
            <template #error>
              <div class="ad-cover-fallback"></div>
            </template>
          </el-image>
        </div>

        <!-- 元信息行 -->
        <div class="ad-meta">
          <span class="ad-meta-item"><el-icon><Calendar /></el-icon>{{ article.createTime }}</span>
          <span class="ad-meta-sep">·</span>
          <span class="ad-meta-item"><el-icon><Refresh /></el-icon>更新于 {{ article.updateTime }}</span>
          <span class="ad-meta-sep">·</span>
          <span class="ad-meta-item"><el-icon><Clock /></el-icon>{{ readingTime }} min 阅读</span>
          <template v-if="!$common.isEmpty(article.category?.name)">
            <span class="ad-meta-sep">·</span>
            <span class="ad-meta-item ad-meta-cat" @click="goSort">
              <el-icon><Collection /></el-icon>{{ article.category?.name }}<span v-if="article.tag?.name"> / {{ article.tag?.name }}</span>
            </span>
          </template>
        </div>

        <!-- 标题 -->
        <h1 class="ad-title">{{ article.articleTitle }}</h1>

        <!-- 摘要 -->
        <p v-if="!$common.isEmpty(article.tips)" class="ad-summary">{{ article.tips }}</p>

        <!-- 统计与操作行 -->
        <div class="ad-stats">
          <span class="ad-stat"><el-icon><View /></el-icon>{{ article.viewCount }} 次阅读</span>
          <span class="ad-stat"><el-icon><ChatDotRound /></el-icon>{{ article.commentCount }} 条评论</span>
          <span class="ad-stat"><el-icon><User /></el-icon>{{ article.username }}</span>
          <span class="ad-stat ad-like" :class="{'ad-like-on': liked}" @click="addArticleLikeCount()">
            <el-icon><Pointer /></el-icon>{{ article.likeCount }}
          </span>
          <div class="ad-fontsize" role="group" aria-label="字号">
            <span v-for="opt in fontOptions" :key="opt.key"
                  :class="['ad-font-opt', { 'is-active': fontScale === opt.key }]"
                  @click="fontScale = opt.key">{{ opt.label }}</span>
          </div>
        </div>

        <!-- 视频 -->
        <div v-if="!$common.isEmpty(article.videoUrl)" class="ad-video">
          <videoPlayer :url="{src: $common.decrypt(article.videoUrl)}"
                       :cover="!$common.isEmpty(article.articleCover)?article.articleCover:$constant.random_image+new Date()+Math.floor(Math.random()*10)">
          </videoPlayer>
        </div>

        <!-- 正文 -->
        <div class="ad-body" :class="'fs-' + fontScale">
          <!-- 只读预览必须用 MdPreview：MdEditor 无 previewOnly 属性，会编辑器+预览双栏各渲染一遍正文 -->
          <MdPreview
            v-model="articleContentHtml"
            class="entry-content"
            :theme="uiStore.isDark ? 'dark' : 'light'"
            :editor-id="'article-editor-' + article.id"
          />
        </div>

        <!-- 订阅 -->
        <div class="ad-subscribe" v-if="!$common.isEmpty(article.tag?.name)">
          <el-icon class="ad-subscribe-icon" :class="{'ad-subscribe-on': subscribe}" @click="subscribeLabel()"><Star /></el-icon>
          <span class="ad-subscribe-text" @click="subscribeLabel()">
            {{ subscribe ? '已订阅' : '订阅' }}专栏【{{ article.tag?.name }}】
          </span>
        </div>

        <!-- 版权卡片 -->
        <div class="ad-copy-card">
          <div class="ad-copy-main">
            <div class="ad-copy-title">{{ article.articleTitle }}</div>
            <div class="ad-copy-url">{{ pageUrl }}</div>
            <div class="ad-copy-grid">
              <div><span class="ad-copy-k">作者</span><span class="ad-copy-v">{{ article.username }}</span></div>
              <div><span class="ad-copy-k">发布于</span><span class="ad-copy-v">{{ article.createTime }}</span></div>
              <div><span class="ad-copy-k">版权</span>
                <span class="ad-copy-v ad-copy-link" @click="copyrightDialogVisible = true">CC BY-NC-SA 4.0</span>
              </div>
            </div>
          </div>
          <div class="ad-copy-actions">
            <el-icon title="复制链接" @click="copyLink()"><Link /></el-icon>
            <el-icon title="版权声明" @click="copyrightDialogVisible = true"><Warning /></el-icon>
          </div>
        </div>

        <!-- 上一篇 / 下一篇 -->
        <div class="ad-prevnext" v-if="prevArticle || nextArticle">
          <div class="ad-prev" v-if="prevArticle" @click="goToArticle(prevArticle)">
            <span class="ad-pn-label"><el-icon><ArrowLeft /></el-icon> 上一篇</span>
            <span class="ad-pn-title">{{ prevArticle.articleTitle }}</span>
          </div>
          <div class="ad-spacer" v-else></div>
          <div class="ad-next" v-if="nextArticle" @click="goToArticle(nextArticle)">
            <span class="ad-pn-label">下一篇 <el-icon><ArrowRight /></el-icon></span>
            <span class="ad-pn-title">{{ nextArticle.articleTitle }}</span>
          </div>
        </div>

        <!-- 评论 -->
        <div class="ad-comment" v-if="article.commentStatus === true">
          <comment :type="'article'" :source="article.id" :userId="article.userId"></comment>
        </div>
      </main>

      <!-- 右侧栏 -->
      <aside class="ad-aside">
        <div class="ad-toc-card">
          <div class="ad-toc-head">
            <div class="ad-toc-head-text">
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M9 3a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm10 0a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm2 10a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2zM9 15a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 1 2-2z" clip-rule="evenodd"/></svg>
              <span>TABLE OF CONTENTS</span>
            </div>
            <div class="ad-toc-actions">
              <button class="ad-toc-action" type="button" title="回到顶部" @click="scrollToTop"><svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16.95 12.702L12 7.752l-4.95 4.95M12 8v12M5 4h14"/></svg></button>
              <button class="ad-toc-action" type="button" title="评论区" @click="scrollToComment"><svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 11v2m6-2v2m-2-9H7a4 4 0 0 0-4 4v12h14a4 4 0 0 0 4-4v-4M20 2l.13.378a4 4 0 0 0 2.492 2.493L23 5l-.378.13a4 4 0 0 0-2.493 2.492L20 8l-.13-.378a4 4 0 0 0-2.492-2.493L17 5l.378-.13a4 4 0 0 0 2.493-2.492z"/></svg></button>
            </div>
          </div>
          <div ref="tocElementRef" class="toc"></div>
        </div>

        <div class="ad-card" v-if="relatedArticles.length">
          <div class="ad-card-head"><el-icon><Reading /></el-icon> 延伸阅读</div>
          <div class="ad-related">
            <div class="ad-related-item" v-for="r in relatedArticles" :key="r.id" @click="goToArticle(r)">
              <el-image class="ad-related-cover" fit="cover" lazy
                        :src="!$common.isEmpty(r.articleCover)?r.articleCover:$constant.random_image+r.id">
                <template #error><div class="ad-related-fallback"></div></template>
              </el-image>
              <div class="ad-related-info">
                <div class="ad-related-title">{{ r.articleTitle }}</div>
                <div class="ad-related-meta">{{ r.category?.name }} · {{ (r.createTime || '').slice(0, 10) }}</div>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </div>

    <!-- 版权声明弹窗 -->
    <el-dialog title="版权声明"
               v-model="copyrightDialogVisible"
               width="80%"
               :append-to-body="true"
               class="article-copy"
               center>
      <div style="display: flex;align-items: center;flex-direction: column">
        <el-avatar shape="square" :size="35" :src="webInfo.avatar"></el-avatar>
        <div class="copyright-container">
          <p>
            {{ webInfo.webName }}是指运行在{{ $constant.host }}域名及相关子域名上的网站，本条款描述了{{ webInfo.webName }}的网站版权声明：
          </p>
          <ul>
            <li>{{ webInfo.webName }}提供的所有文章、展示的图片素材等内容部分来源于互联网平台，仅供学习参考。如有侵犯您的版权，请联系{{ webInfo.webName }}负责人，{{ webInfo.webName }}承诺将在一个工作日内改正。</li>
            <li>{{ webInfo.webName }}不保证网站内容的全部准确性、安全性和完整性，请您在阅读、下载及使用过程中自行确认，{{ webInfo.webName }}亦不承担上述资源对您造成的任何形式的损失或伤害。</li>
            <li>未经{{ webInfo.webName }}允许，不得盗链、盗用本站内容和资源。</li>
            <li>{{ webInfo.webName }}旨在为广大用户提供更多的信息；{{ webInfo.webName }}不保证向用户提供的外部链接的准确性和完整性，该外部链接指向的不由本站实际控制的任何网页上的内容，{{ webInfo.webName }}对其合法性亦概不负责，亦不承担任何法律责任。</li>
            <li>{{ webInfo.webName }}中的文章/视频（包括转载文章/视频）的版权仅归原作者所有，若作者有版权声明或文章从其它网站转载而附带有原所有站的版权声明者，其版权归属以附带声明为准；文章仅代表作者本人的观点，与{{ webInfo.webName }}立场无关。</li>
            <li>{{ webInfo.webName }}自行编写排版的文章均采用
              <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" style="color: #38f;text-decoration: none;">知识共享署名-非商业性使用-相同方式共享 4.0 国际许可协议</a>
            </li>
            <li>许可协议标识：
              <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">
                <img alt="知识共享许可协议" src="https://i.creativecommons.org/l/by-nc-sa/4.0/88x31.png" style="margin-top: 5px">
              </a>
            </li>
          </ul>
        </div>
      </div>
    </el-dialog>

    <!-- 密码 -->
    <el-dialog title="密码"
               :modal="false"
               v-model="showPasswordDialog"
               width="25%"
               :append-to-body="true"
               destroy-on-close
               :before-close="pwdCloseBtn"
               center>
      <div>
        <div class="password-content">{{ tips }}</div>
        <div style="margin: 20px auto">
          <el-input maxlength="30" v-model="password"></el-input>
        </div>
        <div style="display: flex;justify-content: center">
          <proButton :info="'提交'"
                     @click="submitPassword()"
                     :before="$constant.before_color_2"
                     :after="$constant.after_color_2">
          </proButton>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch, computed, nextTick, inject } from 'vue'
import { defineAsyncComponent } from 'vue'
import { useRoute } from 'vue-router'
import router from '@/router'
import { ElMessage, ElMessageBox, ElNotification, ElIcon } from 'element-plus'
import {
  ArrowLeft, ArrowRight, Calendar, Refresh, Clock, View, ChatDotRound,
  User, Pointer, Star, Link, Warning, Reading, Collection
} from '@element-plus/icons-vue'
// 导入状态管理
import { useUserStore, useWebInfoStore, useUiStore } from '@/stores'
import { MdPreview } from 'md-editor-v3'
import 'md-editor-v3/lib/preview.css'
import { behaviorApi } from '@/api/modules'

// 导入API模块
import { articleApi } from '@/api/index.js'

// 导入组件
const comment = defineAsyncComponent(() => import('../../../components/business/comment/CommentList.vue'))
const proButton = defineAsyncComponent(() => import('../../../components/base/ProButton.vue'))
const videoPlayer = defineAsyncComponent(() => import('../../../components/media/VideoPlayer.vue'))

// 导入类型
import type { CommonUtils, AppConstants } from '@/types'
import type { ArticleDetail } from '@/api/types'

// 获取注入的全局属性
const $common = inject<CommonUtils>('$common')!
const $constant = inject<AppConstants>('$constant')!

// 使用路由和状态管理
const route = useRoute()
const userStore = useUserStore()
const webInfoStore = useWebInfoStore()
const uiStore = useUiStore()

// 计算属性
const currentUser = computed(() => userStore.currentUser)
const webInfo = computed(() => webInfoStore.webInfo)

// 响应式数据
// 路由参数本身就是字符串：文章 ID 全链路按字符串传递，不得再 Number() 归一
const id = ref<string>(route.query.id as string)
const subscribe = ref<boolean>(false)
const liked = ref<boolean>(false)

// 退出登录后停留本页时，将仅登录态有意义的按钮状态复位为游客默认（订阅/点赞
// 均为进页时一次性计算，不随会话变化自动更新；后端写接口另有会话校验兜底）
watch(() => !!currentUser.value?.id, (isLoggedIn, wasLoggedIn) => {
  if (wasLoggedIn && !isLoggedIn) {
    subscribe.value = false
    liked.value = false
  }
})

const article = ref<ArticleDetail | null>(null)
const articleContentHtml = ref<string>("")
const copyrightDialogVisible = ref<boolean>(false)
const showPasswordDialog = ref<boolean>(false)
const password = ref<string>("")
const tips = ref<string>("")
// 封面地址（在 getArticle 里按文章稳定求值一次，供封面与背景光晕层共用）
const coverSrc = ref<string>("")

// 字号切换
type FontKey = 's' | 'm' | 'l' | 'xl'
const fontScale = ref<FontKey>('m')
const fontOptions: { key: FontKey; label: string }[] = [
  { key: 's', label: '小' },
  { key: 'm', label: '中' },
  { key: 'l', label: '大' },
  { key: 'xl', label: '超' },
]

// 同分类文章（用于延伸阅读与上一篇/下一篇，均来自真实接口，不造假数据）
const categoryArticles = ref<ArticleDetail[]>([])

// DOM引用
const tocElementRef = ref<HTMLElement | null>(null)
const entryContentRef = ref<HTMLElement | null>(null)

// 阅读时长（按正文字符数估算，中文约 400 字/分钟）
const readingTime = computed(() => {
  const content = article.value?.articleContent || ''
  const chars = content.replace(/[#*`>\-\!\[\]\(\)]/g, '').length
  return Math.max(1, Math.round(chars / 400))
})

// 当前页面 URL（版权卡片展示，随 id 响应式更新，避免同实例复用时陈旧）
const pageUrl = computed(() =>
  typeof window !== 'undefined' ? `${window.location.origin}/article?id=${id.value}` : ''
)

// 延伸阅读：同分类、排除当前，最多 5 篇
const relatedArticles = computed(() =>
  categoryArticles.value.filter((a) => a.id !== id.value).slice(0, 5)
)

// 上一篇 / 下一篇：在同分类列表中的相邻文章
const currentIndex = computed(() => categoryArticles.value.findIndex((a) => a.id === id.value))
const prevArticle = computed(() => (currentIndex.value > 0 ? categoryArticles.value[currentIndex.value - 1] : null))
const nextArticle = computed(() => {
  const i = currentIndex.value
  return i >= 0 && i < categoryArticles.value.length - 1 ? categoryArticles.value[i + 1] : null
})

// 生命周期钩子：组件挂载后
onMounted(() => {
  if (id.value) {
    getArticle(localStorage.getItem("article_password_" + id.value))
    if ("0" !== localStorage.getItem("showSubscribe")) {
      ElNotification({
        title: '文章订阅',
        type: 'success',
        message: '点击文章下方星星 - 订阅/取消订阅专栏（标签）',
        duration: 0,
        onClose: () => localStorage.setItem("showSubscribe", "0")
      })
    }
  }
})

// 同路由不同 query（上一篇/下一篇、延伸阅读跳转）复用实例时，需按新 id 重新加载
watch(() => route.query.id, (nv) => {
  const next = nv as string
  if (next && next !== id.value) {
    id.value = next
    getArticle(localStorage.getItem("article_password_" + next))
  }
})

// 跳转分类页
const goSort = (): void => {
  if (!article.value) return
  router.push({ path: '/sort', query: { sortId: article.value.categoryId, labelId: article.value.tagId } })
}

// 返回
const goBack = (): void => {
  if (window.history.length > 1) router.back()
  else router.push('/')
}

// 回到顶部 / 跳转评论区（目录卡片操作）
const scrollToTop = (): void => {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}
const scrollToComment = (): void => {
  const el = document.querySelector('#comment')
    || document.querySelector('.ad-comment')
    || document.querySelector('[id*=comment i]')
  if (el) el.scrollIntoView({ behavior: 'smooth' })
  else window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' })
}

// 跳转到其它文章
const goToArticle = (target: ArticleDetail): void => {
  if (!target?.id) return
  router.push({ path: '/article', query: { id: target.id } })
}

// 复制当前链接
const copyLink = async (): Promise<void> => {
  try {
    await navigator.clipboard.writeText(pageUrl.value)
    ElMessage({ message: '链接已复制', type: 'success' })
  } catch {
    ElMessage({ message: '复制失败，请手动复制', type: 'warning' })
  }
}

// 订阅/取消订阅专栏
const subscribeLabel = async (): Promise<void> => {
  if (!article.value) return
  if ($common.isEmpty(currentUser.value)) {
    ElMessage({ message: "请先登录！", type: "error" })
    return
  }
  try {
    await ElMessageBox.confirm(
      '确认' + (subscribe.value ? '取消订阅' : '订阅') + '专栏【' + article.value.tag?.name + '】？' +
      (subscribe.value ? "" : "订阅专栏后，该专栏发布新文章将通过邮件通知订阅用户。"),
      subscribe.value ? "取消订阅" : "文章订阅", {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        center: true
      })
    const res = await behaviorApi.subscribeBehavior({
      bizId: article.value.tagId,
      bizType: 1
    })
    if (!res) {
      ElMessage({ message: '操作成功', type: "success" })
    }
    subscribe.value = !subscribe.value
  } catch (error: any) {
    if (error.name !== 'CanceledError') {
      ElMessage({ message: error.message || '操作失败', type: "error" })
    } else {
      ElMessage({ type: 'info', message: '已取消!' })
    }
  }
}

// 提交密码
const submitPassword = (): void => {
  if ($common.isEmpty(password.value)) {
    ElMessage({ message: "请先输入密码！", type: "error" })
    return
  }
  getArticle(password.value)
  password.value = ""
  showPasswordDialog.value = false
}

// 获取目录
const getTocbot = () => {
  let script = document.createElement('script')
  script.type = 'text/javascript'
  script.src = $constant.tocbot
  let headElement = document.querySelector('head')
  if (headElement) {
    headElement.appendChild(script)
  }
  script.onload = function () {
    if (typeof tocbot !== 'undefined') {
      tocbot.init({
        tocSelector: '.toc',
        contentSelector: `.md-editor-preview`,
        headingSelector: 'h1, h2, h3, h4, h5',
        scrollSmooth: true,
        fixedSidebarOffset: 'auto',
        scrollSmoothOffset: -100,
        hasInnerContainers: false
      })
    }
  }
}

// 给标题加 ID
const addId = (): void => {
  if (entryContentRef.value) {
    const headings = entryContentRef.value.querySelectorAll<HTMLElement>("h1, h2, h3, h4, h5, h6")
    headings.forEach((heading, i) => {
      if (!heading.id) {
        heading.id = 'toc-' + i
      }
    })
  }
}

// 加载同分类文章（延伸阅读 / 上下篇）
const loadCategoryArticles = async (): Promise<void> => {
  if (!article.value?.categoryId) {
    categoryArticles.value = []
    return
  }
  try {
    const res = await articleApi.getArticleList({ categoryId: article.value.categoryId, pageNum: 1, pageSize: 10 })
    categoryArticles.value = res?.list || []
  } catch {
    categoryArticles.value = []
  }
}

// 获取文章详情
const getArticle = async (passwordVal?: string): Promise<void> => {
  try {
    const res = await articleApi.getArticleById(id.value)
    if (!$common.isEmpty(res)) {
      article.value = res

      // 封面地址稳定求值一次，供封面与背景光晕层共用
      coverSrc.value = !$common.isEmpty(article.value.articleCover)
        ? article.value.articleCover
        : `${$constant.random_image}${Date.now()}${Math.floor(Math.random() * 10)}`

      // 使用md-editor-v3渲染文章内容（仅预览模式）
      articleContentHtml.value = article.value.articleContent

      nextTick(() => {
        $common.imgShow(".md-editor-preview img")
        const previewElement = document.querySelector(`#article-editor-${article.value?.id}-preview`)
        if (previewElement) {
          entryContentRef.value = previewElement as HTMLElement
          highlight()
          addId()
          getTocbot()
        }
      })

      if (passwordVal) {
        localStorage.setItem("article_password_" + id.value, passwordVal)
      }
      showPasswordDialog.value = false

      // 延伸阅读 / 上下篇
      loadCategoryArticles()

      // 检查是否已订阅
      if (!currentUser.value || !currentUser.value.subscribe) {
        return
      }
      subscribe.value = JSON.parse(currentUser.value.subscribe).includes(article.value.tagId)
    }
  } catch (error: any) {
    if (error.message && error.message.startsWith("密码错误")) {
      if (!password.value) {
        ElMessage({ message: "密码错误，请重新输入！", type: "error" })
      }
      tips.value = error.message.substring(4)
      showPasswordDialog.value = true
    } else {
      ElMessage({ message: error.message || '获取文章失败', type: "error" })
    }
  }
}

// 代码高亮
const highlight = () => {
  // 此函数涉及第三方库（hljs、ClipboardJS）需要保持原样
  if (!entryContentRef.value) return

  const preElements = entryContentRef.value.querySelectorAll('pre')
  preElements.forEach((item) => {
    const preCode = item.querySelector('code')
    if (!preCode) return

    let classNameStr = preCode.className
    let classNameArr = classNameStr.split(' ')

    let lang = ''
    classNameArr.some(className => {
      if (className.indexOf('language-') > -1) {
        lang = className.substring(className.indexOf('-') + 1, className.length)
        return true
      }
    })

    let language = hljs.getLanguage(lang.toLowerCase())
    if (language === undefined) {
      let autoLanguage = hljs.highlightAuto(preCode.textContent)
      preCode.classList.remove('language-' + lang)
      lang = autoLanguage.language
      if (lang === undefined) {
        lang = 'java'
      }
      preCode.classList.add('language-' + lang)
    } else {
      lang = language.name
    }

    item.classList.add('highlight-wrap')
    item.setAttribute('autocomplete', 'off')
    item.setAttribute('autocorrect', 'off')
    item.setAttribute('autocapitalize', 'off')
    item.setAttribute('spellcheck', 'false')
    item.setAttribute('contenteditable', 'false')

    preCode.setAttribute('data-rel', lang.toUpperCase())
    preCode.classList.add(lang.toLowerCase())

    hljs.highlightBlock(preCode)
    hljs.lineNumbersBlock(preCode)
  })

  const codeBlocks = entryContentRef.value.querySelectorAll('pre code')
  codeBlocks.forEach((block, i) => {
    block.id = 'hljs-' + i
    const copyLink = document.createElement('a')
    copyLink.className = 'copy-code'
    copyLink.href = 'javascript:'
    copyLink.setAttribute('data-clipboard-target', '#hljs-' + i)
    copyLink.innerHTML = '<i class="fa fa-clipboard" aria-hidden="true"></i>'
    block.parentNode.appendChild(copyLink)
  })

  if (typeof ClipboardJS !== 'undefined') {
    new ClipboardJS('.copy-code')
  }

  const tables = entryContentRef.value.querySelectorAll('table')
  if (tables.length > 0) {
    tables.forEach(table => {
      if (!(table.parentNode as HTMLElement | null)?.classList.contains('table-wrapper')) {
        const wrapper = document.createElement('div')
        wrapper.className = 'table-wrapper'
        table.parentNode.insertBefore(wrapper, table)
        wrapper.appendChild(table)
      }
    })
  }
}

// 添加点赞数
const addArticleLikeCount = async () => {
  try {
    let loginFlag = $common.isEmpty(currentUser.value)
    await articleApi.addArticleLikeCount({
      articleId: id.value,
      userId: loginFlag ? null : currentUser.value.id,
      operation: 0
    })
    liked.value = true
    if (article.value) {
      article.value.likeCount = (article.value.likeCount || 0) + 1
    }
    ElMessage({ type: 'success', message: '点赞成功！' })
  } catch (error: any) {
    ElMessage({ message: error.message || '点赞失败', type: "error" })
  }
}

// 密码弹窗关闭按钮
const pwdCloseBtn = () => {
  router.push('/')
}
</script>

<style scoped>
.article-detail-page {
  position: relative;
  background: var(--background);
  min-height: 60vh;
}

/* 整页封面染色层：模糊放大的封面铺满顶部、向下淡出，营造 ragnote 式氛围底色 */
.ad-page-tint {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 92vh;
  background-size: 130%;
  background-position: center top;
  background-repeat: no-repeat;
  filter: blur(60px) saturate(1.3);
  opacity: var(--cover-tint-opacity, 0.28);
  /* 顶部保留透明缓冲后渐入光晕，与导航底色连续；缓冲也覆盖胶囊阈值内的轻微滚动。 */
  -webkit-mask-image: linear-gradient(to bottom, transparent 0, transparent 24px, #000 20%, #000 40%, transparent 88%);
  mask-image: linear-gradient(to bottom, transparent 0, transparent 24px, #000 20%, #000 40%, transparent 88%);
  pointer-events: none;
  z-index: 0;
}

/* 定宽居中阅读列 + 右侧栏：正文列宽度固定、不随视口伸缩（对齐 ragnote 布局几何） */
.ad-container {
  position: relative;
  z-index: 1;
  max-width: none;
  margin: 0 auto;
  padding: 24px 20px 100px;
  display: grid;
  grid-template-columns: 820px 280px;
  justify-content: center;
  gap: 28px;
  align-items: start;
}

.ad-main {
  min-width: 0;
  padding: 0 28px;
}

/* 返回（复刻 ragnote .back-nav-btn：灰色半透明胶囊 + 左侧绝对定位箭头） */
.ad-back {
  position: relative;
  display: inline-flex;
  align-items: center;
  height: 36px;
  padding: 0 14px 0 40px;
  border: none;
  border-radius: 9px;
  background: rgba(128, 128, 128, 0.09);
  color: var(--articleFontColor);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  user-select: none;
  margin-bottom: 16px;
  transition: background-color 0.2s ease;
}

.ad-back-arrow {
  position: absolute;
  left: 12px;
  top: 50%;
  transform: translateY(-50%);
}

.ad-back:hover {
  background: rgba(128, 128, 128, 0.16);
}

/* 封面 */
.ad-cover-wrap {
  position: relative;
}

/* 封面下叠一层模糊放大的同图，形成氛围光晕 */
.ad-cover-backdrop {
  position: absolute;
  left: 6%;
  right: 6%;
  top: 14px;
  height: 100%;
  background-size: cover;
  background-position: center;
  filter: blur(34px) saturate(1.25);
  opacity: 0.5;
  border-radius: 24px;
  transform: scale(1.05);
  z-index: 0;
  pointer-events: none;
}

.ad-cover {
  position: relative;
  z-index: 1;
  width: 100%;
  height: 340px;
  border-radius: 14px;
  overflow: hidden;
  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.16);
}

.ad-cover-fallback {
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, var(--themeBackground), var(--theme, #409eff));
}

/* 元信息 */
.ad-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-top: 18px;
  font-size: 13px;
  color: var(--articleGreyFontColor);
  user-select: none;
}

.ad-meta-item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.ad-meta-sep {
  color: var(--articleGreyFontColor);
}

.ad-meta-cat {
  cursor: pointer;
  transition: color 0.2s;
}

.ad-meta-cat:hover {
  color: var(--theme);
}

/* 标题 */
.ad-title {
  font-size: 30px;
  line-height: 1.35;
  font-weight: 700;
  margin: 12px 0 14px;
  color: var(--articleFontColor);
}

/* 摘要 */
.ad-summary {
  font-size: 15px;
  line-height: 1.8;
  color: var(--articleGreyFontColor);
  font-style: italic;
  padding: 12px 16px;
  border-left: 3px solid var(--theme, #409eff);
  background: var(--favoriteBg);
  border-radius: 0 8px 8px 0;
  margin: 0 0 16px;
}

/* 统计与操作 */
.ad-stats {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px;
  padding: 6px 0 18px;
  border-bottom: 1px solid var(--borderColor);
  margin-bottom: 24px;
  font-size: 13px;
  color: var(--articleGreyFontColor);
  user-select: none;
}

.ad-stat {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.ad-like {
  cursor: pointer;
  transition: color 0.2s;
}

.ad-like:hover,
.ad-like-on {
  color: var(--red, #f56c6c);
}

.ad-fontsize {
  margin-left: auto;
  display: inline-flex;
  gap: 2px;
  padding: 2px;
  border-radius: 8px;
  background: var(--favoriteBg);
}

.ad-font-opt {
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 12px;
  cursor: pointer;
  color: var(--articleGreyFontColor);
  transition: all 0.2s;
}

.ad-font-opt.is-active {
  background: var(--white, #fff);
  color: #1f1f1f;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12);
}

.ad-video {
  margin-bottom: 20px;
}

/* 正文字号 */
.ad-body {
  font-size: 16px;
}

/* 正文透明：与页面背景一致（对齐 ragnote，去掉 md-editor 预览白卡片） */
.ad-body :deep(.md-editor),
.ad-body :deep(.md-editor-preview-wrapper),
.ad-body :deep(.md-editor-preview) {
  background: transparent;
  border: none;
  box-shadow: none;
}

.ad-body :deep(.md-editor-preview-wrapper) {
  padding: 0;
}

/* 正文文字/分隔线颜色跟随主题变量，保证深色模式可读 */
.entry-content {
  --md-color: var(--articleFontColor);
  --md-hover-color: var(--articleFontColor);
  --md-bk-color: transparent;
  --md-bk-color-outstand: var(--favoriteBg);
  --md-border-color: var(--borderColor);
}

.ad-body.fs-s { font-size: 14px; }
.ad-body.fs-m { font-size: 16px; }
.ad-body.fs-l { font-size: 18px; }
.ad-body.fs-xl { font-size: 20px; }

/* 订阅 */
.ad-subscribe {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 28px 0;
  user-select: none;
}

.ad-subscribe-icon {
  font-size: 30px;
  cursor: pointer;
  color: var(--articleGreyFontColor);
  transition: all 0.4s;
}

.ad-subscribe-icon:hover {
  transform: rotate(360deg);
}

.ad-subscribe-on {
  color: #f5a623 !important;
}

.ad-subscribe-text {
  font-size: 14px;
  color: var(--articleGreyFontColor);
  cursor: pointer;
}

/* 版权卡片 */
.ad-copy-card {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  padding: 18px 20px;
  border: 1px solid var(--borderColor);
  border-radius: 12px;
  background: var(--favoriteBg);
  margin: 8px 0 28px;
}

.ad-copy-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--articleFontColor);
  margin-bottom: 6px;
}

.ad-copy-url {
  font-size: 12px;
  color: var(--articleGreyFontColor);
  word-break: break-all;
  margin-bottom: 12px;
}

.ad-copy-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 28px;
}

.ad-copy-k {
  display: block;
  font-size: 12px;
  color: var(--articleGreyFontColor);
  margin-bottom: 2px;
}

.ad-copy-v {
  display: block;
  font-size: 14px;
  color: var(--articleFontColor);
}

.ad-copy-link {
  color: var(--theme, #409eff);
  cursor: pointer;
  text-decoration: underline;
}

.ad-copy-actions {
  display: flex;
  gap: 12px;
  font-size: 20px;
  color: var(--articleGreyFontColor);
}

.ad-copy-actions .el-icon {
  cursor: pointer;
  transition: color 0.2s;
}

.ad-copy-actions .el-icon:hover {
  color: var(--theme);
}

/* 上下篇 */
.ad-prevnext {
  display: flex;
  gap: 16px;
  margin: 8px 0 32px;
}

.ad-prev,
.ad-next {
  flex: 1;
  min-width: 0;
  padding: 14px 16px;
  border: 1px solid var(--borderColor);
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.25s;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.ad-next {
  align-items: flex-end;
  text-align: right;
}

.ad-prev:hover,
.ad-next:hover {
  border-color: var(--theme);
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.06);
}

.ad-pn-label {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: var(--articleGreyFontColor);
}

.ad-pn-title {
  font-size: 14px;
  color: var(--articleFontColor);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 100%;
}

.ad-spacer {
  flex: 1;
}

.ad-comment {
  margin-top: 20px;
}

/* 右侧栏 */
.ad-aside {
  position: sticky;
  top: 96px;
  align-self: start;
  display: flex;
  flex-direction: column;
  gap: 18px;
  max-height: calc(100vh - 120px);
  overflow-y: auto;
}

.ad-card {
  border: 1px solid var(--borderColor);
  border-radius: 12px;
  padding: 16px;
  background: var(--favoriteBg);
}

.ad-card-head {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  font-weight: 600;
  color: var(--articleFontColor);
  margin-bottom: 12px;
}

/* 目录卡片：透明容器，对齐 ragnote .article-toc（无底色/边框，靠左侧引导线组织） */
.ad-toc-card {
  padding: 0;
}

.ad-toc-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
  padding: 0 2px;
}

.ad-toc-head-text {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 1px;
  text-transform: uppercase;
  color: var(--articleFontColor);
}

.ad-toc-head-text svg {
  flex-shrink: 0;
}

.ad-toc-actions {
  display: flex;
  align-items: center;
  gap: 2px;
}

.ad-toc-action {
  width: 28px;
  height: 28px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  background: transparent;
  color: var(--articleGreyFontColor);
  transition: background-color 0.2s ease, color 0.2s ease;
}

.ad-toc-action:hover {
  background: var(--navbar-hover-pill);
  color: var(--articleFontColor);
}

/* 目录列表（tocbot 渲染，:deep 穿透 scoped） */
.toc {
  position: relative;
  font-size: 15px;
}

/* 左侧引导线 */
.toc::before {
  content: "";
  position: absolute;
  left: 0;
  top: 8px;
  bottom: 8px;
  width: 3px;
  border-radius: 6px;
  background: var(--theme, #409eff);
  opacity: 0.18;
}

.toc :deep(.toc-list) {
  list-style: none;
  margin: 0;
  padding: 0;
}

.toc :deep(.toc-link) {
  position: relative;
  display: block;
  padding: 4px 12px 4px 22px;
  line-height: 1.4;
  color: var(--articleGreyFontColor);
  text-decoration: none;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  transition: color 0.2s ease;
}

.toc :deep(.toc-list .toc-list .toc-link) {
  padding-left: 38px;
}

.toc :deep(.toc-list .toc-list .toc-list .toc-link) {
  padding-left: 52px;
}

.toc :deep(.toc-link:hover) {
  color: var(--articleFontColor);
}

.toc :deep(.is-active-link) {
  color: var(--theme, #409eff);
  font-weight: 500;
}

/* 选中项在引导线上的主题色标记 */
.toc :deep(.is-active-link::before) {
  content: "";
  position: absolute;
  left: 0;
  top: 4px;
  bottom: 4px;
  width: 3px;
  border-radius: 6px;
  background: var(--theme, #409eff);
}

/* 延伸阅读 */
.ad-related {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.ad-related-item {
  display: flex;
  gap: 10px;
  cursor: pointer;
}

.ad-related-cover {
  width: 84px;
  height: 56px;
  border-radius: 8px;
  overflow: hidden;
  flex-shrink: 0;
}

.ad-related-fallback {
  width: 100%;
  height: 100%;
  background: rgba(128, 128, 128, 0.22);
}

.ad-related-info {
  min-width: 0;
}

.ad-related-title {
  font-size: 13px;
  color: var(--articleFontColor);
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.ad-related-meta {
  font-size: 12px;
  color: var(--articleGreyFontColor);
  margin-top: 4px;
}

.ad-related-item:hover .ad-related-title {
  color: var(--theme);
}

/* 密码/版权（沿用原类名） */
.password-content {
  font-size: 13px;
  color: var(--maxGreyFont);
  line-height: 1.5;
}

.copyright-container {
  color: var(--black);
  line-height: 2.5;
  padding: 0 30px 10px;
  font-size: 16px;
}

/* 响应式：≤1180px 收起为单列，侧栏堆叠到正文下方 */
@media screen and (max-width: 1180px) {
  .ad-container {
    grid-template-columns: minmax(0, 1fr);
  }

  .ad-aside {
    position: static;
    max-height: none;
    overflow: visible;
    margin-top: 8px;
  }
}

@media screen and (max-width: 960px) {
  .ad-main {
    padding: 0 8px;
  }

  .ad-title {
    font-size: 24px;
  }

  .ad-cover {
    height: 200px;
  }

  .ad-prevnext {
    flex-direction: column;
  }

  .ad-next {
    align-items: flex-start;
    text-align: left;
  }
}
</style>
