import { defineStore } from 'pinia'
import { ref } from 'vue'
import { APP_CONSTANTS } from '@/utils/constant'
import { getEnabledEmoji } from '@/api/modules/emoji'
import type { EmojiPackage, EmojiItem } from '@/api/modules/emoji'
import { setEmojiImageMap } from '@/utils/emojiRegistry'

/**
 * 表情包 store：加载后端启用中的表情包清单并缓存版本；
 * 后端未就绪 / 请求失败时回退到内置种子（旧的七牛 gif 包 + Unicode 表情包），
 * 保证评论表情选择面板始终可用。IMAGE 包的 name→url 会写入 emojiRegistry 供 faceReg 反查。
 */

/** 由旧 emojiList + fileEmojiUrl 构造的兜底图片包（与历史评论渲染保持一致） */
function buildLegacyImagePack(): EmojiPackage {
  const items: EmojiItem[] = APP_CONSTANTS.emojiList.map((name, i) => ({
    id: i + 1,
    name,
    code: `legacy-${i + 1}`,
    imageUrl: `${APP_CONSTANTS.fileEmojiUrl}emoji/q${i + 1}.gif`,
  }))
  return { id: -1, name: '默认', type: 'IMAGE', code: 'pack-legacy', coverUrl: items[0]?.imageUrl, items }
}

/** 兜底 Unicode 表情包 */
function buildUnicodePack(): EmojiPackage {
  const chars = [
    '😀', '😃', '😄', '😁', '😆', '😅', '🤣', '😂', '🙂', '🙃',
    '😉', '😊', '😇', '😍', '🥰', '😘', '😋', '😛', '🤪', '🤗',
    '🤔', '😐', '😴', '😪', '😷', '🤒', '🥳', '😎', '🤓', '🧐',
    '😕', '😟', '🙁', '😮', '😯', '😲', '😳', '🥺', '😦', '😢',
    '😭', '😤', '😡', '🤬', '😱', '😖', '😫', '👍', '👎', '👏',
    '🙌', '💪', '🤝', '❤️', '💔', '✨', '🔥', '💯', '🎉', '🌹',
  ]
  const items: EmojiItem[] = chars.map((c, i) => ({ id: i + 1, name: c, code: `u-${i}`, value: c }))
  return { id: -2, name: 'Emoji', type: 'EMOJI', code: 'pack-unicode', items }
}

function seedPackages(): EmojiPackage[] {
  return [buildLegacyImagePack(), buildUnicodePack()]
}

/** 把 IMAGE 包汇总成 name→url 映射写入注册表 */
function syncRegistry(packages: EmojiPackage[]): void {
  const map: Record<string, string> = {}
  for (const p of packages) {
    if (p.type !== 'IMAGE') continue
    for (const it of p.items || []) {
      if (it.imageUrl) map[it.name] = it.imageUrl
    }
  }
  setEmojiImageMap(map)
}

export const useEmojiStore = defineStore('emoji', () => {
  const packages = ref<EmojiPackage[]>([])
  const version = ref<string>('')
  const loaded = ref<boolean>(false)
  const loading = ref<boolean>(false)

  /** 首次进入时把种子写入注册表，保证历史评论立即能渲染 */
  if (packages.value.length === 0) {
    packages.value = seedPackages()
    syncRegistry(packages.value)
  }

  async function ensureLoaded(force = false): Promise<void> {
    if (loaded.value && !force) return
    if (loading.value) return
    loading.value = true
    try {
      const data = await getEnabledEmoji()
      if (data && Array.isArray(data.packages) && data.packages.length) {
        packages.value = data.packages
        version.value = data.version || ''
        loaded.value = true
      }
    } catch (e) {
      // 后端未就绪：保留种子兜底
      loaded.value = false
    } finally {
      syncRegistry(packages.value)
      loading.value = false
    }
  }

  /** 图片包（用于底部 dock 与网格切换） */
  const imagePackages = () => packages.value.filter(p => p.type === 'IMAGE')

  return { packages, version, loaded, loading, ensureLoaded, imagePackages }
})
