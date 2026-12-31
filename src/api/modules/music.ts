import { getWeblinks } from '../generated/weblinks'
import { parseMusicSource, type MusicSource } from '@/utils/musicSource'

const api = getWeblinks()

export interface MusicEntry extends MusicSource {
  id: string
  title: string
  classify?: string
  cover?: string
  introduction?: string
}

export async function listMusic(pageNum: number, pageSize: number) {
  // /music/listFunny 只提供分类计数。一次分页读取公开资源，直接取歌单标题、封面和链接。
  const page = await api.listWeblinks(
    { resourceType: 'funny', status: true, pageNum, pageSize },
    { authScope: 'anonymous' },
  )
  const entries: MusicEntry[] = []
  for (const item of page.list ?? []) {
    const source = parseMusicSource(item.url)
    if (!source || !item.id || !item.title || item.status !== true || item.type !== 'funny') continue
    entries.push({
      ...source, id: item.id, title: item.title, cover: item.cover,
      classify: item.classify, introduction: item.introduction,
    })
  }
  return { entries, total: page.total ?? 0 }
}
