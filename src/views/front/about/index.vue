<template>
  <div class="about-page my-animation-hideToShow">
    <div class="about-container">
      <!-- 页头：返回胶囊 + 左对齐大标题（对齐 ragnote /projects） -->
      <div class="about-header">
        <button ref="backRef" class="back-btn" type="button" @click="goBack">
          <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.4" d="M15 5l-7 7 7 7"/></svg>
          Back
        </button>
        <h1 class="about-title">Projects</h1>
      </div>

      <!-- 正文主列：与右侧 TOC 并排，TOC 不再挤占正文末尾空间 -->
      <div ref="mainRef" class="about-main">
        <!-- GitHub 贡献热力图 -->
        <contrib-heatmap />

        <!-- 说明文案 + 赞赏按钮 -->
        <div class="about-info">
          <div class="about-info-text">
            <p>这里整理了我的项目和学习记录。点击卡片可以查看详情。</p>
            <p>有想法或建议，欢迎在下方留言。</p>
          </div>
          <div v-if="sponsorshipReady" class="about-info-action">
            <button ref="sponsorButtonRef" class="sponsor-btn" type="button" @click="scrollTo('sponsorship')">
              <el-icon><Coin /></el-icon>
              赞赏我的工作
            </button>
          </div>
        </div>

        <!-- 项目列表：Programs -->
        <section ref="programsRef" id="about-sections" class="about-section" tabindex="-1" aria-label="Programs">
          <project-group
            title="Programs"
            :fallback="{ id: 'home', title: webInfoStore.webInfo?.webName || '个人博客', url: '/', introduction: '浏览本站的文章和随笔。' }"
          />
        </section>

        <!-- 项目列表：Learnings -->
        <section ref="learningsRef" class="about-section" tabindex="-1" aria-label="Learnings">
          <project-group
            title="Learnings"
            :fallback="{ id: 'archive', title: '文章归档', url: '/timeline', introduction: '按时间回顾已发布的文章。' }"
          />
        </section>

        <!-- 用同一个 img 加载和展示，图片就绪前不开放跳转。 -->
        <section v-if="sponsorshipImg" v-show="sponsorshipReady" ref="sponsorshipRef" class="about-section sponsorship-section shadow-box"
                 tabindex="-1" aria-label="Sponsorship">
          <h2 class="section-title">Sponsorship</h2>
          <div class="sponsorship-wrap">
            <img
              :src="sponsorshipImg"
              @load="sponsorshipReady = true"
              @error="hideSponsorship"
              alt="赞赏码"
              class="sponsorship-img"
            />
            <p class="sponsorship-tip">感谢支持，请备注您的昵称以便联系~</p>
          </div>
        </section>

        <!-- Guest Book（留言区，复用全站留言 API） -->
        <section ref="guestBookRef" class="about-section" tabindex="-1" aria-label="Guest Book">
          <h2 class="section-title">Guest Book</h2>
          <guest-book />
        </section>
      </div>
    </div>

    <!-- 右侧 TOC（桌面端）：卡片式头部 + 条目整块高亮（对齐 ragnote） -->
    <div class="about-toc-rail" v-if="!mobile">
      <nav class="about-toc" aria-label="关于页目录">
        <div class="toc-head">
          <div class="toc-head-text">
            <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M9 3a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm10 0a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm2 10a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2zM9 15a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 1 2-2z" clip-rule="evenodd"/></svg>
            <span>TABLE OF CONTENTS</span>
          </div>
          <div class="toc-actions">
            <button class="toc-action" type="button" title="回到顶部" @click="scrollToTop">
              <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16.95 12.702L12 7.752l-4.95 4.95M12 8v12M5 4h14"/></svg>
            </button>
            <button class="toc-action" type="button" title="打开当前节" @click="openActiveSection">
              <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 5h6v6M19 5l-8 8M18 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5"/></svg>
            </button>
          </div>
        </div>
        <ul class="toc-list">
          <li v-for="item in tocItems" :key="item.id">
            <button
              type="button"
              class="toc-item"
              :class="{ 'toc-active': activeSection === item.id }"
              :aria-current="activeSection === item.id ? 'location' : undefined"
              @click="scrollTo(item.id)"
            >
              {{ item.label }}
            </button>
          </li>
        </ul>
      </nav>
    </div>
    <!-- 页脚由 FrontLayout 全局渲染，此处不再重复引入，避免双页脚与背景图叠层异常 -->
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, defineAsyncComponent, watch } from 'vue'
import { useRouter } from 'vue-router'
import { Coin } from '@element-plus/icons-vue'
import { useScrollStore, useUiStore, useWebInfoStore } from '@/stores'
import { createProjectPager } from '@/api/modules/about'

// 异步导入组件
const contribHeatmap = defineAsyncComponent(() => import('@/components/business/about/ContribHeatmap.vue'))
const projectGroup = defineAsyncComponent(() => import('@/components/business/about/ProjectGroup.vue'))
const guestBook = defineAsyncComponent(() => import('@/components/business/about/GuestBook.vue'))

