<template>
  <transition name="emoji-body">
    <div v-show="visible" class="emoji-picker-panel">
      <div class="emoji-item-grid">
        <button
          v-for="item in activeItems"
          :key="item.code"
          type="button"
          class="emoji-item-btn"
          :title="item.name"
          @click="choose(item)"
        >
          <img v-if="activePack?.type === 'IMAGE'" :src="item.imageUrl" :alt="item.name" loading="lazy" />
          <span v-else>{{ item.value }}</span>
        </button>
        <div v-if="!activeItems.length" class="emoji-empty">表情加载中…</div>
      </div>

      <div class="emoji-pack-dock">
        <button
          v-for="(p, i) in store.packages"
          :key="p.code"
          type="button"
          class="emoji-pack-btn"
          :class="{ active: i === activeIndex }"
          :title="p.name"
          @click="activeIndex = i"
        >
          <img v-if="p.type === 'IMAGE' && p.coverUrl" :src="p.coverUrl" :alt="p.name" loading="lazy" />
          <span v-else>{{ p.type === 'EMOJI' ? '😀' : (p.items[0]?.imageUrl ? '' : '😀') }}</span>
        </button>
      </div>
    </div>
  </transition>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useEmojiStore } from '@/stores'

const props = defineProps({
  visible: { type: Boolean, default: false }
})
const emit = defineEmits(['pick'])

const store = useEmojiStore()

const activeIndex = ref(0)
const activePack = computed(() => store.packages[activeIndex.value])
const activeItems = computed(() => activePack.value?.items || [])

// 首次展开即触发加载（有种子兜底，失败也不影响展示）
watch(
  () => props.visible,
  (v) => {
    if (v && !store.loaded && !store.loading) store.ensureLoaded()
  },
  { immediate: true }
)

function choose(item) {
  // IMAGE 包插入 [表情名]（由 faceReg 还原为图片），EMOJI 包直接插入 Unicode 字符
  if (activePack.value?.type === 'IMAGE') {
    emit('pick', `[${item.name}]`)
  } else {
    emit('pick', item.value)
  }
}
</script>

<style scoped>
.emoji-picker-panel {
  box-sizing: border-box;
  width: 100%;
  max-width: 100%;
  max-height: 290px;
  display: flex;
  flex-direction: column;
  background: var(--card-bg);
  border: 1px solid var(--borderColor);
  border-radius: 7px;
  box-shadow: rgba(15, 23, 42, 0.14) 0 14px 36px;
  overflow: hidden;
}

.emoji-item-grid {
  flex: 1 1 auto;
  min-height: 156px;
  max-height: 226px;
  overflow: hidden auto;
  padding: 18px 22px;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(46px, 1fr));
  justify-items: center;
  gap: 12px 14px;
}

.emoji-item-grid::-webkit-scrollbar {
  width: 8px;
}

.emoji-item-grid::-webkit-scrollbar-thumb {
  background: var(--lightGray);
  border-radius: 999px;
}

.emoji-empty {
  grid-column: 1 / -1;
  text-align: center;
  color: var(--greyFont);
  font-size: 13px;
  padding: 30px 0;
}

.emoji-item-btn {
  width: 40px;
  height: 40px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background 0.16s, transform 0.16s;
}

.emoji-item-btn:hover {
  background: var(--miniMask);
  transform: translateY(-1px);
}

.emoji-item-btn img {
  width: 32px;
  height: 32px;
  object-fit: contain;
  display: block;
}

.emoji-item-btn span {
  max-width: 100%;
  font-size: 24px;
  line-height: 1;
  white-space: nowrap;
}

.emoji-pack-dock {
  flex: 0 0 auto;
  min-height: 48px;
  padding: 0 12px;
  display: flex;
  align-items: center;
  gap: 4px;
  border-top: 1px solid var(--borderColor);
  background: var(--background);
  overflow-x: auto;
}

.emoji-pack-dock::-webkit-scrollbar {
  height: 0;
}

.emoji-pack-btn {
  width: 50px;
  height: 48px;
  border: 0;
  border-inline: 1px solid transparent;
  border-radius: 0;
  background: transparent;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  color: var(--greyFont);
  cursor: pointer;
  transition: background 0.16s, border-color 0.16s;
}

.emoji-pack-btn.active {
  background: var(--commentContent);
  border-inline-color: var(--borderColor);
}

.emoji-pack-btn img {
  width: 30px;
  height: 30px;
  object-fit: contain;
}

.emoji-pack-btn span {
  font-size: 20px;
  font-weight: 700;
}

.emoji-body-enter-active,
.emoji-body-leave-active {
  transition: all 0.25s ease;
}

.emoji-body-enter-from,
.emoji-body-leave-to {
  opacity: 0;
  transform: scale(0.96);
}
</style>
