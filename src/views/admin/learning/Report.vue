<template>
  <div class="page-container learning-report">
    <section class="report-card">
      <header class="report-heading">
        <div>
          <p class="report-eyebrow">LEARNING · REPORT</p>
          <h1>学习报表</h1>
          <p>数据来自墨墨同步快照的每日汇总（北京时间）。没有记录不代表未学习；累计指标为该账号全历史。</p>
        </div>
        <router-link to="/admin/learning/sync">去同步词表 →</router-link>
      </header>

      <div class="report-filters">
        <el-select v-model="accountId" placeholder="选择账号" :disabled="loading || accounts.length === 0" style="width: 220px" @change="load">
          <el-option v-for="a in accounts" :key="a.id" :label="a.name" :value="a.id" />
        </el-select>
        <el-radio-group v-model="days" :disabled="loading" @change="load">
          <el-radio-button :value="30">近 30 天</el-radio-button>
          <el-radio-button :value="90">近 90 天</el-radio-button>
        </el-radio-group>
      </div>

      <el-alert v-if="error" :title="error" type="error" :closable="false" show-icon class="report-alert" />
      <div v-if="loading && !report" class="report-empty" role="status">正在读取学习报表…</div>
      <div v-else-if="!loading && accounts.length === 0" class="report-empty">
        <h2>还没有墨墨账号</h2>
        <p>新增并激活账号、完成首次同步后，这里会展示学习趋势。</p>
        <router-link to="/admin/learning/accounts">前往账号管理</router-link>
      </div>

      <template v-if="report && report.accountId">
        <dl class="report-kpis">
          <div><dt>累计学习天数</dt><dd>{{ report.kpi?.totalStudyDays ?? 0 }}</dd></div>
          <div><dt>当前连续天数</dt><dd>{{ report.kpi?.currentStreak ?? 0 }}</dd></div>
          <div><dt>累计完成词数</dt><dd>{{ report.kpi?.totalFinished ?? 0 }}</dd></div>
          <div><dt>累计学习时长</dt><dd>{{ formatStudyTime(report.kpi?.totalStudyTimeMs) }}</dd></div>
        </dl>
        <p class="report-period">近 {{ report.days ?? days }} 天：完成 {{ report.kpi?.periodFinished ?? 0 }} 词 · 学习 {{ report.kpi?.periodActiveDays ?? 0 }} 天</p>

        <LearningHeatmap :points="report.heatmap ?? []" />

        <div class="report-trend-heading">
          <h2>每日完成 vs 计划</h2>
          <span class="trend-legend"><i class="dot-finished"></i>完成 <i class="dot-total"></i>计划</span>
        </div>
        <p v-if="!hasAnyData" class="report-empty report-empty--compact">该账号还没有可统计的同步记录；没有记录不代表未学习，请先同步。</p>
        <svg v-else class="trend-svg" viewBox="0 0 600 200" preserveAspectRatio="none" role="img" aria-label="每日完成与计划词数趋势">
          <polyline v-for="(seg, i) in finishedSegments" :key="'f' + i" :points="seg" class="line-finished" />
          <polyline v-for="(seg, i) in totalSegments" :key="'t' + i" :points="seg" class="line-total" />
        </svg>
        <p class="trend-axis"><span>{{ trend[0]?.studyDate }}</span><span>{{ trend[trend.length - 1]?.studyDate }}</span></p>
        <LearningReview v-if="reviewAccountId" :account-id="reviewAccountId" />
      </template>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { learningAdminApi } from '@/api/modules/learning'
import type { LearningAccountVO, LearningReportVO } from '@/api/modules/learning'
import { formatStudyTime } from '@/composables/useLearningContext'
import { trendSegments } from './reportUtils'
import LearningHeatmap from './LearningHeatmap.vue'
import LearningReview from './LearningReview.vue'

const accounts = ref<LearningAccountVO[]>([])
const accountId = ref<string>()
const days = ref<30 | 90>(30)
const report = ref<LearningReportVO>()
const loading = ref(false)
const error = ref('')

