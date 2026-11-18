import type { Role } from './types'

// 路由守卫、菜单和登录回跳共用白名单；不能从 token 存在与否推断角色。
export const ADMIN_ROLES: Readonly<Record<string, readonly Role[]>> = {
  '/admin/main': [0, 1],
  '/admin/webEdit': [0, 1],
  '/admin/user/list': [0, 1],
  '/admin/article/list': [0, 1],
  '/admin/article/edit': [0, 1],
  '/admin/article/draft': [0, 1],
  '/admin/category/list': [0, 1],
  '/admin/comment/list': [0, 1],
  '/admin/danmaku/list': [0, 1],
  // 旧地址保留：/admin/fileList 重定向到 /admin/file/list，登录回跳白名单仍需放行
  '/admin/fileList': [0, 1],
  '/admin/file/list': [0, 1],
  '/admin/file/recycle': [0, 1],
  '/admin/file/governance': [0, 1],
  '/admin/loveList': [0, 1],
  '/admin/resourcePathList': [0, 1],
  '/admin/tag/list': [0, 1],
  '/admin/emoji/list': [0, 1],
  '/admin/message/list': [0, 1],
  '/admin/moment/list': [0, 1],
  '/admin/operLog/list': [0, 1],
  '/admin/learning/accounts': [0],
  '/admin/learning/sync': [0],
  '/admin/learning/essays': [0],
  '/admin/learning/report': [0],
}

export const adminHome = (_role?: Role): string => '/admin/main'
export const canAccessAdmin = (path: string, role?: Role): boolean =>
  role !== undefined && (ADMIN_ROLES[path]?.includes(role) ?? false)

export const canAccessWeb = (roles: readonly Role[] | undefined, role?: Role): boolean =>
  role !== undefined && (roles === undefined || roles.includes(role))

export function safeAdminRedirect(value: unknown, role: Role): string {
  const fallback = adminHome(role)
  if (typeof value !== 'string' || !value.startsWith('/admin/')
    || /[\\\u0000-\u0020]/.test(value)) return fallback
  try {
    const url = new URL(value, 'https://local.invalid')
    if (url.origin !== 'https://local.invalid' || !canAccessAdmin(url.pathname, role)) return fallback
    return url.pathname + url.search + url.hash
  } catch { return fallback }
}
