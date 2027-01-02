<template>
  <section class="contrib-heatmap" aria-label="GitHub 贡献日历">
    <div class="contrib-heading">
      <div class="identity">
        <h2>{{ data?.commits ? 'GitHub 开发足迹' : 'GitHub Activities' }}</h2>
        <a v-if="data" :href="'https://github.com/' + encodeURIComponent(data.login)"
           target="_blank" rel="noopener noreferrer">@{{ data.login }} <span aria-hidden="true">↗</span></a>
      </div>
      <div class="year-picker">
        <button type="button" :disabled="year <= minYear" aria-label="上一年" @click="load(year - 1)">‹</button>
        <span>{{ year }}</span>
        <button type="button" :disabled="year >= maxYear" aria-label="下一年" @click="load(year + 1)">›</button>
      </div>
    </div>

    <ContentState v-if="loading" loading text="正在加载贡献日历…" />
    <ContentState v-else-if="!data || !chart" retry text="暂时无法获取 GitHub 贡献数据" @retry="load(year)" />
    <template v-else>
      <template v-if="data.commits">
        <div v-if="showingHistory" class="year-note">
          <span>{{ maxYear }} 年默认分支未匹配到 @{{ data.login }} 的提交，先展示 {{ year }} 年记录。</span>
          <button type="button" @click="load(maxYear)">查看 {{ maxYear }} 年</button>
        </div>
        <div v-if="data.commits.repositories.some(repo => repo.alias)" class="repo-picker" role="group" aria-label="按仓库筛选">
          <button type="button" :aria-pressed="alias === ''" @click="selectRepo('')">全部仓库</button>
          <button v-for="repo in data.commits.repositories" :key="repo.alias" type="button"
                  :aria-pressed="alias === repo.alias" @click="selectRepo(repo.alias)">{{ repoName(repo.alias) }}</button>
        </div>
        <div class="stats" aria-live="polite">
          <div><strong>{{ chart.total.toLocaleString() }}</strong><span>{{ type ? typeName(type) + '提交' : '代码提交' }}</span></div>
          <div><strong>{{ chart.active }}</strong><span>活跃天数</span></div>
          <div><strong>{{ chart.longest }}</strong><span>最长连续天数</span></div>
        </div>
      </template>
      <strong v-else class="legacy-total">{{ data.total.toLocaleString() }} contributions in {{ year }}</strong>

      <HeatmapCalendar :cells="chart.cells" :year="year" />

      <template v-if="data.commits">
        <div v-if="chart.distribution.length" class="distribution" role="group" aria-label="按提交类型筛选">
          <div class="ratio" aria-hidden="true">
            <i v-for="(item, i) in chart.distribution" :key="item.key"
               :class="{ muted: type && type !== item.key }"
               :style="{ flexGrow: item.count, background: palette[i % palette.length] }" />
          </div>
          <div class="types">
            <button type="button" :aria-pressed="!type" @click="type = ''">全部类型</button>
            <button v-for="(item, i) in chart.distribution" :key="item.key" type="button"
                    :aria-pressed="type === item.key" :title="item.label + ' · ' + item.count + ' 次提交'"
                    @click="type = type === item.key ? '' : item.key">
              <i :style="{ background: palette[i % palette.length] }"></i>{{ item.label }}
              <span>{{ percent(item.share) }}</span>
            </button>
          </div>
        </div>
        <div class="sync-info">
          <div v-if="!data.total" class="zero-summary">
            <span>{{ year }} 年默认分支未匹配到 @{{ data.login }} 的提交</span>
            <details>
              <summary>为什么显示 0？</summary>
              只统计已接入仓库中，GitHub 归到此账号的默认分支提交。其他分支上的提交、使用未关联邮箱的提交可能不会计入。
            </details>
          </div>
          <span v-else-if="!chart.total">所选范围暂无提交</span>
          <span v-else-if="chart.hasHistory" class="sources">
            GitHub 同步 {{ (chart.total - chart.gitTotal).toLocaleString() }} 次 · Git 历史补录 {{ chart.gitTotal.toLocaleString() }} 次
          </span>
          <span v-else>仅统计默认分支上的个人提交</span>
          <span v-if="chart.hasUnknown">空框表示尚未采集的日期</span>
          <time :datetime="data.commits.syncedAt">GitHub 同步于 {{ syncTime(data.commits.syncedAt) }}（北京时间）</time>
        </div>
      </template>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, shallowRef } from 'vue'
import ContentState from '@/components/base/ContentState.vue'
import { getGitHubContributions, type GitHubContributionsData } from '@/api/modules/about'
import HeatmapCalendar from './HeatmapCalendar.vue'
import { heatmap, repoName, syncTime, typeName } from './heatmap'

const maxYear = Number(new Intl.DateTimeFormat('en', { timeZone: 'Asia/Shanghai', year: 'numeric' }).format(new Date()))
const minYear = maxYear - 3
const year = ref(maxYear)
const showingHistory = ref(false)
const data = shallowRef<GitHubContributionsData | null>(null)
const loading = ref(false)
const alias = ref('')
const type = ref('')
const chart = computed(() => data.value && heatmap(data.value, alias.value, type.value))
const palette = ['#24985b', '#5789d8', '#9772cc', '#d89c3a', '#37a5ab', '#d57083', '#8791a0']
let requestId = 0

