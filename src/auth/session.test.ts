import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import axios, { AxiosError } from 'axios'
import type { InternalAxiosRequestConfig } from 'axios'
import { useAuthStore } from '@/stores/modules/auth'
import { SESSION_KEYS, USER_TYPE, USER_TYPE_LABELS } from './types'
import type { AuthSession, Role, SessionScope } from './types'
import { adminHome, canAccessAdmin, safeAdminRedirect } from './navigation'
import { ensureSession, loginSession, logoutSession, VERIFY_COOLDOWN_MS } from './sessionActions'
import { ElMessage } from 'element-plus'
import request from '@/utils/request'
import { handleResponse } from '@/api/client/responseHandler'
import { uploadMedia, sha256Hex } from '@/api/modules/upload'
import { getMomentImage } from '@/api/modules/moment'
import { installSessionLifecycle } from './lifecycle'
import { useAdminTabsStore } from '@/stores/modules/adminTabs'
import { createMemoryHistory, createRouter } from 'vue-router'
import { nextTick } from 'vue'
import router from '@/router'
import { updateSecretInfo, changeUserStatus, updateAdminUser, deleteAdminUser } from '@/api/modules/user'
import type { AdminUserUpdateParams } from '@/api/types/user'

vi.mock('@/layouts/admin-layout/index.vue', () => ({ default: { render: () => null } }))
vi.mock('@/views/admin/dashboard/index.vue', () => ({ default: { render: () => null } }))
vi.mock('@/views/admin/article/List.vue', () => ({ default: { render: () => null } }))
vi.mock('@/views/admin/login/index.vue', () => ({ default: { render: () => null } }))

const { transport } = vi.hoisted(() => ({ transport: vi.fn() }))
vi.mock('element-plus', () => ({ ElMessage: { error: vi.fn(), warning: vi.fn() } }))
vi.mock('axios', async importOriginal => {
  const actual = await importOriginal<typeof import('axios')>()
  return { ...actual, default: Object.assign(actual.default, {
    create: ((create) => (config: any) => create({ ...config, adapter: transport }))(actual.default.create),
  }) }
})

function session(scope: SessionScope, id: string, role: Role, marker: string): AuthSession {
  return { accessToken: marker.repeat(64), sessionId: `${scope}-${marker}`, sessionType: scope === 'web' ? 'WEB' : 'ADMIN',
    issuedAt: 1000, idleExpiresAt: 2000, absoluteExpiresAt: 3000,
    user: { id, username: `${scope}User`, userType: role } }
}
function response(config: InternalAxiosRequestConfig, data: unknown, code = 200) {
  return { data: { code, data }, status: 200, statusText: 'OK', headers: {}, config }
}
function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>(accept => { resolve = accept })
  return { promise, resolve }
}
function both() {
  const auth = useAuthStore()
  auth.accept('web', session('web', '11', 2, 'w'))
  auth.accept('admin', session('admin', '22', 0, 'a'))
  return auth
}

beforeEach(() => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  localStorage.clear()
  setActivePinia(createPinia())
  transport.mockReset()
  transport.mockImplementation(async config => response(config, null))
  axios.defaults.adapter = transport
})

