<template>
  <section class="player" :aria-label="entry.title">
    <div class="player-heading">
      <img v-if="entry.cover && !coverFailed" :src="entry.cover" alt="" @error="coverFailed = true" />
      <div v-else class="disc" aria-hidden="true">♫</div>
      <div class="player-info">
        <div class="platform">{{ platformName }}<span v-if="entry.classify"> · {{ entry.classify }}</span></div>
        <h2>{{ entry.title }}</h2>
        <p v-if="entry.introduction">{{ entry.introduction }}</p>
      </div>
    </div>

    <template v-if="entry.platform === 'audio'">
      <audio ref="audio" :key="entry.url" :src="entry.url" :aria-label="entry.title"
             preload="none" controls @error="audioFailed = true" @playing="audioFailed = false"></audio>
      <ContentState v-if="audioFailed" compact retry text="音频暂时无法播放" @retry="retryAudio" />
    </template>
    <template v-else>
      <div class="player-actions">
        <button v-if="entry.embed" type="button" @click="frameVersion++">
          {{ frameVersion ? '重新加载播放器' : '加载歌单播放器' }}
        </button>
        <a :href="entry.url" target="_blank" rel="noopener noreferrer">在{{ platformName }}打开 ↗</a>
      </div>
      <iframe v-if="entry.embed && frameVersion" :key="frameVersion" :src="entry.embed"
              :title="entry.title + ' · ' + platformName" referrerpolicy="no-referrer"
              :height="entry.platform === 'netease' ? 450 : 352" allow="encrypted-media; fullscreen; picture-in-picture"></iframe>
      <p class="player-hint">{{ entry.embed ? '如歌单无法加载或只能试听，可前往平台打开。' : '此歌单在平台页面播放。' }}</p>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import type { MusicEntry } from '@/api/modules/music'
import { musicPlatforms } from '@/utils/musicSource'
import ContentState from '@/components/base/ContentState.vue'

const props = defineProps<{ entry: MusicEntry }>()
const platformName = computed(() => musicPlatforms[props.entry.platform])
const frameVersion = ref(0)
const audio = ref<HTMLAudioElement>()
const audioFailed = ref(false)
const coverFailed = ref(false)

function retryAudio() {
  audioFailed.value = false
  audio.value?.load()
}

function pauseAudio() {
  audio.value?.pause()
}
watch(() => props.entry, () => {
  pauseAudio()
  frameVersion.value = 0
  audioFailed.value = false
  coverFailed.value = false
})
onBeforeUnmount(pauseAudio)
</script>

<style scoped>
.player { padding: clamp(16px, 3vw, 30px); border-radius: 16px; background: var(--favoriteBg); }
.player-heading, .player-actions { display: flex; align-items: center; gap: 16px; }
.player-heading { margin-bottom: 22px; }
.player-heading img, .disc {
  flex: none;
  width: clamp(60px, 10vw, 100px);
  aspect-ratio: 1;
  border-radius: 12px;
  object-fit: cover;
}
.disc {
  display: grid;
  place-content: center;
  border-radius: 50%;
  color: white;
  font-size: 28px;
  background: radial-gradient(circle at center, var(--primary-blue) 34%, #293349 35%, #151c2d 70%);
}
.player-info { min-width: 0; overflow-wrap: anywhere; }
.platform, .player-hint { color: var(--articleGreyFontColor); font-size: 13px; }
h2 { font-size: clamp(18px, 2vw, 24px); margin: 4px 0; line-height: 1.4; }
p { margin: 6px 0 0; font-size: 14px; line-height: 1.65; }
.player-actions { flex-wrap: wrap; gap: 10px 18px; font-size: 14px; }
.player-actions button {
  font: inherit;
  color: white;
  background: var(--primary-blue);
  cursor: pointer;
  padding: 10px 16px;
  border-radius: 20px;
  border: none;
}
.player-actions a { color: var(--primary-blue); text-decoration: none; }
.player-actions a:hover { text-decoration: underline; }
iframe, audio { display: block; width: 100%; box-sizing: border-box; border: 0; }
iframe { margin-top: 14px; border-radius: 12px; background: var(--background); }
.player-hint { margin-top: 14px; }
</style>
