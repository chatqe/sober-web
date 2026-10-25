import { describe, expect, it } from 'vitest'
import { ADMIN_ROLES, canAccessAdmin, safeAdminRedirect } from './navigation'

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