describe('独立状态与角色边界', () => {
  it('角色名称与展示文案保持原有数字编码', () => {
    expect(USER_TYPE).toEqual({ BOSS: 0, ADMIN: 1, NORMAL: 2 })
    expect(Object.values(USER_TYPE).map(role => USER_TYPE_LABELS[role]))
      .toEqual(['Boss', 'Admin', 'Normal'])
  })
  it.each(Object.values(USER_TYPE))('仅已验证的 WEB BOSS 可显示动态发布入口：角色 %s', role => {
    const auth = useAuthStore()
    auth.accept('web', session('web', '11', role, 'w'))
    expect(auth.webIsBoss).toBe(role === USER_TYPE.BOSS)
    auth.clear('web')
    expect(auth.webIsBoss).toBe(false)
  })
  it.each(['unknown', 'loading', 'anonymous', 'unavailable'] as const)(
    '未验证状态 %s 即使残留 BOSS 资料也不能显示动态发布入口', status => {
      const auth = useAuthStore()
      auth.accept('web', session('web', '11', USER_TYPE.BOSS, 'w'))
      auth.web.status = status
      expect(auth.webIsBoss).toBe(false)
    },
  )
  it('仅后台 BOSS 登录不能显示前台动态发布入口', () => {
    const auth = useAuthStore()
    auth.accept('admin', session('admin', '22', USER_TYPE.BOSS, 'a'))
    expect(auth.adminIsOwner).toBe(true)
    expect(auth.webIsBoss).toBe(false)
  })
  it('WEB 角色从 BOSS 变为 ADMIN 时立即收回动态发布权限', () => {
    const auth = useAuthStore()
    auth.accept('web', session('web', '11', USER_TYPE.BOSS, 'w'))
    expect(auth.webIsBoss).toBe(true)
    auth.web.session!.user.userType = USER_TYPE.ADMIN
    expect(auth.webIsBoss).toBe(false)
  })
  it('不同账号共存，ADMIN 身份不能显示 WEB 后台入口', () => {
    const auth = both()
    expect(auth.web.session?.user.id).toBe('11')
    expect(auth.admin.session?.user.id).toBe('22')
    expect(auth.webCanManage).toBe(false)
    expect(auth.adminIsOwner).toBe(true)
    expect(auth.webIsBoss).toBe(false)
    expect(JSON.parse(localStorage.getItem(SESSION_KEYS.web)!)).toEqual({ token: 'w'.repeat(64) })
    auth.clear('admin')
    expect(auth.web.status).toBe('verified')
  })
  it.each([0, 1, 2] as Role[])('WEB 角色 %s 入口仅由已验证会话决定', role => {
    const auth = useAuthStore()
    auth.accept('web', session('web', '11', role, 'w'))
    expect(auth.webCanManage).toBe(role !== 2)
    auth.web.status = 'unknown'
    expect(auth.webCanManage).toBe(false)
  })
  it('持久化 profile 不作为身份，旧单会话被移除', () => {
    localStorage.setItem('authorization', JSON.stringify({ isAdmin: true }))
    localStorage.setItem(SESSION_KEYS.web, JSON.stringify({ token: 'w'.repeat(64), user: { userType: 0 } }))
    const auth = useAuthStore()
    auth.initialize()
    expect(auth.web.status).toBe('unknown')
    expect(auth.web.session).toBeNull()
    expect(auth.webCanManage).toBe(false)
    expect(localStorage.getItem('authorization')).toBeNull()
  })
  it('拒绝 ADMIN 普通用户和跨域响应，不改写现有身份', () => {
    const auth = both()
    expect(() => auth.accept('admin', session('admin', '33', 2, 'x'))).toThrow()
    expect(() => auth.accept('admin', session('web', '33', 0, 'x'))).toThrow()
    expect(auth.admin.session?.user.id).toBe('22')
  })
  it('storage 事件处理前也能拒绝旧快照', () => {
    const auth = both()
    const old = auth.snapshot('web')
    localStorage.setItem(SESSION_KEYS.web, JSON.stringify({ token: 'n'.repeat(64) }))
    expect(auth.clear('web', old)).toBe(false)
    expect(auth.web.token).toBe('n'.repeat(64))
    expect(auth.web.status).toBe('unknown')
    expect(auth.admin.token).toBe('a'.repeat(64))
  })
  it('普通资料更新不能覆盖角色或混入密码', () => {
    const auth = both()
    auth.updateProfile('web', { id: '11', username: 'new', userType: 0, password: 'not-a-real-secret' } as any)
    expect(auth.web.session?.user.username).toBe('new')
    expect(auth.webCanManage).toBe(false)
    expect(auth.web.session?.user).not.toHaveProperty('password')
  })
  it('角色首页、权限白名单与安全回跳一致', () => {
    expect(adminHome(0)).toBe('/admin/main')
    expect(adminHome(1)).toBe('/admin/main')
    expect(canAccessAdmin('/admin/main', 1)).toBe(true)
    expect(canAccessAdmin('/admin/article/list', 2)).toBe(false)
    expect(safeAdminRedirect('/admin/article/edit?id=5', 1)).toBe('/admin/article/edit?id=5')
    for (const path of ['//evil.invalid', 'https://evil.invalid', '/admin/../verify', '/admin\\main', ['/admin/article/list']]) {
      expect(safeAdminRedirect(path, 1)).toBe('/admin/main')
    }
  })
  it('文件管理拆为三个子路由，旧地址仍可重定向', () => {
    expect(router.getRoutes().find(route => route.path === '/admin/fileList')?.redirect)
      .toBe('/admin/file/list')
    expect(router.resolve('/admin/file/list').name).toBe('fileList')
    expect(router.resolve('/admin/file/recycle').name).toBe('fileRecycle')
    expect(router.resolve('/admin/file/governance').name).toBe('fileGovernance')
    expect(canAccessAdmin('/admin/file/governance', 2)).toBe(false)
  })
})

