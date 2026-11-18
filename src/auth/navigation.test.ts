import { describe, expect, it } from 'vitest'
import { ADMIN_ROLES, canAccessAdmin, canAccessWeb, safeAdminRedirect } from './navigation'

const FILE_ROUTES = ['/admin/file/list', '/admin/file/recycle', '/admin/file/governance']

describe('文件管理路由白名单', () => {
  it('三个子路由对站长与管理员放行', () => {
    for (const path of FILE_ROUTES) {
      expect(ADMIN_ROLES[path]).toEqual([0, 1])
      expect(canAccessAdmin(path, 0)).toBe(true)
      expect(canAccessAdmin(path, 1)).toBe(true)
    }
  })

  it('普通用户与匿名不可访问', () => {
    for (const path of FILE_ROUTES) {
      expect(canAccessAdmin(path, 2)).toBe(false)
      expect(canAccessAdmin(path, undefined)).toBe(false)
    }
  })

  it('旧地址继续放行以完成重定向', () => {
    expect(canAccessAdmin('/admin/fileList', 1)).toBe(true)
    expect(safeAdminRedirect('/admin/fileList', 1)).toBe('/admin/fileList')
  })

  it('治理页回跳保留 query，未知路径回落工作台', () => {
    expect(safeAdminRedirect('/admin/file/governance?days=7', 0))
      .toBe('/admin/file/governance?days=7')
    expect(safeAdminRedirect('/admin/file/nope', 0)).toBe('/admin/main')
  })
})

const LEARNING_ROUTES = [
  '/admin/learning/accounts',
  '/admin/learning/sync',
  '/admin/learning/essays',
  '/admin/learning/report',
]

describe('后台角色边界', () => {
  it('个人学习数据仅站长可访问', () => {
    for (const path of LEARNING_ROUTES) {
      expect(canAccessAdmin(path, 0), path).toBe(true)
      expect(canAccessAdmin(path, 1), path).toBe(false)
      expect(canAccessAdmin(path, 2), path).toBe(false)
      expect(canAccessAdmin(path, undefined), path).toBe(false)
    }
  })

  it('其他后台路由继续允许管理员使用', () => {
    for (const [path, roles] of Object.entries(ADMIN_ROLES)) {
      if (!LEARNING_ROUTES.includes(path)) expect(roles, path).toContain(1)
    }
  })

  it('管理员不能通过登录回跳进入学习页', () => {
    expect(safeAdminRedirect('/admin/learning/essays?essayId=123', 1)).toBe('/admin/main')
    expect(safeAdminRedirect('/admin/learning/essays?essayId=123', 0))
      .toBe('/admin/learning/essays?essayId=123')
  })
})

describe('前台角色边界', () => {
  it('私密学习页只接受站长角色', () => {
    expect(canAccessWeb([0], 0)).toBe(true)
    expect(canAccessWeb([0], 1)).toBe(false)
    expect(canAccessWeb([0], 2)).toBe(false)
    expect(canAccessWeb([0], undefined)).toBe(false)
  })

  it('未限制角色的登录态页面保留普通用户访问能力', () => {
    expect(canAccessWeb(undefined, 2)).toBe(true)
    expect(canAccessWeb(undefined, undefined)).toBe(false)
  })
})
