<template>
  <div class="about-page my-animation-slide-bottom">
    <div class="about-container">
      <!-- 页头：返回胶囊 + 左对齐大标题（对齐 ragnote /projects） -->
      <div class="about-header">
        <button class="back-btn" type="button" @click="goBack">
          <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.4" d="M15 5l-7 7 7 7"/></svg>
          Back
        </button>
        <h1 class="about-title">Projects</h1>
      </div>

      <!-- 正文主列：与右侧 TOC 并排，TOC 不再挤占正文末尾空间 -->
      <div class="about-main">
        <!-- GitHub 贡献热力图 -->
        <contrib-heatmap />

        <!-- 说明文案 + 赞赏按钮 -->
      <div class="about-info my-animation-slide-bottom">
        <div class="about-info-text">
          <p>如果你对某个项目方向感兴趣，可以从这里进入源码、站内页面或相关记录。</p>
          <p>如果你认为某个项目有用或有趣并愿意合作，可以赞赏以支持我的工作，或联系讨论。</p>
        </div>
        <div class="about-info-action">
          <button class="sponsor-btn" @click="scrollTo('sponsorship')">
            <el-icon><Coin /></el-icon>
            赞赏我的工作
          </button>
        </div>
      </div>

      <!-- 项目列表：Programs -->
      <div ref="programsRef" class="about-section" :id="'about-sections'">
        <project-group
          title="Programs"
          corner-icon="branch"
          :items="programsList"
          empty-text="暂无 Programs 数据"
        />
      </div>

      <!-- 项目列表：Learnings -->
      <div ref="learningsRef" class="about-section">
        <project-group
          title="Learnings"
          :items="learningsList"
          empty-text="暂无 Learnings 数据"
        />
      </div>

      <!-- 赞赏区（内嵌，仅在获取到赞赏码图片时显示） -->
      <div v-if="!sponsorshipEmpty" ref="sponsorshipRef" class="about-section sponsorship-section shadow-box">
        <h2 class="section-title">Sponsorship</h2>
        <div class="sponsorship-wrap">
          <img
            v-if="sponsorshipImg"
            :src="sponsorshipImg"
            alt="赞赏码"
            class="sponsorship-img"
          />
          <p class="sponsorship-tip">感谢支持，请备注您的昵称以便联系~</p>
        </div>
      </div>

      <!-- Guest Book（留言区，复用全站留言 API） -->
      <div ref="guestBookRef" class="about-section">
        <h2 class="section-title">Guest Book</h2>
        <guest-book />
      </div>
      </div>
    </div>

    <!-- 右侧 TOC（桌面端）：卡片式头部 + 条目整块高亮（对齐 ragnote） -->
    <div class="about-toc-rail" v-if="!mobile">
      <aside class="about-toc">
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
          <li
            v-for="item in tocItems"
            :key="item.id"
            class="toc-item"
            :class="{ 'toc-active': activeSection === item.id }"
            @click="scrollTo(item.id)"
          >
            {{ item.label }}
          </li>
        </ul>
      </aside>
    </div>
    <!-- 页脚由 FrontLayout 全局渲染，此处不再重复引入，避免双页脚与背景图叠层异常 -->
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, defineAsyncComponent } from 'vue'
import type { Ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Coin } from '@element-plus/icons-vue'
import { useUiStore } from '@/stores'

// 异步导入组件
const contribHeatmap = defineAsyncComponent(() => import('@/components/business/about/ContribHeatmap.vue'))
const projectGroup = defineAsyncComponent(() => import('@/components/business/about/ProjectGroup.vue'))
const guestBook = defineAsyncComponent(() => import('@/components/business/about/GuestBook.vue'))

// stores
const router = useRouter()
const uiStore = useUiStore()
const mobile = computed(() => uiStore.mobile)

// ===== 数据获取 =====
const programsList = ref<any[]>([])
const learningsList = ref<any[]>([])
const sponsorshipEmpty = ref(true)
const sponsorshipImg = ref('')

// TOC refs
const programsRef = ref<HTMLElement | null>(null)
const learningsRef = ref<HTMLElement | null>(null)
const sponsorshipRef = ref<HTMLElement | null>(null)
const guestBookRef = ref<HTMLElement | null>(null)

const activeSection = ref('programs')