describe('请求凭据与响应隔离', () => {
  it('默认匿名，显式域发对应凭据，缺少 WEB 不回退 ADMIN', async () => {
    const auth = both()
    await request.get('/public', {}, { headers: { Authorization: 'injected' } })
    await request.get('/web', {}, { authScope: 'web' })
    await handleResponse({ url: '/admin', authScope: 'admin' })
    auth.clear('web')
    await request.get('/web', {}, { authScope: 'web' })
    expect(transport.mock.calls.map(([c]) => c.headers.get('Authorization')))
      .toEqual([undefined, 'w'.repeat(64), 'a'.repeat(64), undefined])
  })
  it.each(['web', 'admin'] as SessionScope[])('%s 401 只清对应端', async scope => {
    const auth = both()
    transport.mockImplementationOnce(async config => { throw new AxiosError('unauthorized', 'ERR_BAD_REQUEST', config, null,
      { ...response(config, null, 401), status: 401 }) })
    await expect(request.get('/private', {}, { authScope: scope, silent: true })).rejects.toMatchObject({ status: 401 })
    expect(auth.state(scope).token).toBe('')
    expect(auth.state(scope === 'web' ? 'admin' : 'web').status).toBe('verified')
  })
  it.each([300, 401])('旧业务认证码 %s 保持分域清理', async code => {
    const auth = both()
    transport.mockImplementationOnce(async config => response(config, null, code))
    await expect(request.get('/web', {}, { authScope: 'web', silent: true })).rejects.toMatchObject({ status: code })
    expect(auth.web.token).toBe('')
    expect(auth.admin.token).toBe('a'.repeat(64))
  })
  it('403 不退出，网络错误不删凭据', async () => {
    const auth = both()
    transport.mockImplementationOnce(async config => { throw new AxiosError('forbidden', 'ERR_BAD_REQUEST', config, null,
      { ...response(config, null, 403), status: 403 }) })
    await expect(request.get('/private', {}, { authScope: 'admin', silent: true })).rejects.toMatchObject({ status: 403 })
    transport.mockImplementationOnce(async config => { throw new AxiosError('offline', 'ERR_NETWORK', config) })
    await expect(request.get('/private', {}, { authScope: 'admin', silent: true })).rejects.toThrow()
    expect(auth.admin.token).toBe('a'.repeat(64))
  })
  it.each([200, 401])('旧响应 %s 不能覆盖/清除新登录', async code => {
    const auth = both()
    const gate = deferred<void>()
    transport.mockImplementationOnce(async config => { await gate.promise; return response(config, { old: true }, code) })
    const promise = request.get('/private', {}, { authScope: 'web' })
    expect(transport.mock.calls[0][0].headers.get('Authorization')).toBe('w'.repeat(64))
    auth.accept('web', session('web', '33', 1, 'n'))
    gate.resolve()
    await expect(promise).rejects.toMatchObject({ code: 'ERR_CANCELED' })
    expect(auth.web.session?.user.id).toBe('33')
  })
  it('两套客户端保留 R 信封/解包契约，第三方上传不携带博客 token', async () => {
    both()
    transport.mockImplementation(async config => response(config, { id: 5 }))
    expect(await request.get('/one')).toMatchObject({ code: 200, data: { id: 5 } })
    expect(await handleResponse({ url: '/two' })).toEqual({ id: 5 })
    transport.mockImplementationOnce(async config => ({ ...response(config, null), data: { key: 'image.png' } }))
    expect(await request.uploadQiniu('https://upload.example.invalid', new FormData())).toEqual({ key: 'image.png' })
    expect(transport.mock.calls.at(-1)![0].headers.get('Authorization')).toBeUndefined()
  })
})

describe('登录、退出与被动恢复', () => {
  it('ADMIN 登录失败不改写已有两端身份', async () => {
    const auth = both()
    transport.mockImplementationOnce(async config => response(config, null, 401))
    await expect(loginSession('admin', { account: 'x', password: 'invalid' })).rejects.toThrow()
    expect(auth.admin.session?.user.id).toBe('22')
    expect(auth.web.session?.user.id).toBe('11')
    expect(transport.mock.calls[0][0].headers.get('Authorization')).toBeUndefined()
  })
  it('新登录只撤销当前端被替换会话', async () => {
    const auth = both()
    transport.mockImplementationOnce(async config => response(config, session('admin', '33', 1, 'n')))
    await loginSession('admin', { account: 'new', password: 'encrypted' })
    expect(auth.web.session?.user.id).toBe('11')
    expect(auth.admin.session?.user.id).toBe('33')
    expect(transport.mock.calls[1][0].url).toContain('/admin/user/logout')
    expect(transport.mock.calls[1][0].headers.get('Authorization')).toBe('a'.repeat(64))
  })
  it('过时登录撤销刚签发 token，不污染更新的身份', async () => {
    const auth = both()
    const gate = deferred<void>()
    transport.mockImplementationOnce(async config => { await gate.promise; return response(config, session('web', '33', 1, 'x')) })
    const login = loginSession('web', { account: 'old', password: 'encrypted' })
    auth.accept('web', session('web', '44', 2, 'n'))
    gate.resolve()
    await expect(login).rejects.toMatchObject({ code: 'ERR_CANCELED' })
    expect(auth.web.session?.user.id).toBe('44')
    expect(transport.mock.calls[1][0].headers.get('Authorization')).toBe('x'.repeat(64))
  })
  it('退出先清本地，撤销失败仍保留另一端', async () => {
    const auth = both()
    transport.mockRejectedValueOnce(new Error('offline'))
    const logout = logoutSession('web')
    expect(auth.web.token).toBe('')
    await expect(logout).rejects.toThrow('本地已退出')
    expect(auth.admin.session?.user.id).toBe('22')
  })
  it('恢复去重且被动，不签发/替换 token', async () => {
    const auth = both()
    auth.admin.status = 'unknown'
    transport.mockImplementationOnce(async config => response(config, { ...session('admin', '22', 0, 'a'), accessToken: undefined }))
    const first = ensureSession('admin')
    const second = ensureSession('admin')
    expect(first).toBe(second)
    expect(await first).toBe(true)
    expect(transport).toHaveBeenCalledTimes(1)
    expect(transport.mock.calls[0][0].headers.get('X-Session-Activity')).toBe('passive')
    expect(auth.admin.token).toBe('a'.repeat(64))
  })
  it('恢复网络失败隐藏身份但保留凭据；冷却期内短路，冷却过期后可重试', async () => {
    const auth = both()
    const now = vi.spyOn(Date, 'now').mockReturnValue(1_000_000)
    transport.mockImplementationOnce(async config => { throw new AxiosError('offline', 'ERR_NETWORK', config) })
    expect(await ensureSession('admin', true)).toBe(false)
    expect(auth.admin.status).toBe('unavailable')
    expect(auth.admin.session).toBeNull()
    expect(auth.admin.token).toBe('a'.repeat(64))
    // 冷却窗口内的重复调用（含 force）直接短路，不再发请求
    now.mockReturnValue(1_000_000 + VERIFY_COOLDOWN_MS - 1)
    expect(await ensureSession('admin', true)).toBe(false)
    expect(transport).toHaveBeenCalledTimes(1)
    // 冷却过期后恢复可再次校验成功
    now.mockReturnValue(1_000_000 + VERIFY_COOLDOWN_MS + 1)
    transport.mockImplementationOnce(async config => response(config, session('admin', '22', 0, 'a')))
    expect(await ensureSession('admin', true)).toBe(true)
    now.mockRestore()
  })
  it('登录状态校验失败提示在冷却窗口内去重', async () => {
    const auth = both()
    const warn = ElMessage.warning as unknown as ReturnType<typeof vi.fn>
    warn.mockClear()
    const now = vi.spyOn(Date, 'now').mockReturnValue(2_000_000)
    transport.mockImplementationOnce(async config => response(config, null, 500))
    expect(await ensureSession('admin', true)).toBe(false)
    expect(warn).toHaveBeenCalledTimes(1)
    // 另一端（web）在冷却窗口内同类失败不再弹提示
    transport.mockImplementationOnce(async config => response(config, null, 500))
    expect(await ensureSession('web', true)).toBe(false)
    expect(warn).toHaveBeenCalledTimes(1)
    now.mockRestore()
  })
})

