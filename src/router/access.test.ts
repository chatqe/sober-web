import { beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({
  guard: undefined as undefined | ((to: any) => Promise<unknown>),
  routes: [] as any[],
  web: { status: 'verified', session: { user: { userType: 0 } } as any },
  admin: { status: 'verified', session: { user: { userType: 0 } } as any },
  readStorage: vi.fn(),
  openAuthModal: vi.fn(),
  ensureSession: vi.fn(),
}))

vi.mock('vue-router', () => ({
  createWebHistory: () => ({}),
  createRouter: ({ routes }: { routes: any[] }) => {
    state.routes = routes
    return {
      beforeEach: (guard: typeof state.guard) => { state.guard = guard },
      afterEach: vi.fn(),
    }
  },
}))
vi.mock('@/stores', () => ({
  useAuthStore: () => state,
  useUiStore: () => ({ openAuthModal: state.openAuthModal }),
}))
vi.mock('@/auth/sessionActions', () => ({ ensureSession: state.ensureSession }))

import './index'
import { resolveFrontSurface } from './metaCfg'

describe('学习页面路由注册', () => {
  it.each(['/learning', '/learning/essays', '/learning/essays/:id'])('前台 %s 只允许 WEB 站长并使用阅读外观', path => {
    const route = state.routes.find(route => route.path === '/')!.children.find((route: any) => route.path === path)
    expect(route).toBeDefined()
    expect(route.meta).toMatchObject({ requiresWebAuth: true, roles: [0] })
    expect(route.meta.requiresAuth).not.toBe(true)
    expect(resolveFrontSurface([{ name: route.name }])).toBe('reading')
  })

  it.each(['accounts', 'sync', 'essays'])('后台 learning/%s 注册为站长专属', section => {
    const root = state.routes.find(route => route.path === '/admin')!
    const route = root.children.find((route: any) => route.path === `learning/${section}`)
    expect(route).toBeDefined()
    expect(root.meta.requiresAuth).toBe(true)
    expect(route.meta.roles).toEqual([0])
  })
})

const learningTarget = () => ({
  path: '/learning',
  fullPath: '/learning',
  matched: [],
  meta: { requiresWebAuth: true, roles: [0] },
})

beforeEach(() => {
  state.web.status = 'verified'
  state.web.session = { user: { userType: 0 } }
  state.admin.status = 'verified'
  state.admin.session = { user: { userType: 0 } }
  state.ensureSession.mockResolvedValue(true)
})

describe('学习页面的实际路由守卫', () => {
  it.each([1, 2])('后台站长身份不能代替前台角色 %s', async role => {
    state.web.session.user.userType = role
    expect(await state.guard!(learningTarget())).toEqual({ path: '/' })
    expect(state.ensureSession).toHaveBeenCalledWith('web')
    expect(state.ensureSession).not.toHaveBeenCalledWith('admin', true)
  })

  it('只有后台已登录时仍然要求前台登录', async () => {
    state.web.status = 'anonymous'
    state.web.session = null
    state.ensureSession.mockResolvedValue(false)
    expect(await state.guard!(learningTarget())).toEqual({ path: '/' })
    expect(state.openAuthModal).toHaveBeenCalledWith('/learning')
  })

  it('前台站长无需后台会话即可进入学习页', async () => {
    state.admin.status = 'anonymous'
    state.admin.session = null
    expect(await state.guard!(learningTarget())).toBe(true)
    expect(state.openAuthModal).not.toHaveBeenCalled()
  })

  it('个人中心继续允许普通前台用户进入', async () => {
    state.web.session.user.userType = 2
    expect(await state.guard!({
      path: '/user', fullPath: '/user', matched: [], meta: { requiresWebAuth: true },
    })).toBe(true)
  })
})