// 生成类型字段全可选，边界处归一化为纯函数要求的必填形状
const trend = computed(() => (report.value?.trend ?? []).map(p => ({
  studyDate: p.studyDate ?? '', hasData: p.hasData ?? false, finished: p.finished ?? 0, total: p.total ?? 0,
})))
const hasAnyData = computed(() => trend.value.some(p => p.hasData))
const yMax = computed(() => Math.max(1, ...trend.value.map(p => Math.max(p.finished, p.total))))
function toPoints(field: 'finished' | 'total'): string[] {
  const points = trend.value
  const n = points.length
  return trendSegments(points).map(seg => seg.map(i => {
    const x = n > 1 ? (i / (n - 1)) * 600 : 300
    const y = 200 - (points[i][field] / yMax.value) * 190 - 5
    return `${x.toFixed(1)},${y.toFixed(1)}`
  }).join(' '))
}
const finishedSegments = computed(() => toPoints('finished'))
const totalSegments = computed(() => toPoints('total'))
// 账号列表失败时 getReport 缺省走激活账号，复习区跟随 report.accountId 兜底
const reviewAccountId = computed(() => accountId.value ?? report.value?.accountId)

async function load() {
  loading.value = true; error.value = ''
  try {
    report.value = await learningAdminApi.getReport({ accountId: accountId.value, days: String(days.value) })
  } catch (e) {
    error.value = e instanceof Error ? e.message : '学习报表读取失败，请稍后重试'
  } finally { loading.value = false }
}
onMounted(async () => {
  try {
    accounts.value = await learningAdminApi.listAccounts()
    accountId.value = accounts.value.find(a => a.active)?.id ?? accounts.value[0]?.id
  } catch { /* 账号列表失败不阻塞报表：getReport 缺省走当前激活账号 */ }
  await load()
})
</script>

<style scoped>
.page-container { color: var(--admin-text); padding-bottom: 24px; }
.report-card { padding: 24px; border: 1px solid var(--admin-border); border-radius: 12px; background: var(--admin-card); box-shadow: 0 1px 4px rgba(0, 0, 0, .06); }
.report-heading { display: flex; justify-content: space-between; align-items: flex-start; gap: 20px; padding-bottom: 20px; border-bottom: 1px solid var(--admin-border); }
.report-heading h1 { margin: 0 0 8px; font-size: 22px; }
.report-heading p { margin: 0; color: var(--admin-text-secondary); font-size: 13px; line-height: 1.7; }
.report-eyebrow { margin-bottom: 8px; color: var(--admin-accent); font-size: 11px; font-weight: 600; letter-spacing: .14em; }
.report-heading a { color: var(--admin-accent); font-size: 13px; text-decoration: none; white-space: nowrap; }
.report-filters { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; padding: 18px 0 4px; }
.report-alert { margin-top: 14px; }
.report-kpis { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; margin: 18px 0 6px; }
.report-kpis div { padding: 16px; border: 1px solid var(--admin-border); border-radius: 10px; background: var(--admin-subtle); }
.report-kpis dt { margin-bottom: 9px; color: var(--admin-text-secondary); font-size: 12px; }
.report-kpis dd { margin: 0; font-size: 21px; font-variant-numeric: tabular-nums; }
.report-period { margin: 0; color: var(--admin-text-muted); font-size: 12px; }
.report-trend-heading { display: flex; justify-content: space-between; align-items: center; margin-top: 22px; }
.report-trend-heading h2 { margin: 0; font-size: 17px; }
.trend-legend { display: flex; align-items: center; gap: 6px; color: var(--admin-text-secondary); font-size: 12px; }
.trend-legend i { width: 10px; height: 10px; border-radius: 2px; display: inline-block; margin-left: 8px; }
.dot-finished { background: var(--admin-accent); }
.dot-total { background: var(--admin-text-muted); }
.trend-svg { width: 100%; height: 200px; margin-top: 12px; }
.trend-svg polyline { fill: none; stroke-width: 2; vector-effect: non-scaling-stroke; }
.line-finished { stroke: var(--admin-accent); }
.line-total { stroke: var(--admin-text-muted); stroke-dasharray: 4 3; }
.trend-axis { display: flex; justify-content: space-between; margin: 4px 0 0; color: var(--admin-text-muted); font-size: 11px; }
.report-empty { padding: 44px 20px; text-align: center; color: var(--admin-text-secondary); }
.report-empty h2 { margin: 0 0 10px; color: var(--admin-text); font-size: 18px; }
.report-empty p { max-width: 640px; margin: 0 auto 16px; font-size: 13px; line-height: 1.8; }
.report-empty a { color: var(--admin-accent); }
.report-empty--compact { padding: 28px 16px; border: 1px dashed var(--admin-border); border-radius: 10px; }
@media (max-width: 768px) {
  .report-card { padding: 18px; }
  .report-heading { flex-direction: column; }
  .report-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
</style>