describe('安全事件本地撤销', () => {
  it('改密只清当前账号，不清另一端不同账号', async () => {
    const auth = both()
    await updateSecretInfo({ flag: 3 })
    expect(auth.web.status).toBe('anonymous')
    expect(auth.admin.session?.user.id).toBe('22')
  })
  it('同一用户的两端会话改密后同时清理', async () => {
    const auth = both()
    auth.accept('admin', session('admin', '11', 1, 'a'))
    await updateSecretInfo({ flag: 3 })
    expect(auth.web.status).toBe('anonymous')
    expect(auth.admin.status).toBe('anonymous')
  })
  it('冻结目标账号时不清理期间成功登录的新 WEB 会话', async () => {
    const auth = both()
    const gate = deferred<void>()
    transport.mockImplementationOnce(async config => { await gate.promise; return response(config, null) })
    const mutation = changeUserStatus({ userId: '11', flag: false })
    auth.accept('web', session('web', '33', 2, 'n'))
    gate.resolve()
    await mutation
    expect(auth.web.session?.user.id).toBe('33')
    expect(auth.admin.session?.user.id).toBe('22')
  })
})

describe('后台用户编辑权限与会话', () => {
  const form = (id = '11'): AdminUserUpdateParams => ({
    id, username: '新用户名', phoneNumber: '', email: '', avatar: '', gender: 0,
    introduction: '', admire: '', userType: 2, userStatus: 1,
  })
  it.each([
    [0, 0, true], [0, 1, true], [0, 2, true],
    [1, 0, false], [1, 1, true], [1, 2, true],
    [2, 0, false], [2, 1, false], [2, 2, false],
  ])('操作者 %s 编辑目标 %s：%s', (operator, target, allowed) => {
    const auth = both()
    // 注入异常残留角色，验证 Normal 即便绕过正常登录也没有编辑权限。
    auth.admin.session!.user.userType = operator as Role
    expect(auth.adminCanEditUser(target as number)).toBe(allowed)
    expect(auth.adminEditableUserTypes.some(role => role === target)).toBe(allowed)
    expect(auth.adminCanEditUser(-1)).toBe(false)
  })
  it.each(['unknown', 'loading', 'anonymous', 'unavailable'] as const)('未验证状态 %s 不能编辑', status => {
    const auth = both()
    auth.admin.status = status
    expect(auth.adminEditableUserTypes).toEqual([])
    expect(auth.adminCanEditUser(2)).toBe(false)
  })
  it('WEB Boss 不能借给后台编辑使用', () => {
    const auth = useAuthStore()
    auth.accept('web', session('web', '11', 0, 'w'))
    expect(auth.adminCanEditUser(2)).toBe(false)
  })
  it('编辑使用 ADMIN 会话，ID 与数字码原样传递，支持清空资料', async () => {
    both()
    transport.mockImplementationOnce(async config => response(config, false))
    await updateAdminUser(form('9007199254740993'))
    const config = transport.mock.calls[0][0]
    expect(config.url).toBe('/admin/user/update')
    expect(config.method).toBe('post')
    expect(config.headers.get('Authorization')).toBe('a'.repeat(64))
    expect(JSON.parse(config.data)).toEqual(form('9007199254740993'))
  })
  it('仅资料更新不清理登录，更新对应用户资料但不从表单改角色', async () => {
    const auth = both()
    transport.mockImplementationOnce(async config => response(config, false))
    await updateAdminUser({ ...form(), userType: 0 })
    expect(auth.web.status).toBe('verified')
    expect(auth.web.session!.user.username).toBe('新用户名')
    expect(auth.web.session!.user.userType).toBe(2)
    expect(auth.admin.session!.user.username).toBe('adminUser')
  })
  it('角色或状态变更仅清理目标账号会话', async () => {
    const auth = both()
    transport.mockImplementationOnce(async config => response(config, true))
    await updateAdminUser(form())
    expect(auth.web.status).toBe('anonymous')
    expect(auth.admin.status).toBe('verified')
  })
  it.each(['phoneNumber', 'email'] as const)('修改 %s 透传字段并按服务端结果撤销目标双域会话', async field => {
    const auth = both()
    auth.accept('admin', session('admin', '11', 1, 'a'))
    const request = { ...form(), [field]: field === 'phoneNumber' ? '13800138000' : 'user@example.com' }
    transport.mockImplementationOnce(async config => response(config, true))
    await updateAdminUser(request)
    expect(JSON.parse(transport.mock.calls[0][0].data)).toEqual(request)
    expect(auth.web.status).toBe('anonymous')
    expect(auth.admin.status).toBe('anonymous')
  })
  it('联系方式冲突时不清理会话或改变原资料', async () => {
    const auth = both()
    auth.web.session!.user.email = 'old@example.com'
    transport.mockImplementationOnce(async config => response(config, null, 400))
    await expect(updateAdminUser({ ...form(), email: 'other@example.com' })).rejects.toBeTruthy()
    expect(auth.web.status).toBe('verified')
    expect(auth.web.session!.user.email).toBe('old@example.com')
  })
  it('编辑当前同账号时清理前后台两端会话', async () => {
    const auth = both()
    auth.accept('admin', session('admin', '11', 1, 'a'))
    transport.mockImplementationOnce(async config => response(config, true))
    await updateAdminUser(form())
    expect(auth.web.status).toBe('anonymous')
    expect(auth.admin.status).toBe('anonymous')
  })
  it('删除使用 ADMIN 身份并保持大ID字符串，不清理其他账号', async () => {
    const auth = both()
    const userId = '9007199254740993'
    auth.accept('web', session('web', userId, 2, 'w'))
    await deleteAdminUser(userId)
    const config = transport.mock.calls[0][0]
    expect(config.url).toBe(`/admin/user/${userId}`)
    expect(config.method).toBe('delete')
    expect(config.headers.get('Authorization')).toBe('a'.repeat(64))
    expect(auth.web.status).toBe('anonymous')
    expect(auth.admin.status).toBe('verified')
  })
  it('删除被拒绝时保留目标账号登录', async () => {
    const auth = both()
    transport.mockImplementationOnce(async config => response(config, null, 403))
    await expect(deleteAdminUser('11')).rejects.toBeTruthy()
    expect(auth.web.status).toBe('verified')
  })
  it('删除期间新登录的账号不受旧响应影响', async () => {
    const auth = both()
    const gate = deferred<void>()
    transport.mockImplementationOnce(async config => { await gate.promise; return response(config, null) })
    const mutation = deleteAdminUser('11')
    await vi.waitFor(() => expect(transport).toHaveBeenCalledTimes(1))
    auth.accept('web', session('web', '33', 2, 'n'))
    gate.resolve()
    await mutation
    expect(auth.web.session!.user.id).toBe('33')
  })
  it('拒绝编辑不清理目标会话或回填资料', async () => {
    const auth = both()
    transport.mockImplementationOnce(async config => response(config, null, 403))
    await expect(updateAdminUser(form())).rejects.toBeTruthy()
    expect(auth.web.status).toBe('verified')
    expect(auth.web.session!.user.username).toBe('webUser')
  })
  it.each([false, true])('旧编辑响应（撤销=%s）不影响新登录的用户', async revoked => {
    const auth = both()
    const gate = deferred<void>()
    transport.mockImplementationOnce(async config => { await gate.promise; return response(config, revoked) })
    const mutation = updateAdminUser(form())
    await vi.waitFor(() => expect(transport).toHaveBeenCalledTimes(1))
    auth.accept('web', session('web', '33', 2, 'n'))
    gate.resolve()
    await mutation
    expect(auth.web.session!.user.id).toBe('33')
    expect(auth.web.session!.user.username).toBe('webUser')
  })
})

