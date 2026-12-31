<template>
  <div class="album" :aria-busy="loading">
    <div class="album-tabs" v-if="albums.length">
      <button v-for="item in albums" :key="item.classify" type="button"
              :aria-pressed="selected === item.classify" @click="select(item.classify)">
        {{ item.classify }} · {{ item.count }}
      </button>
    </div>
    <Photo :key="selected" :resourcePathList="photos" />
    <p v-if="loading" role="status">正在加载相册…</p>
    <el-button v-else-if="failed" @click="selected ? more() : init()">加载失败，点击重试</el-button>
    <EmptyState v-else-if="!photos.length" description="暂无照片" />
    <el-button v-else-if="photos.length < total" @click="more">加载更多照片</el-button>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { listAdminLovePhoto, listAlbumPhotos } from '@/api/modules/webInfo'
import type { WeblinksVO } from '@/types/modules/weblinksVO'
import Photo from './Photo.vue'
import EmptyState from '@/components/base/EmptyState.vue'

const albums = ref<Awaited<ReturnType<typeof listAdminLovePhoto>>>([])
const photos = ref<WeblinksVO[]>([])
const selected = ref('')
const loading = ref(false)
const failed = ref(false)
const total = ref(0)
let page = 0
let version = 0

async function init() {
  loading.value = true
  failed.value = false
  try {
    albums.value = await listAdminLovePhoto()
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
  if (albums.value.length) select(albums.value[0].classify)
}

function select(name: string) {
  if (selected.value === name) return
  selected.value = name
  page = 0
  photos.value = []
  total.value = 0
  loading.value = false
  void more()
}

async function more() {
  if (loading.value) return
  const current = ++version
  loading.value = true
  failed.value = false
  try {
    const data = await listAlbumPhotos(selected.value, page + 1)
    if (current !== version) return
    photos.value.push(...data.list)
    total.value = data.list.length ? data.total : photos.value.length
    page++
  } catch {
    if (current === version) failed.value = true
  } finally {
    if (current === version) loading.value = false
  }
}

onMounted(init)
</script>

<style scoped>
.album { text-align: center; padding-block: 16px; }
.album-tabs { display: flex; flex-wrap: wrap; justify-content: center; gap: 12px; margin-bottom: 16px; }
.album-tabs button {
  color: var(--articleFontColor); background: var(--background); border: 1px solid var(--lightGray);
  padding: 10px 16px; border-radius: 20px; cursor: pointer;
}
.album-tabs button[aria-pressed="true"] { color: var(--el-color-primary); border-color: currentColor; }
</style>
