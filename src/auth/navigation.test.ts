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

// P3 守卫：后台路由白名单必须放行管理员（role=1）。
// 后端 @LoginCheck 口径已按“管理员可用”对齐（见 qs-blog docs/ADMIN路由鉴权一致性矩阵），
// 若有人把某条改回 [0]（仅站长），前端守卫会先把管理员挡在门外、复现“权限不足”类漂移。
describe('ADMIN_ROLES 全量守卫', () => {
  it('每条后台路由的白名单都包含管理员(1)', () => {
    for (const [path, roles] of Object.entries(ADMIN_ROLES)) {
      expect(roles, path).toContain(1)
    }
  })
})
