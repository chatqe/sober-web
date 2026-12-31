<template>
  <section class="contrib-heatmap" aria-label="GitHub 贡献日历">
    <div class="contrib-heading">
      <div>
        <div class="contrib-title">GitHub Activities</div>
        <strong v-if="data">{{ data.total.toLocaleString() }} contributions in {{ year }}</strong>
      </div>
      <div class="year-picker">
        <button type="button" :disabled="year <= maxYear - 3" aria-label="上一年" @click="year--">‹</button>
        <span>{{ year }}</span>
        <button type="button" :disabled="year >= maxYear" aria-label="下一年" @click="year++">›</button>
      </div>
    </div>
    <ContentState v-if="loading" loading text="正在加载贡献日历…" />
    <ContentState v-else-if="!data" retry text="暂时无法获取 GitHub 贡献数据" @retry="load" />
    <template v-else>
      <div ref="scroller" class="contrib-scroll" tabindex="0" aria-label="按周浏览每日贡献">
        <div class="contrib-chart" :style="{ '--weeks': data.weeks.length }">
          <span v-for="mark in monthMarks" :key="mark.month" class="month"
                :style="{ gridColumn: mark.column, gridRow: 1 }">{{ mark.month }}月</span>
          <span v-for="(name, i) in ['一', '', '三', '', '五', '', '日']" :key="i"
                class="weekday" :style="{ gridColumn: 1, gridRow: i + 2 }">{{ name }}</span>
          <div v-for="day in days" :key="day.date" class="contrib-cell" :class="levelClass(day.count)"
               :title="day.title" :style="{ gridColumn: day.column, gridRow: day.row }"
               @mouseenter="highlight = day.title" @click="highlight = day.title"></div>
        </div>
      </div>
      <div class="contrib-legend">
        <span class="day-detail">{{ highlight || '@' + data.login }}</span>
        少 <i v-for="n in 5" :key="n" class="contrib-cell" :class="'lv' + (n - 1)"></i> 多
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import ContentState from '@/components/base/ContentState.vue'
import { getGitHubContributions, type GitHubContributionsData } from '@/api/modules/about'

// 与服务端日历年份一致，使跨时区访问在元旦前后仍能切换年份。
const maxYear = Number(new Intl.DateTimeFormat('en', { timeZone: 'Asia/Shanghai', year: 'numeric' }).format(new Date()))
const year = ref(maxYear)
const data = ref<GitHubContributionsData | null>(null)
const highlight = ref('')
const scroller = ref<HTMLElement>()
const loading = ref(false)
let requestId = 0

async function load() {
  const version = ++requestId
  loading.value = true
  data.value = null
  highlight.value = ''
  try {
    const response = await getGitHubContributions(year.value)
    if (version === requestId) data.value = response
  } catch {
    // 请求层处理异常；这里保留年份切换和重试。
  } finally {
    if (version === requestId) {
      loading.value = false
      await nextTick()
      const known = scroller.value?.querySelectorAll<HTMLElement>('.contrib-cell:not(.unknown)')
      const end = known?.[known.length - 1]
      if (end && scroller.value) {
        // 最新一天靠近视口右边，保留前几个月的记录，避免滚到尚未到来的日期。
        scroller.value.scrollLeft = Math.max(0, end.offsetLeft + end.offsetWidth - scroller.value.clientWidth)
      }
    }
  }
}
watch(year, load, { immediate: true })

function levelClass(n: number | null) {
  if (n == null) return 'unknown'
  return n === 0 ? 'lv0' : n <= 1 ? 'lv1' : n <= 5 ? 'lv2' : n <= 15 ? 'lv3' : 'lv4'
}

const days = computed(() => (data.value?.weeks ?? []).flatMap((week, wi) =>
  week.counts.map((value, di) => {
    // 使用 UTC 纯日期计算，避开夏令时切换。
    const date = new Date(Date.parse(week.date) + di * 86400000).toISOString().slice(0, 10)
    const count = date.startsWith(String(year.value)) ? value : null
    const title = count == null ? '' : `${date} · ${count} 次贡献`
    return { date, count, title, column: wi + 2, row: di + 2 }
  })
))

const monthMarks = computed(() => days.value
  .filter(day => day.date.startsWith(String(year.value)) && day.date.endsWith('-01'))
  .map(day => ({ column: day.column, month: Number(day.date.slice(5, 7)) })))
</script>

<style scoped>
.contrib-heatmap { margin: 8px 0; color: var(--fontColor); font-size: 14px; }
.contrib-heading, .year-picker, .contrib-legend {
  display: flex;
  align-items: center;
  gap: 8px;
}
.contrib-heading { justify-content: space-between; flex-wrap: wrap; margin-bottom: 14px; }
.contrib-title { color: var(--greyFont); font-size: 16px; margin-bottom: 6px; }
.year-picker { font-variant-numeric: tabular-nums; }
.year-picker button {
  width: 32px;
  height: 32px;
  border: 0;
  border-radius: 8px;
  color: inherit;
  background: var(--maxMaxLightGray);
  font-size: 20px;
  cursor: pointer;
}
.year-picker button:disabled { opacity: .4; cursor: default; }
.contrib-scroll { overflow-x: auto; padding-bottom: 5px; }
.contrib-chart {
  position: relative;
  display: grid;
  width: max-content;
  grid-template-columns: 18px repeat(var(--weeks), 10px);
  grid-template-rows: 18px repeat(7, 10px);
  gap: 2px;
  font-size: 11px;
  color: var(--greyFont);
}
.month { white-space: nowrap; }
.weekday { position: sticky; left: 0; line-height: 10px; background: var(--background); }
.contrib-cell { border-radius: 2px; }
.lv0 { background: #ebedf0; }
.lv1 { background: #9be9a8; }
.lv2 { background: #40c463; }
.lv3 { background: #30a14e; }
.lv4 { background: #216e39; }
[data-theme='dark'] .lv0 { background: #313b46; }
[data-theme='dark'] .lv1 { background: #0e4429; }
[data-theme='dark'] .lv2 { background: #006d32; }
[data-theme='dark'] .lv3 { background: #26a641; }
[data-theme='dark'] .lv4 { background: #39d353; }
.contrib-legend { margin-top: 8px; font-size: 12px; color: var(--greyFont); gap: 4px; }
.contrib-legend i { width: 10px; height: 10px; }
.day-detail { margin-right: auto; overflow-wrap: anywhere; }
</style>