function percent(share: number) {
  return share < .005 ? '<1%' : Math.round(share * 100) + '%'
}

function selectRepo(value: string) {
  alias.value = value
  type.value = ''
}

async function load(target: number, initial = false) {
  const version = ++requestId
  year.value = target
  showingHistory.value = false
  loading.value = true
  data.value = null
  selectRepo('')
  try {
    const response = await getGitHubContributions(target)
    if (version !== requestId) return
    data.value = response
    // 只在首次进入且当年有完整的零提交快照时回看。手动切年始终尊重用户的选择。
    if (initial && response?.commits && !response.total) {
      for (let previous = target - 1; previous >= minYear; previous--) {
        const history = await getGitHubContributions(previous)
        if (version !== requestId) return
        if (history?.commits && history.login === response.login && history.total > 0) {
          year.value = previous
          data.value = history
          showingHistory.value = true
          break
        }
      }
    }
  } catch {
    // 请求层处理异常，这里保留年份切换和重试。
  } finally {
    if (version === requestId) loading.value = false
  }
}
void load(maxYear, true)
onBeforeUnmount(() => { requestId++ })
</script>

<style scoped>
.contrib-heatmap {
  container-type: inline-size;
  margin: 8px 0;
  color: var(--fontColor);
  font-size: 14px;
  font-variant-numeric: tabular-nums;
  --cell: clamp(10px, calc((100cqi - 126px) / 53), 14px);
  --gap: 2px;
}
.contrib-heading, .identity, .year-picker, .repo-picker, .stats, .types, .types button, .sync-info {
  display: flex;
  align-items: center;
  gap: 8px;
}
.contrib-heading, .identity, .repo-picker, .types, .sync-info { flex-wrap: wrap; }
.contrib-heading { justify-content: space-between; margin-bottom: 14px; }
.identity { min-width: 0; column-gap: 12px; }
.identity h2 { margin: 0; font-size: 18px; font-weight: 600; }
.identity a, .sync-info { font-size: 12px; color: var(--greyFont); overflow-wrap: anywhere; }
.identity a:hover { color: var(--fontColor); }
.year-note {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px 8px;
  font-size: 13px;
  color: var(--greyFont);
}
.year-note button {
  color: var(--fontColor);
  text-decoration: underline;
  text-underline-offset: 3px;
  padding: 5px 0;
}
button {
  border: 0;
  padding: 0;
  color: inherit;
  font: inherit;
  background: transparent;
  border-radius: 8px;
  cursor: pointer;
}
button:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
.year-picker { font-weight: 600; gap: 10px; }
.year-picker button {
  width: 30px;
  height: 30px;
  font-size: 21px;
  line-height: 1;
  background: var(--maxMaxLightGray);
}
.year-picker button:disabled { opacity: .4; cursor: default; }
.repo-picker, .types { gap: 4px; font-size: 13px; }
.repo-picker button, .types button {
  padding: 6px 10px;
  min-height: 30px;
  max-width: 100%;
  overflow-wrap: anywhere;
}
.repo-picker button[aria-pressed="true"], .types button[aria-pressed="true"] {
  background: var(--maxMaxLightGray);
  font-weight: 600;
}
@media (hover:hover) {
  button:not(:disabled):hover { background: var(--maxMaxLightGray); }
}
.stats { margin: 18px 0 16px; gap: clamp(18px, 7cqi, 56px); }
.stats strong { font-size: 24px; line-height: 1.15; font-weight: 600; }
.stats span { font-size: 13px; margin-left: 7px; color: var(--greyFont); }
.legacy-total { display: block; margin: 0 0 8px; }
.distribution { margin-top: 16px; }
.ratio { display: flex; height: 6px; gap: 2px; border-radius: 4px; overflow: hidden; }
.ratio i { min-width: 2px; }
.ratio .muted { opacity: .25; }
.types { margin: 8px 0 0 -7px; }
.types button { gap: 5px; padding: 5px 7px; }
.types i { width: 8px; height: 8px; border-radius: 50%; }
.types span { color: var(--greyFont); font-size: 12px; font-weight: 400; }
.sync-info { margin-top: 10px; line-height: 1.6; }
.sync-info time { margin-left: auto; }
.zero-summary { width: 100%; }
.zero-summary summary { cursor: pointer; color: var(--primary-blue); width: fit-content; }
.zero-summary details { max-width: 60ch; }
@container (max-width: 580px) {
  .stats { display: grid; grid-template-columns: 1fr 1fr 1.25fr; gap: 6px; margin: 16px 0 12px; }
  .stats strong { font-size: 22px; }
  .stats span { display: block; margin: 4px 0 0; font-size: 12px; }
  .identity { flex: 1; gap: 3px 8px; }
  .identity h2 { font-size: 16px; }
  .year-picker { gap: 6px; }
  .types { font-size: 12px; }
  .sync-info { font-size: 11px; }
}
</style>
