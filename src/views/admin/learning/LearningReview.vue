<template>
  <section class="review-section">
    <div class="review-heading">
      <h2>复习前瞻</h2>
      <div class="review-meta">
        <span v-if="review && !review.cacheMissing && review.fetchedAt" class="review-fetched">
          数据时间 {{ formatTime(review.fetchedAt) }} · {{ review.fromCache ? '缓存' : '刚刚刷新' }}
        </span>
        <el-button type="primary" size="small" :loading="refreshing" :disabled="loading || refreshing" @click="load(true)">
          {{ refreshing ? '刷新中（约 1 分钟）…' : '刷新' }}
        </el-button>
      </div>
    </div>
    <p class="review-note">前瞻数据来自墨墨词级记录（上游缓存 30 分钟），与上方本地每日统计互不替代。</p>

    <el-alert v-if="error" :title="error" type="error" :closable="false" show-icon class="review-alert">
      <el-button size="small" @click="load(false)">重试</el-button>
    </el-alert>
    <div v-if="loading && !review" class="review-empty" role="status">正在读取复习数据…</div>
    <div v-else-if="refreshing" class="review-empty" role="status">
      正在从墨墨拉取全量词记录，受上游限流约需 1 分钟，请勿关闭页面…
    </div>
    <div v-else-if="review?.cacheMissing" class="review-empty review-empty--compact">
      <p>尚未加载复习数据，点击"刷新"获取（受上游限流约需 1 分钟）。</p>
    </div>
    <template v-else-if="review && !review.cacheMissing">
      <el-alert v-if="review.limited" title="词记录可能截断：计数仍精确，词榜为尽力样本" type="warning" :closable="false" show-icon class="review-alert" />
      <dl class="review-counts">
        <div><dt>计划总词量</dt><dd>{{ review.totalPlanCount ?? 0 }}</dd></div>
        <div><dt>已逾期</dt><dd>{{ review.overdueCount ?? 0 }}</dd></div>
        <div><dt>未来 7 天</dt><dd>{{ review.due7Count ?? 0 }}</dd></div>
        <div><dt>未来 30 天</dt><dd>{{ review.due30Count ?? 0 }}</dd></div>
      </dl>
      <el-tabs v-model="tab" @tab-change="page = 1">
        <el-tab-pane :label="`顽固词榜（${review.stickingTotal ?? 0}）`" name="sticking" />
        <el-tab-pane :label="`已掌握词表（${review.wellFamiliarTotal ?? 0}）`" name="familiar" />
      </el-tabs>
      <p class="review-list-meta">共 {{ activeTotal }} 词<span v-if="activeTotal > 1000">，仅展示前 1000</span></p>
      <el-table v-if="activeWords.length > 0" :data="pagedWords" size="small" class="review-table">
        <el-table-column prop="spelling" label="单词" min-width="140" />
        <el-table-column prop="studyCount" label="学习次数" width="90" />
        <el-table-column label="最近反馈" width="110">
          <template #default="{ row }">{{ responseLabel(row.lastResponse) }}</template>
        </el-table-column>
        <el-table-column label="下次复习" width="120">
          <template #default="{ row }">{{ row.nextStudyDate ?? '—' }}</template>
        </el-table-column>
        <el-table-column label="最近学习" width="120">
          <template #default="{ row }">{{ row.lastStudyDate ?? '—' }}</template>
        </el-table-column>
      </el-table>
      <p v-else class="review-empty review-empty--compact">{{ tab === 'sticking' ? '暂无顽固词' : '暂无已掌握词' }}</p>
      <el-pagination v-if="activeWords.length > 20" layout="prev, pager, next" :total="activeWords.length"
        :page-size="20" v-model:current-page="page" small background class="review-pager" />
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { learningAdminApi } from '@/api/modules/learning'
import type { LearningReviewVO } from '@/api/modules/learning'