// stores
const router = useRouter()
const uiStore = useUiStore()
const scrollStore = useScrollStore()
const webInfoStore = useWebInfoStore()
const mobile = computed(() => uiStore.mobile)

// ===== 数据获取 =====
const sponsorshipImg = ref('')
const sponsorshipReady = ref(false)

// TOC refs
const mainRef = ref<HTMLElement | null>(null)
const backRef = ref<HTMLButtonElement | null>(null)
const sponsorButtonRef = ref<HTMLButtonElement | null>(null)
const programsRef = ref<HTMLElement | null>(null)
const learningsRef = ref<HTMLElement | null>(null)
const sponsorshipRef = ref<HTMLElement | null>(null)
const guestBookRef = ref<HTMLElement | null>(null)

const activeSection = ref('programs')

const tocItems = computed(() => [
  { id: 'programs', label: 'Programs', el: programsRef.value },
  { id: 'learnings', label: 'Learnings', el: learningsRef.value },
  { id: 'sponsorship', label: 'Sponsorship', el: sponsorshipReady.value ? sponsorshipRef.value : null },
  { id: 'guestbook', label: 'Guest Book', el: guestBookRef.value },
].filter(item => item.el))

async function loadSponsorship() {
  try {
    const { list } = await createProjectPager('sponsorship').load()
    sponsorshipImg.value = list[0]?.url ?? ''
  } catch {
    // 未启用或不可用时同时隐藏赞赏入口和目录项，不影响项目或留言。
    sponsorshipImg.value = ''
  }
}

function hideSponsorship() {
  // 只移交即将消失的焦点。当前图片失效时不自动换成旧收款码。
  if (document.activeElement === sponsorshipRef.value) guestBookRef.value?.focus({ preventScroll: true })
  if (document.activeElement === sponsorButtonRef.value) programsRef.value?.focus({ preventScroll: true })
  sponsorshipReady.value = false
  sponsorshipImg.value = ''
}

// ===== TOC 滚动 =====
const sectionOffset = 80
let bottomTarget: string | undefined

function scrollBehavior(): ScrollBehavior {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
}

function scrollTo(id: string): void {
  const el = tocItems.value.find(item => item.id === id)?.el
  if (!el) return
  bottomTarget = id
  el.focus({ preventScroll: true })
  el.scrollIntoView({ behavior: scrollBehavior(), block: 'start' })
  // 多个目标共用页底时不会产生新的滚动事件。
  syncActiveSection()
}

// ===== 页头/TOC 操作（对齐 ragnote） =====
function goBack(): void {
  if (window.history.length > 1) router.back()
  else router.push('/')
}

function scrollToTop(): void {
  bottomTarget = undefined
  backRef.value?.focus({ preventScroll: true })
  window.scrollTo({ top: 0, behavior: scrollBehavior() })
}

function openActiveSection(): void {
  scrollTo(activeSection.value)
}

function syncActiveSection(): void {
  if (mobile.value) return
  const { scrollY, innerHeight } = scrollStore
  if (scrollY <= 0) {
    activeSection.value = 'programs'
    return
  }
  const atBottom = scrollY + innerHeight >= document.documentElement.scrollHeight - 1
  let current = 'programs'
  for (const { id, el } of tocItems.value) {
    if (!el) continue
    const top = el.getBoundingClientRect().top
    // 以标题越过跳转位置为准，允许滚动坐标取整产生 1px 偏差。
    if (!atBottom && top > sectionOffset + 1) break
    current = id
    // 短页面的多个目标可能都只能滚到页底。保留主动选择，手动到底则选最后一节。
    if (atBottom && id === bottomTarget && top >= sectionOffset - 1) break
  }
  activeSection.value = current
}

// ===== 生命周期 =====
let resizeObserver: ResizeObserver | undefined
onMounted(() => {
  if (mainRef.value && typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(syncActiveSection)
    resizeObserver.observe(mainRef.value)
  }
  void loadSponsorship()
})
watch([() => scrollStore.scrollY, () => scrollStore.innerHeight, mobile, tocItems], ([y], [prevY]) => {
  if (y < prevY) bottomTarget = undefined
  syncActiveSection()
}, { flush: 'post' })

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
})
</script>

<style scoped>
.about-page {
  position: relative; /* 作为 TOC 定位导轨的基准 */
  min-height: 100vh;
  background: var(--background);
}

.about-container {
  position: relative;
  max-width: 960px;
  margin: 0 auto;
  padding: 20px;
}

/* 正文主列：收窄给右侧 TOC 让位（对齐文章页正文/侧栏比例） */
.about-main {
  width: 72%;
}

/* 页头：左对齐，Back 胶囊 + 大标题（对齐 ragnote） */
.about-header {
  margin-bottom: 24px;
  padding-top: 8px;
}

.back-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: none;
  background: var(--maxMaxLightGray, #f0f0f0);
  color: var(--fontColor);
  border-radius: 10px;
  padding: 8px 16px;
  font-size: 14px;
  cursor: pointer;
  transition: background-color 0.2s;
}

