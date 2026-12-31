<template>
  <section class="music-page my-animation-slide-bottom" aria-label="音乐与歌单">
    <ContentState v-if="loading" loading text="正在加载歌单…" />
    <ContentState v-else-if="failed" retry text="暂时无法加载歌单" @retry="loadMusic" />
    <ContentState v-else-if="!entries.length" :text="total ? '本页暂无可用的歌单或音频' : '暂无公开歌单或音频'" />
    <div v-else class="music-layout">
      <div class="library">
        <div class="library-title">
          <h1>音乐收藏</h1>
          <span>{{ total }} 项</span>
        </div>
        <div class="entry-list">
          <button v-for="(entry, i) in entries" :key="entry.id" type="button"
                  :aria-pressed="i === selectedIndex" @click="selectedIndex = i">
            <span class="ordinal">{{ String((page - 1) * pageSize + i + 1).padStart(2, '0') }}</span>
            <span class="entry-name">{{ entry.title }}</span>
            <span class="platform">{{ musicPlatforms[entry.platform] }}</span>
          </button>
        </div>
      </div>
      <AudioPlayer v-if="selected" :entry="selected" />
    </div>
    <nav v-if="total > pageSize" aria-label="音乐分页">
      <button type="button" :disabled="page <= 1 || loading" @click="page--">上一页</button>
      <span>{{ page }} / {{ Math.ceil(total / pageSize) }}</span>
      <button type="button" :disabled="page * pageSize >= total || loading" @click="page++">下一页</button>
    </nav>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import AudioPlayer from '@/components/media/AudioPlayer.vue'
import ContentState from '@/components/base/ContentState.vue'
import { listMusic, type MusicEntry } from '@/api/modules/music'
import { musicPlatforms } from '@/utils/musicSource'

const pageSize = 10
const page = ref(1)
const total = ref(0)
const entries = ref<MusicEntry[]>([])
const selectedIndex = ref(0)
const selected = computed(() => entries.value[selectedIndex.value])
const loading = ref(false)
const failed = ref(false)

async function loadMusic() {
  if (loading.value) return
  loading.value = true
  failed.value = false
  try {
    const result = await listMusic(page.value, pageSize)
    entries.value = result.entries
    total.value = result.total
    selectedIndex.value = 0
    if (!result.entries.length && page.value > 1 && (page.value - 1) * pageSize >= total.value) {
      page.value = Math.max(1, Math.ceil(total.value / pageSize))
    }
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}
watch(page, loadMusic, { immediate: true })
</script>

<style scoped>
.music-page { background: var(--background); color: var(--articleFontColor); padding: clamp(12px, 2vw, 24px); border-radius: 20px; }
.music-layout { display: grid; grid-template-columns: minmax(290px, 2fr) minmax(0, 3fr); gap: 24px; align-items: start; }
.library-title, nav, .entry-list button { display: flex; align-items: center; gap: 12px; }
.library-title { justify-content: space-between; margin: 8px 10px 12px; }
.library-title span, .platform, .ordinal { color: var(--articleGreyFontColor); font-size: 12px; white-space: nowrap; }
h1 { font-size: 18px; margin: 0; }
button { border: none; background: transparent; cursor: pointer; color: inherit; font-size: 14px; }
.entry-list button { width: 100%; padding: 14px 10px; border-radius: 10px; text-align: left; }
.entry-list button:hover, nav button:hover:enabled { background: var(--favoriteBg); }
.entry-list button[aria-pressed='true'] {
  color: var(--primary-blue);
  background: color-mix(in srgb, var(--primary-blue) 10%, var(--background));
}
.entry-name { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ordinal { font-variant-numeric: tabular-nums; }
nav { justify-content: center; font-size: 13px; margin-top: 20px; }
nav button { border-radius: 8px; padding: 10px; }
nav button:disabled { cursor: default; opacity: .45; }
@media (max-width: 760px) {
  .music-layout { grid-template-columns: minmax(0, 1fr); gap: 16px; }
  .entry-list { max-height: 210px; overflow-y: auto; }
  .entry-list button { gap: 8px; }
}
</style>
