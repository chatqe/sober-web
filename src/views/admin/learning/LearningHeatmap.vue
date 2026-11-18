<template>
  <section class="learning-heatmap" aria-label="近一年学习热力图">
    <p class="heatmap-summary">近一年学习 <strong>{{ activeDays }}</strong> 天</p>
    <div class="heatmap-scroll">
      <div class="heatmap-chart">
        <div class="heatmap-months">
          <span v-for="(m, i) in grid.monthMarks" :key="i" class="heatmap-month" :style="{ left: m.offset + '%' }">{{ m.label }}</span>
        </div>
        <div class="heatmap-body">
          <div class="heatmap-weekdays"><span></span><span>一</span><span></span><span>三</span><span></span><span>五</span><span></span></div>
          <div class="heatmap-grid">
            <div v-for="(cell, i) in grid.cells" :key="i" class="heatmap-cell"
              :class="cell ? 'lv' + levelOf(cell.studyDate) : 'lv-empty'"
              :title="cell ? tooltip(cell.studyDate) : undefined"></div>
          </div>
        </div>
      </div>
    </div>
    <div class="heatmap-legend"><span>少</span><i v-for="lv in 5" :key="lv" class="legend-cell" :class="'lv' + (lv - 1)"></i><span>多</span></div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { heatmapLevel, heatmapGrid } from './reportUtils'
import { formatStudyTime } from '@/composables/useLearningContext'
import type { LearningReportHeatmapPoint } from '@/types/modules/learningReportHeatmapPoint'

const props = defineProps<{ points: LearningReportHeatmapPoint[] }>()
// 生成类型字段全可选，边界处归一化为纯函数要求的必填形状
const normalized = computed(() => props.points.map(p => ({
  studyDate: p.studyDate ?? '', hasData: p.hasData ?? false, finished: p.finished ?? 0,
  studyTimeMs: p.studyTimeMs ?? 0, limited: p.limited ?? false,
})))
const grid = computed(() => heatmapGrid(normalized.value))
const levels = computed(() => heatmapLevel(normalized.value))
const byDate = computed(() => new Map(normalized.value.map(p => [p.studyDate, p])))
const activeDays = computed(() => normalized.value.filter(p => p.hasData).length)
const levelOf = (date: string) => levels.value.get(date) ?? 0
function tooltip(date: string): string {
  const p = byDate.value.get(date)
  const [, m, d] = date.split('-')
  if (!p || !p.hasData) return `${Number(m)}月${Number(d)}日 · 无同步记录`
  const base = `${Number(m)}月${Number(d)}日 · 完成 ${p.finished} 词 · ${formatStudyTime(p.studyTimeMs)}`
  return p.limited ? base + ' · 词表可能截断' : base
}
</script>

<style scoped>
.learning-heatmap { margin: 22px 0; }
.heatmap-summary { margin: 0 0 10px; color: var(--admin-text-secondary); font-size: 13px; }
.heatmap-summary strong { color: var(--admin-text); font-variant-numeric: tabular-nums; }
.heatmap-scroll { overflow-x: auto; }
.heatmap-chart { min-width: 640px; }
.heatmap-months { position: relative; height: 16px; margin-left: 28px; }
.heatmap-month { position: absolute; color: var(--admin-text-muted); font-size: 11px; }
.heatmap-body { display: flex; gap: 6px; }
.heatmap-weekdays { display: grid; grid-template-rows: repeat(7, 12px); gap: 3px; width: 22px; color: var(--admin-text-muted); font-size: 10px; }
.heatmap-grid { display: grid; grid-auto-flow: column; grid-template-rows: repeat(7, 12px); gap: 3px; flex: 1; }
.heatmap-cell { width: 12px; height: 12px; border-radius: 3px; }
.lv-empty, .lv0 { background: var(--admin-subtle); }
.lv1 { background: color-mix(in srgb, var(--admin-accent) 25%, var(--admin-card)); }
.lv2 { background: color-mix(in srgb, var(--admin-accent) 45%, var(--admin-card)); }
.lv3 { background: color-mix(in srgb, var(--admin-accent) 70%, var(--admin-card)); }
.lv4 { background: var(--admin-accent); }
.heatmap-legend { display: flex; align-items: center; justify-content: flex-end; gap: 4px; margin-top: 8px; color: var(--admin-text-muted); font-size: 11px; }
.legend-cell { width: 12px; height: 12px; border-radius: 3px; }
@media (prefers-reduced-motion: reduce) { .heatmap-cell { transition: none; } }
</style>