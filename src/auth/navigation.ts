import type { Role } from './types'

// 路由守卫、菜单和登录回跳共用白名单；不能从 token 存在与否推断角色。
export const ADMIN_ROLES: Readonly<Record<string, readonly Role[]>> = {
  '/admin/welcome': [0, 1],
  '/admin/main': [0],
  '/admin/webEdit': [0],
  '/admin/user/list': [0],
  '/admin/article/list': [0, 1],
  '/admin/article/edit': [0, 1],
  '/admin/category/list': [0],
  '/admin/comment/list': [0, 1],
  '/admin/danmaku/list': [0],
  '/admin/resourceList': [0],
  '/admin/loveList': [0],
  '/admin/resourcePathList': [0],
  '/admin/tag/list': [0],
  '/admin/message/list': [0],
  '/admin/moment/list': [0, 1],
}

export const adminHome = (role?: Role): string => role === 0 ? '/admin/main' : '/admin/article/list'
export const canAccessAdmin = (path: string, role?: Role): boolean =>
  role !== undefined && (ADMIN_ROLES[path]?.includes(role) ?? false)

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
