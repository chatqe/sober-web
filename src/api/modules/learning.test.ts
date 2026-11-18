import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useAuthStore } from '@/stores/modules/auth'
import type { InternalAxiosRequestConfig } from 'axios'

const { transport, errorToast } = vi.hoisted(() => ({ transport: vi.fn(), errorToast: vi.fn() }))
vi.mock('element-plus', () => ({ ElMessage: { error: errorToast, warning: vi.fn() } }))
vi.mock('axios', async importOriginal => {
  const actual = await importOriginal<typeof import('axios')>()
  return { ...actual, default: Object.assign(actual.default, {
    create: ((create) => (config: any) => create({ ...config, adapter: transport }))(actual.default.create),
  }) }
})

import { learningWebApi, learningAdminApi } from './learning'

const largeId = '9007199254741099'
let requests: InternalAxiosRequestConfig[]
let responseData: unknown
let responseCode: number
let responseMsg: string

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
  const auth = useAuthStore()
  for (const scope of ['web', 'admin'] as const) {
    auth.accept(scope, {
      accessToken: (scope === 'web' ? 'w' : 'a').repeat(64), sessionId: scope, sessionType: scope === 'web' ? 'WEB' : 'ADMIN',
      issuedAt: 1000, idleExpiresAt: 2000, absoluteExpiresAt: 3000, user: { id: '1', username: 'owner', userType: 0 },
    })
  }
  requests = []
  responseData = { id: largeId }
  responseCode = 200
  responseMsg = '墨墨同步失败'
  errorToast.mockClear()
  transport.mockImplementation(async config => {
    requests.push(config)
    return { data: { code: responseCode, data: responseData, msg: responseMsg }, status: 200, statusText: 'OK', headers: {}, config }
  })
})

const cases = [
  ['web', 'get', '/learning/context', () => learningWebApi.context(), undefined],
  ['web', 'post', '/learning/essays/drafts', () => learningWebApi.createDraft(largeId), { snapshotId: largeId }],
  ['web', 'get', '/learning/essays', () => learningWebApi.listEssays({ accountId: largeId, pageNum: '2', pageSize: '10' }), undefined],
  ['web', 'get', `/learning/essays/${largeId}`, () => learningWebApi.getEssay(largeId), undefined],
  ['admin', 'get', '/admin/learning/context', () => learningAdminApi.context(), undefined],
  ['admin', 'get', '/admin/learning/accounts', () => learningAdminApi.listAccounts(), undefined],
  ['admin', 'post', '/admin/learning/accounts', () => learningAdminApi.createAccount({ name: '日常', token: 'test-only' }), { name: '日常', token: 'test-only' }],
  ['admin', 'put', `/admin/learning/accounts/${largeId}`, () => learningAdminApi.updateAccount(largeId, { name: '改名' }), { name: '改名' }],
  ['admin', 'put', `/admin/learning/accounts/${largeId}/activate`, () => learningAdminApi.activateAccount(largeId), undefined],
  ['admin', 'post', `/admin/learning/accounts/${largeId}/sync`, () => learningAdminApi.syncAccount(largeId), undefined],
  ['admin', 'get', '/admin/learning/essays', () => learningAdminApi.listEssays({ accountId: largeId, status: 'DRAFT', pageNum: '2', pageSize: '10' }), undefined],
  ['admin', 'post', '/admin/learning/essays/drafts', () => learningAdminApi.createDraft(largeId), { snapshotId: largeId }],
  ['admin', 'get', `/admin/learning/essays/${largeId}`, () => learningAdminApi.getEssay(largeId), undefined],
  ['admin', 'put', `/admin/learning/essays/${largeId}`, () => learningAdminApi.saveEssay(largeId, { title: '范文', content: 'Story' }), { title: '范文', content: 'Story' }],
  ['admin', 'delete', `/admin/learning/essays/${largeId}`, () => learningAdminApi.deleteEssay(largeId), undefined],
  ['admin', 'get', '/admin/learning/report/overview', () => learningAdminApi.getReport({ accountId: largeId, days: '90' }), undefined],
  ['admin', 'get', '/admin/learning/review/overview', () => learningAdminApi.getReview({ accountId: largeId, refresh: 'true' }), undefined],
] as const

describe('学习接口生成客户端与会话拦截器集成', () => {
  it.each(cases)('%s %s %s 使用自身会话且保留长 ID', async (scope, method, url, call, body) => {
    await call()
    expect(requests).toHaveLength(1)
    const request = requests[0]
    expect(request.url).toBe(url)
    expect(request.method).toBe(method)
    expect(request.headers.get('Authorization')).toBe((scope === 'web' ? 'w' : 'a').repeat(64))
    expect(request.authScope).toBe(scope)
    if (body) expect(JSON.parse(request.data)).toEqual(body)
    if (url.endsWith('/essays')) expect(request.params).toMatchObject({ accountId: largeId, pageNum: '2', pageSize: '10' })
    if (url.endsWith('/report/overview')) expect(request.params).toEqual({ accountId: largeId, days: '90' })
    if (url.endsWith('/review/overview')) expect(request.params).toEqual({ accountId: largeId, refresh: 'true' })
  })

  it('只解包一次 R 信封', async () => {
    responseData = { list: [{ id: largeId }], total: 1 }
    expect(await learningWebApi.listEssays({})).toEqual(responseData)
  })

  it('墨墨同步业务失败不会清除站点的任一会话', async () => {
    responseCode = 502
    await expect(learningAdminApi.syncAccount(largeId)).rejects.toMatchObject({ status: 502 })
    expect(useAuthStore().admin.token).toBe('a'.repeat(64))
    expect(useAuthStore().web.token).toBe('w'.repeat(64))
  })

  it('复习刷新 silent：拦截器不弹错，冷却 warning 由组件唯一发出（防双弹）', async () => {
    responseCode = 500
    responseMsg = '此账号复习数据正在刷新或处于60秒冷却期，请稍后重试'
    await expect(learningAdminApi.getReview({ accountId: largeId, refresh: 'true' }))
      .rejects.toMatchObject({ status: 500 })
    expect(requests[0].silent).toBe(true)
    expect(errorToast).not.toHaveBeenCalled()
  })
})
