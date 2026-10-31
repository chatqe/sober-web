/**
 * router配置
 *
 * @author sjq
 * @since 2025-12-14 16:28
 */

import type { RouteRecordNormalized } from 'vue-router'

export type FrontSurface = 'reading' | 'scenic'

// 定义渐变方向类型
type GradDir = 'to top' | 'to bottom'

// 定义路由元信息接口
interface RouteMetaConfig {
  gradDir?: GradDir
  visible?: boolean
  surface?: FrontSurface
}

// 定义路由元信息映射接口
interface RouteMetaMap {
  [key: string]: RouteMetaConfig
}

const baseGradDir: GradDir = 'to bottom'
const gradDir: GradDir = 'to top'

export const routeMeta: RouteMetaMap = {
    index: {
        surface: 'scenic',
        gradDir: baseGradDir, // footer 渐变方向
    },
    moment: {
        gradDir,
    },
    travel: {
        gradDir,
    },
    sort: {
        // gradDir: baseGradDir,
        gradDir,
    },
    tags: {
        surface: 'reading',
        gradDir,
    },
    collection: {
        surface: 'reading',
        gradDir,
    },
    category: {
        surface: 'reading',
        gradDir,
    },
    timeline: {
        surface: 'reading',
        gradDir,
    },
    love: {
        gradDir: baseGradDir,
    },
    favorite: {
        surface: 'scenic',
        gradDir,
    },
    article: {
        surface: 'reading',
        gradDir,
    },
    message: {
        gradDir,
    },
    danmaku: {
        gradDir,
    },
    about: {
        surface: 'reading',
        gradDir,
    },
    user: {
        visible: false,
    }
}

/** 页面外观由最深的显式配置决定，未配置的子路由继承父级。 */
export function resolveFrontSurface(
  matched: readonly Pick<RouteRecordNormalized, 'name'>[],
): FrontSurface {
  for (let i = matched.length - 1; i >= 0; i--) {
    const name = matched[i].name
    if (typeof name !== 'string') continue
    const surface = routeMeta[name]?.surface
    if (surface) return surface
  }
  return 'scenic'
}
