/**
 * router配置
 *
 * @author sjq
 * @since 2025-12-14 16:28
 */

import type { RouteRecordNormalized } from 'vue-router'

export type FrontSurface = 'reading' | 'scenic'

/** 主题作用域：前后台各自独立记忆主题偏好，互不干扰 */
export type ThemeScope = 'front' | 'admin'

/**
 * 路由 meta 全量字段契约（含 ThemeScope），供 index.ts 显式引用；
 * 类型集中在本文件声明，避免全局扩充把运行时依赖拖进 metaCfg。
 */
export interface AppRouteMeta {
  requiresAuth?: boolean
  // 前台登录态页面专用：与 requiresAuth 分开，后者当前固定按 admin 会话校验
  requiresWebAuth?: boolean
  // 角色集实际类型见 @/auth/types 的 Role（含数值成员），这里不跨模块引入具体类型
  roles?: readonly unknown[]
  gradDir?: 'to top' | 'to bottom'
  visible?: boolean
  surface?: FrontSurface
  // 主题作用域：标 'admin' 的路由（含子路由继承）使用后台独立主题，未标注为前台域
  scope?: ThemeScope
}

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
    },
    learningToday: { surface: 'reading', gradDir },
    learningEssays: { surface: 'reading', gradDir },
    learningEssayDetail: { surface: 'reading', gradDir }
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

/**
 * 主题作用域由路由 meta.scope 决定（后台根与 /admin/verify 已标 scope:'admin'），
 * 未标注一律视为前台域；与 auth/lifecycle 的取域方式保持同一契约。
 */
export function resolveThemeScope(
  matched: readonly Pick<RouteRecordNormalized, 'meta'>[],
): ThemeScope {
  for (let i = matched.length - 1; i >= 0; i--) {
    // RouteMeta 值类型是 unknown，这里按契约取窄
    if (matched[i].meta?.scope as ThemeScope | undefined === 'admin') return 'admin'
  }
  return 'front'
}