describe('实际路由守卫与跨标签页同步', () => {
  it('后台登录页独立于受保护布局，旧链接保留回跳参数', async () => {
    const route = router.resolve('/admin/verify')
    expect(route.name).toBe('verify')
    expect(route.matched.some(record => record.meta.requiresAuth)).toBe(false)
    expect(route.matched).toHaveLength(1)
    await router.push('/verify?redirect=/admin/user/list#login')
    expect(router.currentRoute.value.path).toBe('/admin/verify')
    expect(router.currentRoute.value.query.redirect).toBe('/admin/user/list')
    expect(router.currentRoute.value.hash).toBe('#login')
    expect(document.title).toBe('SoberUP-Admin')
    expect(transport).not.toHaveBeenCalled()
  })
  it('已登录账号访问新登录页安全回跳，不能回跳登录页自身', async () => {
    both()
    transport.mockImplementation(async config => response(config, session('admin', '22', 0, 'a')))
    await router.push('/admin/verify?redirect=/admin/main')
    expect(router.currentRoute.value.path).toBe('/admin/main')
    expect(safeAdminRedirect('/admin/verify', 0)).toBe('/admin/main')
    expect(safeAdminRedirect('/verify', 0)).toBe('/admin/main')
  })
  it('WEB 站长不能替代 ADMIN 登录，ADMIN 管理员登录后直接进报表页', async () => {
    const auth = useAuthStore()
    auth.accept('web', session('web', '11', 0, 'w'))
    await router.push('/admin')
    expect(router.currentRoute.value.path).toBe('/admin/verify')
    auth.accept('admin', session('admin', '22', 1, 'a'))
    transport.mockImplementation(async config => response(config, session('admin', '22', 1, 'a')))
    await router.push('/admin')
    expect(router.currentRoute.value.path).toBe('/admin/main')
    await router.push('/admin/main')
    expect(router.currentRoute.value.path).toBe('/admin/main')
    expect(transport.mock.calls.every(([config]) => config.url === '/admin/user/session')).toBe(true)
    expect(auth.web.session?.user.id).toBe('11')
  })
  it.each([
    ['/admin/main', 'local'], ['/admin/main', 'storage'],
    ['/admin/verify?redirect=/admin/main', 'local'], ['/admin/verify?redirect=/admin/main', 'storage'],
  ])('身份恢复完成与导航之间退出：%s / %s', async (target, source) => {
    await router.push('/admin/verify?case=before-race')
    const auth = both()
    auth.admin.status = 'unknown'
    transport.mockImplementation(async config => response(config, session('admin', '22', 0, 'a')))
    const restore = auth.restore.bind(auth)
    const spy = vi.spyOn(auth, 'restore').mockImplementation((snapshot, result) => {
      const accepted = restore(snapshot, result)
      // 模拟恢复 Promise 已成功、守卫尚未继续执行的间隙发生退出。
      queueMicrotask(() => source === 'local' ? auth.clear('admin') : localStorage.removeItem(SESSION_KEYS.admin))
      return accepted
    })
    const removeErrorListener = router.onError(() => {})
    try {
      await expect(router.push(target)).resolves.toBeUndefined()
      expect(router.currentRoute.value.path).toBe('/admin/verify')
      expect(auth.admin.session).toBeNull()
      expect(auth.web.session?.user.id).toBe('11')
    } finally {
      spy.mockRestore()
      removeErrorListener()
    }
  })
  it('跨标签页切换 ADMIN，清除旧 tabs 并以被动请求恢复身份', async () => {
    const auth = both()
    const view = { render: () => null }
    const isolated = createRouter({ history: createMemoryHistory(), routes: [
      { path: '/admin/main', component: view, meta: { requiresAuth: true } },
      { path: '/admin/article/list', component: view, meta: { requiresAuth: true } },
      { path: '/admin/verify', component: view },
    ] })
    await isolated.push('/admin/main')
    const tabs = useAdminTabsStore()
    tabs.initFromRoute(isolated.currentRoute.value)
    const dispose = installSessionLifecycle(isolated)
    try {
      const gate = deferred<void>()
      transport.mockImplementationOnce(async config => { await gate.promise; return response(config, session('admin', '33', 1, 'n')) })
      localStorage.setItem(SESSION_KEYS.admin, JSON.stringify({ token: 'n'.repeat(64) }))
      window.dispatchEvent(new StorageEvent('storage', { key: SESSION_KEYS.admin, storageArea: localStorage }))
      await nextTick()
      expect(tabs.tabs).toEqual([])
      expect(auth.admin.session).toBeNull()
      expect(auth.web.session?.user.id).toBe('11')
      gate.resolve()
      await vi.waitFor(() => expect(auth.admin.session?.user.id).toBe('33'))
      expect(isolated.currentRoute.value.path).toBe('/admin/main')
      expect(transport.mock.calls[0][0].headers.get('X-Session-Activity')).toBe('passive')
      localStorage.removeItem(SESSION_KEYS.web)
      window.dispatchEvent(new StorageEvent('storage', { key: SESSION_KEYS.web, storageArea: localStorage }))
      await nextTick()
      expect(auth.web.status).toBe('anonymous')
      expect(isolated.currentRoute.value.path).toBe('/admin/main')
      localStorage.removeItem(SESSION_KEYS.admin)
      window.dispatchEvent(new StorageEvent('storage', { key: SESSION_KEYS.admin, storageArea: localStorage }))
      await vi.waitFor(() => expect(isolated.currentRoute.value.path).toBe('/admin/verify'))
      expect(tabs.tabs).toEqual([])
    } finally { dispose() }
  })
})

