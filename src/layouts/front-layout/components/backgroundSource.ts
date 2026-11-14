import type { WallpaperMode } from '@/stores/modules/ui'
import { DESKTOP_WALLPAPERS, MOBILE_WALLPAPERS } from './wallpapers'

/** 后台"前台背景来源"枚举（qs-blog web_info.background_source 同值域） */
export type BackgroundSourceType = 'builtin' | 'randomCover' | 'single' | 'gradient'
export const BACKGROUND_SOURCES: readonly BackgroundSourceType[] = ['builtin', 'randomCover', 'single', 'gradient']

/** 脏值/老后端缺字段一律回退 builtin（规格 §5 向后兼容） */
export function normalizeBackgroundSource(raw: unknown): BackgroundSourceType {
  return BACKGROUND_SOURCES.includes(raw as BackgroundSourceType) ? (raw as BackgroundSourceType) : 'builtin'
}

export interface BackgroundRender {
  kind: 'image' | 'gradient'
  /** kind=gradient 时为空串；渐变本体由 BackgroundLayer 底色层提供 */
  src: string
}

export interface ResolveBackgroundOptions {
  mode: WallpaperMode
  /** webInfo.backgroundSource 原始值（可能 undefined） */
  source: unknown
  randomCover: string[]
  backgroundImage: string
  isDesktop: boolean
  /** 随机索引注入（单测确定性），默认 Math.floor(Math.random()*len) */
  pick?: (len: number) => number
}

/**
 * 单层背景唯一来源解析（规格 §4.1/4.2 决策表）：
 * 壁纸模式（含全屏首页临时横幅视图）→ 内置壁纸池整页；
 * solid → 按后台 backgroundSource，图数据缺失回退渐变。
 */
export function resolveBackground(o: ResolveBackgroundOptions): BackgroundRender {
  const pick = o.pick ?? ((len: number) => Math.floor(Math.random() * len))
  const pool = o.isDesktop ? DESKTOP_WALLPAPERS : MOBILE_WALLPAPERS
  const fromPool = (): BackgroundRender => ({ kind: 'image', src: pool[pick(pool.length)]! })
  if (o.mode !== 'solid') return fromPool()
  switch (normalizeBackgroundSource(o.source)) {
    case 'randomCover':
      return o.randomCover.length ? { kind: 'image', src: o.randomCover[pick(o.randomCover.length)]! } : { kind: 'gradient', src: '' }
    case 'single':
      return o.backgroundImage ? { kind: 'image', src: o.backgroundImage } : { kind: 'gradient', src: '' }
    case 'gradient':
      return { kind: 'gradient', src: '' }
    case 'builtin':
    default:
      return fromPool()
  }
}
