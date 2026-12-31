/** 资源表保存标准歌单链接，平台及 ID 从链接还原。只用已知模板构造内嵌地址。 */
export const musicPlatforms = {
  netease: '网易云音乐',
  qq: 'QQ 音乐',
  spotify: 'Spotify',
  audio: '自管音频',
} as const

export type MusicPlatform = keyof typeof musicPlatforms
export interface MusicSource {
  platform: MusicPlatform
  url: string
  playlistId?: string
  embed?: string
}

function playlist(platform: MusicPlatform, id: string): MusicSource | null {
  if (platform === 'spotify') {
    if (!/^[a-zA-Z0-9]{22}$/.test(id)) return null
    return {
      platform, playlistId: id,
      url: `https://open.spotify.com/playlist/${id}`,
      embed: `https://open.spotify.com/embed/playlist/${id}`,
    }
  }
  if (!/^[1-9]\d{0,19}$/.test(id)) return null
  if (platform === 'netease') {
    return {
      platform, playlistId: id,
      url: `https://music.163.com/playlist?id=${id}`,
      embed: `https://music.163.com/outchain/player?type=0&id=${id}&auto=0&height=430`,
    }
  }
  if (platform === 'qq') {
    return { platform, playlistId: id, url: `https://y.qq.com/n/ryqq/playlist/${id}` }
  }
  return null
}

function fromUrl(value: string): MusicSource | null {
  if (!value || /[\u0000-\u001f\\]/.test(value)) return null
  if (/^\/[^/]/.test(value)) return { platform: 'audio', url: value }
  if (!/^https?:\/\//i.test(value)) return null
  let url: URL
  try { url = new URL(value) } catch { return null }
  if (url.username || url.password) return null
  if (url.hostname === 'music.163.com') {
    // 只解析站内的歌单片段，畸形的分享链接不能影响同一页的其他条目。
    if (url.hash.startsWith('#//')) return null
    const page = url.hash.startsWith('#/') ? new URL(url.hash.slice(1), url.origin) : url
    if (!/^\/(?:m\/)?playlist\/?$/.test(page.pathname)) return null
    return playlist('netease', page.searchParams.get('id') ?? '')
  }
  if (url.hostname === 'y.qq.com' || url.hostname === 'i.y.qq.com') {
    const match = url.pathname.match(/^\/(?:n\/ryqq\/playlist|n\/yqq\/playlist|n\/yqq\/playsquare|n\/ryqq\/playsquare|w\/taoge)\/(\d+)(?:\.html)?\/?$/)
    const shared = /\/taoge\.html$/.test(url.pathname) ? url.searchParams.get('id') : null
    return playlist('qq', match?.[1] ?? shared ?? '')
  }
  if (url.hostname === 'open.spotify.com') {
    const match = url.pathname.match(/^\/(?:intl-[\w-]+\/|embed\/)?playlist\/([A-Za-z0-9]+)\/?$/)
    return playlist('spotify', match?.[1] ?? '')
  }
  return { platform: 'audio', url: value }
}

export function parseMusicSource(input?: string, platform?: MusicPlatform): MusicSource | null {
  const value = input?.trim() ?? ''
  if (platform && !value.includes('/')) return playlist(platform, value)
  const parsed = fromUrl(value)
  if (!parsed || (platform && platform !== parsed.platform)) return null
  return parsed
}
