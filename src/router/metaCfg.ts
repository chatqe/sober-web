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
 * 页脚渐变遮罩可插拔变体（方案A：枚举 variant，具体 CSS 值封闭在 MyFooter 内部）；
 * fade-* 方向语义沿用旧 gradDir，*-soft 为更长更柔和的淡出档位，none 关闭遮罩层。
 */
export type FooterMask = 'fade-down' | 'fade-up' | 'fade-down-soft' | 'fade-up-soft' | 'none'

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
  mask?: FooterMask
  // 页脚透显封面图底部（与首页顶部大图同源）；与 mask 遮罩变体正交，默认关闭
  cover?: boolean
  visible?: boolean
  surface?: FrontSurface
  // 主题作用域：标 'admin' 的路由（含子路由继承）使用后台独立主题，未标注为前台域
  scope?: ThemeScope
}

// 定义路由元信息接口
interface RouteMetaConfig {
  mask?: FooterMask
  cover?: boolean
  visible?: boolean
  surface?: FrontSurface
}

// 定义路由元信息映射接口
interface RouteMetaMap {
  [key: string]: RouteMetaConfig
}

export const routeMeta: RouteMetaMap = {
    index: {
        surface: 'scenic',
        mask: 'fade-down', // footer 遮罩变体，取值见 FooterMask 契约
        cover: true, // 首页页脚透显顶部大图底部，头尾同图两窗衔接
    },
    moment: {
        // 动态流底部为实色内容底（--background），遮罩需先在上沿接住它再向下淡出，故用 fade-down
        mask: 'fade-down',
    },
    travel: {
        mask: 'fade-up',
    },
    sort: {
        mask: 'fade-up',
    },
    tags: {
        surface: 'reading',
        mask: 'fade-up',
    },
    collection: {
        surface: 'reading',
        mask: 'fade-up',
    },
    category: {
        surface: 'reading',
        mask: 'fade-up',
    },
    timeline: {
        surface: 'reading',
        mask: 'fade-up',
    },
    love: {
        mask: 'fade-down',
    },
    favorite: {
        surface: 'scenic',
        mask: 'fade-up',
    },
    article: {
        surface: 'reading',
        mask: 'fade-up',
    },
    message: {
        mask: 'fade-up',
    },
    danmaku: {
        mask: 'fade-up',
    },
    about: {
        surface: 'reading',
        mask: 'fade-up',
    },
    user: {
        visible: false,
    },
    learningToday: { surface: 'reading', mask: 'fade-up' },
    learningEssays: { surface: 'reading', mask: 'fade-up' },
    learningEssayDetail: { surface: 'reading', mask: 'fade-up' }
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