const tocItems = computed(() => {
  const items: { id: string; label: string }[] = [
    { id: 'programs', label: 'Programs' },
    { id: 'learnings', label: 'Learnings' },
  ]
  if (!sponsorshipEmpty.value) {
    items.push({ id: 'sponsorship', label: 'Sponsorship' })
  }
  items.push({ id: 'guestbook', label: 'Guest Book' })
  return items
})

// ===== 赞赏码图片（从资源路径 API 获取，classify = 'sponsorship'）=====
// 端点 /webInfo/listResourcePath 当前 404（后端接口路径已变更），切换为 resAgg 端点
async function loadSponsorship(): Promise<void> {
  try {
    const { getAboutProjects } = await import('@/api/modules/about')
    const res: any = await getAboutProjects('sponsorship')
    const record = res?.list?.[0]
    if (record?.url) {
      sponsorshipImg.value = record.url
      sponsorshipEmpty.value = false
    }
  } catch (e) {
    console.error('[sponsorship] load failed', e)
  }
}

// ===== 项目列表 =====
async function loadProjects(): Promise<void> {
  try {
    const { getAboutProjects } = await import('@/api/modules/about')
    const programs: any = await getAboutProjects('Programs')
    programsList.value = programs?.list ?? []
    const learnings: any = await getAboutProjects('Learnings')
    learningsList.value = learnings?.list ?? []
  } catch (e: any) {
    ElMessage.error(e?.message || '获取项目列表失败')
  }
}

// ===== TOC 滚动 =====
function scrollTo(id: string): void {
  const map: Record<string, Ref<HTMLElement | null>> = {
    programs: programsRef,
    learnings: learningsRef,
    sponsorship: sponsorshipRef,
    guestbook: guestBookRef,
  }
  const el = map[id]?.value
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  activeSection.value = id
}

// ===== 页头/TOC 操作（对齐 ragnote） =====
function goBack(): void {
  if (window.history.length > 1) router.back()
  else router.push('/')
}

function scrollToTop(): void {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function openActiveSection(): void {
  scrollTo(activeSection.value)
}

let scrollObserver: IntersectionObserver | null = null

function setupTocObserver(): void {
  if (mobile.value || !('IntersectionObserver' in window)) return
  const sections: { el: HTMLElement | null; id: string }[] = [
    { el: programsRef.value, id: 'programs' },
    { el: learningsRef.value, id: 'learnings' },
    ...(sponsorshipEmpty.value ? [] : [{ el: sponsorshipRef.value, id: 'sponsorship' }]),
    { el: guestBookRef.value, id: 'guestbook' },
  ]
  scrollObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const match = sections.find(s => s.el === entry.target)
        if (match) activeSection.value = match.id
      }
    })
  }, { threshold: [0.2] })
  sections.forEach(s => { if (s.el) scrollObserver!.observe(s.el) })
}

// ===== 生命周期 =====
onMounted(async () => {
  await loadProjects()
  loadSponsorship()
  setTimeout(setupTocObserver, 300)
})

onBeforeUnmount(() => {
  scrollObserver?.disconnect()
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
  scroll-margin-top: 80px;
}

/* 赞赏区 */
.sponsorship-section {
  background: var(--white);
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
  width: 200px;
  height: auto;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.sponsorship-tip {
  font-size: 13px;
  color: var(--greyFont);
}

/* 右侧 TOC：外层导轨绝对定位在页面右侧空白区，内层 sticky 跟随滚动 */
.about-toc-rail {
  position: absolute;
  top: 120px;
  right: max(24px, calc((100vw - 1460px) / 2));
  bottom: 0;
  width: 250px;
  pointer-events: none; /* 导轨空白区不挡点击，仅 TOC 卡片可交互 */
}

.about-toc {
  position: sticky;
  top: 100px;
  padding: 16px;
  background: var(--white);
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
  gap: 7px;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.5px;
  text-transform: uppercase;
  white-space: nowrap;
  color: var(--articleFontColor, var(--fontColor));
}

.toc-head-text svg {
  flex-shrink: 0;
}

.toc-actions {
  display: flex;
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
  padding: 8px 12px;
  border-left: 3px solid transparent;
  border-radius: 6px;
  color: var(--greyFont);
  cursor: pointer;
  transition: background-color 0.2s, color 0.2s;
}

.toc-item:hover {
  color: var(--themeBackground);
}

.toc-active {
  background: rgba(59, 130, 246, 0.1);
  border-left-color: #3b82f6;
  color: #3b82f6;
  font-weight: 500;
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
