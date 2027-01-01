<template>
  <span class="moment-text"><template v-for="(part, i) in parts" :key="i">
    <img v-if="part.emoji" :src="part.emoji" :alt="part.text" class="inline-emoji" loading="lazy" />
    <el-image v-else-if="part.image" lazy :src="part.image" :alt="part.text" class="inline-image"
              :preview-src-list="[part.image]" preview-teleported />
    <strong v-else-if="part.bold">{{ part.text }}</strong>
    <template v-else>{{ part.text }}</template>
  </template></span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { APP_CONSTANTS } from '@/utils/constant'
import { resolveEmojiImageUrl } from '@/utils/emojiRegistry'

const props = defineProps<{ content: string; formatting?: boolean; emojiOnly?: boolean }>()
type Part = { text: string; emoji?: string; image?: string; bold?: boolean }

// 以文本和组件渲染已有 [表情] / [名称,图片地址] 格式，保留换行。
const parts = computed<Part[]>(() => (props.content || '').split(/(\[[^\[\]\r\n]+\])/g).map(text => {
  if (!text.startsWith('[') || !text.endsWith(']')) return { text }
  const token = text.slice(1, -1)
  const comma = token.indexOf(',')
  if (comma > 0) {
    if (props.emojiOnly) return { text }
    const image = token.slice(comma + 1)
    return /^(https?:\/\/|\/(?!\/))[^\s<>"'\\]+$/i.test(image) ? { text: token.slice(0, comma), image } : { text }
  }
  const url = resolveEmojiImageUrl(token)
  if (typeof url === 'string' && url) return { text, emoji: url }
  const idx = (APP_CONSTANTS.emojiList as readonly string[]).indexOf(token)
  return idx < 0 ? { text } : { text, emoji: `${APP_CONSTANTS.fileEmojiUrl}emoji/q${idx + 1}.gif` }
}).flatMap((part: Part) => {
  if (!props.formatting || part.emoji || part.image) return [part]
  return part.text.split(/(\*\*[^*\r\n]+\*\*)/g).map((text, index) =>
    index % 2 ? { text: text.slice(2, -2), bold: true } : { text })
}))
</script>

<style scoped>
.moment-text { white-space: pre-wrap; overflow-wrap: anywhere; }
.inline-emoji { width: 28px; height: 28px; vertical-align: middle; }
.inline-image { display: block; width: fit-content; max-width: min(100%, 220px); margin: 6px 0; border-radius: 6px; }
</style>