describe('非公开动态配图', () => {
  it('使用前台会话被动读取图片，URL 不包含令牌', async () => {
    both()
    const blob = new Blob(['png'], { type: 'image/png' })
    transport.mockImplementationOnce(async config => ({ ...response(config, null), data: blob }))
    const result = await getMomentImage('10', '9007199254740993', new AbortController().signal)
    expect(result).toBe(blob)
    const req = transport.mock.calls[0][0]
    expect(req.url).toBe('/moment/10/images/9007199254740993')
    expect(req.headers.get('Authorization')).toBe('w'.repeat(64))
    expect(req.headers.get('X-Session-Activity')).toBe('passive')
    expect(req.responseType).toBe('blob')
  })

  it('拒绝用错误信封或 HTML 作为图片', async () => {
    both()
    for (const type of ['text/html', 'application/json', 'image/svg+xml']) {
      transport.mockImplementationOnce(async config => ({ ...response(config, null), data: new Blob(['error'], { type }) }))
      await expect(getMomentImage('10', '20', new AbortController().signal)).rejects.toThrow()
    }
  })
})

describe('上传身份链', () => {
  const file = () => new File(['image'], 'image.png', { type: 'image/png' })
  const KEY = 'cover/22/202610/01HX8Z3Q4K5M6N7P8R9S0T2VW3.png'
  // 服务端下发 Key 与凭证，前端不得自造路径
  const credential = (config: InternalAxiosRequestConfig, key = KEY) =>
    response(config, { storeType: 'qiniu', token: 'upload-token', key,
      downloadUrl: 'https://cdn.example.invalid/', insertOnly: 1, hashAlgo: 'sha256' })
  const tokenRequest = () => transport.mock.calls[0][0]
  const tokenPayload = () => JSON.parse(tokenRequest().data)

  it('WEB 本地上传不借站长 ADMIN 权限', async () => {
    both()
    await expect(uploadMedia(file(), 'web', 'avatar', 'local', '', '')).rejects.toThrow('站长后台会话')
    expect(transport).not.toHaveBeenCalled()
  })
  it('后台本地上传的路径来自服务端凭证，返回实际字符串 URL', async () => {
    both()
    transport.mockImplementationOnce(async config => credential(config))
    transport.mockImplementationOnce(async config => response(config, '/image.png'))
    const result = await uploadMedia(file(), 'admin', 'article-cover', 'local', '', '')
    expect(result.url).toBe('/image.png')
    expect(tokenRequest().url).toBe('/file/uploadToken')
    expect(tokenPayload()).toEqual({ scene: 'article-cover', originalName: 'image.png',
      mimeType: 'image/png', fileSize: 5 })
    const upload = transport.mock.calls[1][0]
    expect(upload.url).toBe('/file/admin/upload')
    expect(upload.headers.get('Authorization')).toBe('a'.repeat(64))
    expect(upload.data.get('key')).toBe(KEY)
    expect(upload.data.get('relativePath')).toBe('cover/22/202610/')
    expect(upload.data.get('originalName')).toBe('01HX8Z3Q4K5M6N7P8R9S0T2VW3.png')
  })
  it('站长七牛上传按当前资源契约登记元数据', async () => {
    both()
    transport.mockImplementationOnce(async config => credential(config))
    transport.mockImplementationOnce(async config => ({ ...response(config, null), data: { key: KEY } }))
    transport.mockImplementationOnce(async config => response(config, { id: '9007199254740993' }))
    const result = await uploadMedia(file(), 'admin', 'article-cover', 'qiniu', 'https://upload.example.invalid', 'https://cdn.example.invalid/')
    expect(result.fileId).toBe('9007199254740993')
    expect(result.url).toBe(`https://cdn.example.invalid/${KEY}`)
    expect(tokenPayload().scene).toBe('article-cover')
    const config = transport.mock.calls[2][0]
    expect(config.url).toBe('/file/admin/save')
    expect(config.headers.get('Authorization')).toBe('a'.repeat(64))
    const payload = JSON.parse(config.data)
    expect(payload).toMatchObject({ originalName: 'image.png', storagePath: KEY,
      fileSize: 5, mimeType: 'image/png', thirdPartyName: 3,
      cdnDomain: 'https://cdn.example.invalid/', scene: 'article-cover' })
    expect(payload.fileHash).toMatch(/^[0-9a-f]{64}$/)
  })
  it('scene 直传：uploadMedia 不再映射前缀，原样作为 scene 下发', async () => {
    both()
    transport.mockImplementationOnce(async config => credential(config))
    transport.mockImplementationOnce(async config => ({ ...response(config, null), data: { key: KEY } }))
    // moment-image 不在旧的 SCENE_BY_PREFIX 表里，若仍走映射会落 unknown；直传则应原样下发
    await uploadMedia(file(), 'web', 'moment-image', 'qiniu', 'https://upload.example.invalid', 'https://cdn.example.invalid/')
    expect(tokenPayload().scene).toBe('moment-image')
  })
  it('登记前在浏览器内计算 SHA-256', async () => {
    const digest = await sha256Hex(new File(['abc'], 'a.txt', { type: 'text/plain' }))
    expect(digest).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
  })
  it.each([
    ['https://cdn.example.invalid', 'cover/image.png', 'https://cdn.example.invalid/', 'https://cdn.example.invalid/cover/image.png'],
    ['https://cdn.example.invalid/assets/', '/cover/image.png', 'https://cdn.example.invalid/assets/', 'https://cdn.example.invalid/assets/cover/image.png'],
    // 调用方未提供 CDN 前缀时回退服务端下发的 downloadUrl
    ['', 'cover/image.png', 'https://cdn.example.invalid/', 'https://cdn.example.invalid/cover/image.png'],
  ])('CDN 前缀 %s 与存储路径分开登记', async (domain, key, expectedDomain, expectedUrl) => {
    both()
    transport.mockImplementationOnce(async config => credential(config, key))
    transport.mockImplementationOnce(async config => ({ ...response(config, null), data: { key } }))
    const result = await uploadMedia(file(), 'admin', 'article-cover', 'qiniu', 'https://upload.example.invalid', domain)
    expect(result.url).toBe(expectedUrl)
    expect(JSON.parse(transport.mock.calls[2][0].data)).toMatchObject({ cdnDomain: expectedDomain, storagePath: key })
  })
  it.each(['web', 'admin'] as SessionScope[])('%s 非站长上传用自身会话登记资源', async scope => {
    const auth = both()
    if (scope === 'admin') auth.accept('admin', session('admin', '22', 1, 'a'))
    transport.mockImplementationOnce(async config => credential(config))
    transport.mockImplementationOnce(async config => ({ ...response(config, null), data: { key: 'image.png' } }))
    const result = await uploadMedia(file(), scope, 'article-cover', 'qiniu', 'https://upload.example.invalid', 'https://cdn.example.invalid/')
    // 两端都带自己的会话登记，不借用另一端权限：C 端走 /file/register，后台管理员(ADMIN) 走 /file/admin/save
    expect(result.registered).toBe(true)
    expect(transport).toHaveBeenCalledTimes(3)
    expect(transport.mock.calls[0][0].headers.get('Authorization')).toBe((scope === 'web' ? 'w' : 'a').repeat(64))
    expect(transport.mock.calls[1][0].headers.get('Authorization')).toBeUndefined()
    expect(transport.mock.calls[2][0].url).toBe(scope === 'web' ? '/file/register' : '/file/admin/save')
    expect(transport.mock.calls[2][0].headers.get('Authorization')).toBe((scope === 'web' ? 'w' : 'a').repeat(64))
  })
  it('七牛凭证请求后切号，不发第三方上传', async () => {
    const auth = both()
    const gate = deferred<void>()
    transport.mockImplementationOnce(async config => { await gate.promise; return credential(config) })
    const upload = uploadMedia(file(), 'web', 'avatar', 'qiniu', 'https://upload.example.invalid', 'https://cdn.example.invalid/')
    // 压缩是凭证请求前的异步步骤，等请求真正发出后再切号
    await vi.waitFor(() => expect(transport).toHaveBeenCalledTimes(1))
    auth.accept('web', session('web', '33', 2, 'n'))
    gate.resolve()
    await expect(upload).rejects.toMatchObject({ code: 'ERR_CANCELED' })
    expect(transport).toHaveBeenCalledTimes(1)
  })
  it('第三方返回期间切号，旧上传不能登记资源或回填', async () => {
    const auth = both()
    const gate = deferred<void>()
    transport.mockImplementationOnce(async config => credential(config))
    transport.mockImplementationOnce(async config => { await gate.promise; return { ...response(config, null), data: { key: 'image.png' } } })
    const upload = uploadMedia(file(), 'admin', 'article-cover', 'qiniu', 'https://upload.example.invalid', 'https://cdn.example.invalid/')
    await vi.waitFor(() => expect(transport).toHaveBeenCalledTimes(2))
    auth.accept('admin', session('admin', '33', 0, 'n'))
    gate.resolve()
    await expect(upload).rejects.toMatchObject({ code: 'ERR_CANCELED' })
    expect(transport).toHaveBeenCalledTimes(2)
  })
  it('服务端拒绝白名单外场景时不发起上传', async () => {
    both()
    transport.mockImplementationOnce(async config => response(config, null, 500))
    await expect(uploadMedia(file(), 'web', 'avatar', 'qiniu', 'https://upload.example.invalid', 'https://cdn.example.invalid/'))
      .rejects.toBeTruthy()
    expect(transport).toHaveBeenCalledTimes(1)
    expect(tokenRequest().url).toBe('/file/uploadToken')
  })
  it('cfbed 走后端代理：只调 /file/proxyUpload，不请求 uptoken、不直连图床', async () => {
    both()
    transport.mockImplementationOnce(async config =>
      response(config, { id: '1', storagePath: 'article-cover/202611/abc.png',
        cdnDomain: 'https://img.soberup.top/file/', thirdPartyName: 7 }))
    const result = await uploadMedia(file(), 'web', 'article-cover', 'cfbed', '', '')
    expect(result.fileId).toBe('1')
    // 只发一次请求：绝不先申请七牛 uptoken，也绝不直连 cfbed 主机
    expect(transport).toHaveBeenCalledTimes(1)
    const req = transport.mock.calls[0][0]
    expect(req.url).toBe('/file/proxyUpload')
    expect(req.headers.get('Authorization')).toBe('w'.repeat(64))
    expect(req.data).toBeInstanceOf(FormData)
    expect(req.data.get('scene')).toBe('article-cover')
    expect(req.data.get('file')).toBeTruthy()
    const urls = transport.mock.calls.map(call => call[0].url)
    expect(urls).not.toContain('/file/uploadToken')
    expect(result.registered).toBe(true)
    expect(result.url).toBe('https://img.soberup.top/file/article-cover/202611/abc.png')
  })
})