const props = defineProps<{ accountId: string }>()
const review = ref<LearningReviewVO>()
const loading = ref(false)
const refreshing = ref(false)
const error = ref('')
const tab = ref<'sticking' | 'familiar'>('sticking')
const page = ref(1)

// 生成类型字段全可选，边界处 ?? 归一（沿用 Report.vue 惯例）
const activeWords = computed(() => (tab.value === 'sticking' ? review.value?.stickingWords : review.value?.wellFamiliarWords) ?? [])
const activeTotal = computed(() => (tab.value === 'sticking' ? review.value?.stickingTotal : review.value?.wellFamiliarTotal) ?? 0)
const pagedWords = computed(() => activeWords.value.slice((page.value - 1) * 20, page.value * 20))

// 模块无既有映射（grep 核实），组件内新建；未知枚举原样展示不判错
const RESPONSE_LABELS: Record<string, string> = {
  FAMILIAR: '熟悉', VAGUE: '模糊', FORGET: '忘记', WELL_FAMILIAR: '熟知',
  CANCEL_WELL_FAMILIAR: '取消熟知', STUDY_RESPONSE_UNSPECIFIED: '未作答',
}
function responseLabel(v?: string) { return v ? (RESPONSE_LABELS[v] ?? v) : '—' }
function formatTime(v?: string) { return v ? v.replace('T', ' ').slice(0, 16) : '' }

async function load(refresh: boolean) {
  if (refresh) refreshing.value = true
  else loading.value = true
  error.value = ''
  try {
    review.value = await learningAdminApi.getReview({ accountId: props.accountId, refresh: refresh ? 'true' : 'false' })
    page.value = 1
  } catch (e) {
    // getReview silent:true，本组件是唯一提示源：冷却走 warning（设计 §5.2），其余走错误态 alert
    const message = e instanceof Error ? e.message : '复习数据读取失败，请稍后重试'
    if (refresh && message.includes('冷却')) ElMessage.warning(message)
    else error.value = message
  } finally { loading.value = false; refreshing.value = false }
}
watch(() => props.accountId, () => {
  review.value = undefined; error.value = ''; tab.value = 'sticking'; page.value = 1
  load(false) // 显式刷新制：只读缓存，未命中显示占位，不自动触发慢拉取
}, { immediate: true })
</script>

<style scoped>
.review-section { margin-top: 26px; padding-top: 20px; border-top: 1px solid var(--admin-border); }
.review-heading { display: flex; justify-content: space-between; align-items: center; gap: 16px; }
.review-heading h2 { margin: 0; font-size: 17px; }
.review-meta { display: flex; align-items: center; gap: 12px; }
.review-fetched { color: var(--admin-text-muted); font-size: 12px; }
.review-note { margin: 8px 0 0; color: var(--admin-text-secondary); font-size: 12px; line-height: 1.7; }
.review-alert { margin-top: 14px; }
.review-counts { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; margin: 16px 0 6px; }
.review-counts div { padding: 16px; border: 1px solid var(--admin-border); border-radius: 10px; background: var(--admin-subtle); }
.review-counts dt { margin-bottom: 9px; color: var(--admin-text-secondary); font-size: 12px; }
.review-counts dd { margin: 0; font-size: 21px; font-variant-numeric: tabular-nums; }
.review-list-meta { margin: 4px 0 8px; color: var(--admin-text-muted); font-size: 12px; }
.review-table { width: 100%; }
.review-pager { margin-top: 12px; justify-content: flex-end; }
.review-empty { padding: 36px 20px; text-align: center; color: var(--admin-text-secondary); font-size: 13px; }
.review-empty--compact { padding: 24px 16px; border: 1px dashed var(--admin-border); border-radius: 10px; }
.review-empty p { margin: 0; line-height: 1.8; }
@media (max-width: 768px) {
  .review-heading { flex-direction: column; align-items: flex-start; }
  .review-counts { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
</style>