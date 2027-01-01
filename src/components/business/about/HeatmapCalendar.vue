<template>
  <div ref="scroller" class="contrib-scroll" role="group" aria-label="按周浏览，方向键切换日期" @keydown="move">
    <div class="contrib-chart" :style="{ '--weeks': cells.length / 7 }">
      <span v-for="mark in months" :key="mark.date" class="month" aria-hidden="true"
            :style="{ gridColumn: mark.column, gridRow: 1 }">{{ Number(mark.date.slice(5, 7)) }}月</span>
      <span v-for="(name, i) in ['一', '', '三', '', '五', '', '日']" :key="i"
            class="weekday" aria-hidden="true" :style="{ gridColumn: 1, gridRow: i + 2 }">{{ name }}</span>
      <button v-for="(day, i) in cells" :key="day.date" type="button" class="contrib-cell"
              :class="[levelClass(day.count), { outside: !day.inYear, selected: selected === i && day.count !== null }]"
              :disabled="day.count === null" :tabindex="i === cursor ? 0 : -1"
              :aria-hidden="day.count === null ? true : undefined"
              :aria-label="[day.title, ...day.contributions].join('，')" :data-date="day.date"
              :style="{ gridColumn: day.column, gridRow: day.row }"
              @mouseenter="highlight(i)" @click="select(i)" @focus="select(i)" />
    </div>
  </div>
  <div class="contrib-legend">
    <div class="day-detail" aria-live="polite">
      <span>{{ detail?.title || '悬停或点选方格查看详情' }}</span>
      <span v-if="detail?.contributions.length" class="breakdown">
        <template v-for="(item, index) in detail.contributions" :key="index">
          {{ index ? ' · ' : '' }}<span>{{ item }}</span>
        </template>
      </span>
    </div>
    <span class="scale" aria-label="颜色越深表示次数越多">
      少 <i v-for="n in 5" :key="n" class="contrib-cell" :class="'lv' + (n - 1)"></i> 多
    </span>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import type { heatmap } from './heatmap'

const props = defineProps<{ cells: ReturnType<typeof heatmap>['cells']; year: number }>()
const scroller = ref<HTMLElement>()
const selected = ref(-1)
const cursor = ref(-1)
const detail = computed(() => props.cells[selected.value])
const months = computed(() => props.cells.filter(day =>
  day.date.startsWith(props.year + '-') && day.date.endsWith('-01')))

function levelClass(n: number | null) {
  if (n == null) return 'unknown'
  return n === 0 ? 'lv0' : n <= 2 ? 'lv1' : n <= 5 ? 'lv2' : n <= 9 ? 'lv3' : 'lv4'
}

function highlight(i: number) {
  if (props.cells[i]?.count != null) selected.value = i
}

function select(i: number) {
  cursor.value = i
  highlight(i)
}

function move(event: KeyboardEvent) {
  const step = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 }[event.key]
  if (!step) return
  event.preventDefault()
  const next = cursor.value + step
  if (props.cells[next]?.count == null) return
  scroller.value?.querySelectorAll<HTMLButtonElement>('button')[next]?.focus()
}

watch(() => props.cells, () => { selected.value = -1 })
onMounted(() => {
  const container = scroller.value
  if (!container) return
  const buttons = container.querySelectorAll<HTMLButtonElement>('button')
  for (let i = buttons.length - 1; i >= 0; i--) {
    const end = buttons[i]
    if (end.disabled) continue
    cursor.value = i
    container.scrollLeft = Math.max(0, end.offsetLeft + end.offsetWidth - container.clientWidth)
    break
  }
})
</script>

<style scoped>
.contrib-scroll { overflow-x: auto; padding: 4px 0 6px; scrollbar-width: thin; scroll-padding-left: 22px; }
.contrib-chart {
  position: relative;
  display: grid;
  width: max-content;
  grid-template-columns: 18px repeat(var(--weeks), var(--cell));
  grid-template-rows: 19px repeat(7, var(--cell));
  gap: var(--gap);
  font-size: 11px;
  color: var(--greyFont);
}
.month { white-space: nowrap; }
.weekday {
  position: sticky;
  left: 0;
  z-index: 2;
  line-height: var(--cell);
  background: var(--background);
}
.contrib-cell {
  display: block;
  padding: 0;
  border: 0;
  border-radius: 2.5px;
  background: transparent;
  cursor: pointer;
}
.contrib-cell.unknown {
  cursor: default;
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--greyFont) 20%, transparent);
}
.contrib-cell.outside { visibility: hidden; }
.contrib-cell.selected, .contrib-cell:focus-visible {
  outline: 1.5px solid var(--fontColor);
  outline-offset: 1px;
  z-index: 1;
}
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
.contrib-legend, .scale { display: flex; align-items: center; gap: 4px; }
.contrib-legend { margin-top: 4px; min-height: 22px; align-items: flex-start; color: var(--greyFont); font-size: 12px; line-height: 20px; }
.scale { white-space: nowrap; flex-shrink: 0; }
.scale i { width: 10px; height: 10px; cursor: default; }
.day-detail { margin-right: auto; overflow-wrap: anywhere; font-variant-numeric: tabular-nums; }
.breakdown { margin-left: 10px; color: var(--fontColor); }
.breakdown > span { display: inline-block; max-width: 100%; }
@container (max-width: 550px) {
  .contrib-legend { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 0 4px; }
  .day-detail { display: contents; }
  .breakdown { grid-column: 1 / -1; margin-left: 0; overflow-wrap: anywhere; }
  .scale { grid-column: 2; grid-row: 1; }
  .scale { gap: 3px; }
  .scale i { width: 9px; height: 9px; }
}
</style>