.back-btn:hover {
  background: var(--lightGray, #e4e4e4);
}

.about-title {
  font-size: 34px;
  font-weight: 600;
  margin: 22px 0 0;
}

/* 说明文案区：无底色行式布局，文案与按钮垂直居中（对齐 ragnote） */
.about-info {
  display: flex;
  align-items: center;
  gap: 20px;
  margin: 28px 0;
  padding: 0;
  background: transparent;
  border-radius: 0;
}

.about-info-text {
  flex: 1;
  font-size: 14px;
  line-height: 1.8;
  color: var(--fontColor);
}

.about-info-text p {
  margin: 0 0 4px;
}

.sponsor-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: none;
  background: var(--maxMaxLightGray, #f0f0f0);
  color: var(--fontColor);
  border-radius: 10px;
  padding: 9px 16px;
  font-size: 14px;
  cursor: pointer;
  transition: background-color 0.2s, color 0.2s;
  flex-shrink: 0;
}

.sponsor-btn:hover {
  background: var(--lightGray, #e4e4e4);
  color: var(--themeBackground);
}

/* 通用 section 标题 */
.section-title {
  font-size: 28px;
  font-weight: 600;
  margin-bottom: 10px;
  letter-spacing: 1px;
  color: var(--fontColor);
}

.about-section {
  margin: 40px 0;
  scroll-margin-top: calc(v-bind(sectionOffset) * 1px);
}

/* 赞赏区 */
.sponsorship-section {
  background: var(--card-bg);
  border-radius: 10px;
  padding: 24px;
  text-align: center;
}

.sponsorship-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

.sponsorship-img {
  box-sizing: border-box;
  width: min(216px, 100%);
  height: auto;
  max-height: min(420px, 60vh);
  object-fit: contain;
  padding: 8px;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.sponsorship-tip {
  font-size: 13px;
  color: var(--articleGreyFontColor);
}

/* 右侧 TOC：外层导轨绝对定位在页面右侧空白区，内层 sticky 跟随滚动 */
.about-toc-rail {
  position: absolute;
  top: 120px;
  right: max(24px, calc((100vw - 1460px) / 2));
  bottom: 0;
  width: 280px;
  pointer-events: none; /* 导轨空白区不挡点击，仅 TOC 卡片可交互 */
}

.about-toc {
  position: sticky;
  top: 100px;
  padding: 16px;
  background: var(--card-bg);
  border-radius: 12px;
  font-size: 14px;
  pointer-events: auto;
}

/* 卡片式头部：图标 + 大写标题 + 操作按钮（对齐文章页 ad-toc-head） */
.toc-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  margin-bottom: 12px;
  padding: 0 2px;
}

.toc-head-text {
  display: flex;
  align-items: center;
  min-width: 0;
  gap: 7px;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.5px;
  text-transform: uppercase;
  color: var(--articleFontColor, var(--fontColor));
}

.toc-head-text svg {
  flex-shrink: 0;
}

.toc-actions {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 2px;
}

.toc-action {
  width: 26px;
  height: 26px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  background: transparent;
  color: var(--articleGreyFontColor, var(--greyFont));
  transition: background-color 0.2s ease, color 0.2s ease;
}

.toc-action:hover {
  background: var(--maxMaxLightGray, #f0f0f0);
  color: var(--fontColor);
}

.toc-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

/* 条目整块高亮 + 左侧色条（对齐 ragnote） */
.toc-item {
  display: block;
  width: 100%;
  text-align: left;
  font: inherit;
  background: transparent;
  border: none;
  padding: 8px 12px;
  border-left: 3px solid transparent;
  border-radius: 6px;
  color: var(--articleGreyFontColor);
  cursor: pointer;
  transition: background-color 0.2s, color 0.2s;
}

.toc-item:hover {
  color: var(--fontColor);
  background: var(--maxMaxLightGray);
}

.toc-item.toc-active {
  background: color-mix(in srgb, var(--primary-blue) 12%, transparent);
  border-left-color: var(--primary-blue);
  color: var(--articleFontColor);
  font-weight: 600;
}

.toc-item:focus-visible, .toc-action:focus-visible,
.back-btn:focus-visible, .sponsor-btn:focus-visible {
  outline: 2px solid var(--articleFontColor);
  outline-offset: 2px;
}

.about-section:focus-visible { outline: none; }
.about-section:focus-visible :deep(h2) {
  text-decoration: underline var(--primary-blue) 3px;
  text-underline-offset: 0.2em;
}

@media (prefers-reduced-motion: reduce) {
  .about-page { animation: none; }
  .toc-item, .toc-action, .back-btn, .sponsor-btn { transition: none; }
}

/* 响应式：窄屏（含隐藏 TOC 时）正文恢复满宽；断点保证 TOC 可见时不与正文重叠 */
@media (max-width: 1480px) {
  .about-toc-rail {
    display: none;
  }

  .about-main {
    width: 100%;
  }
}

@media (max-width: 700px) {
  .about-info {
    flex-direction: column;
  }
}
</style>
