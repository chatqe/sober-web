import { beforeEach, expect, it, vi } from 'vitest'
import { getAdminFamily, getMyFamily, listFamily, listRandomFamily } from './family'

const mock = vi.hoisted(() => ({
  request: vi.fn(),
  web: { status: 'verified', session: { user: { id: '9007199254741001' } } },
}))
vi.mock('@/stores/modules/auth', () => ({ useAuthStore: () => ({ web: mock.web }) }))
vi.mock('../client/responseHandler', () => ({ handleResponse: mock.request }))

beforeEach(() => {
  mock.request.mockReset()
  mock.web.status = 'verified'
})

it('访客和已登录用户均只读取站长的公开卡片，空结果不选其他访客', async () => {
  mock.request.mockResolvedValueOnce([]).mockResolvedValueOnce([{ id: '998' }])
  expect(await getAdminFamily()).toBeNull()
  mock.web.status = 'anonymous'
  expect(await getAdminFamily()).toEqual({ id: '998' })
  expect(mock.request).toHaveBeenCalledTimes(2)
  expect(mock.request).toHaveBeenCalledWith(expect.objectContaining({
    url: '/api/families/list', params: { ownerOnly: true, size: 1 },
  }), { authScope: 'anonymous' })
})

it('表白墙按需读取随机卡片，异常时不展示为空列表', async () => {
  mock.request.mockResolvedValueOnce([{ id: '123' }]).mockResolvedValueOnce(null)
  expect(await listRandomFamily(11)).toEqual([{ id: '123' }])
  expect(mock.request).toHaveBeenCalledWith(expect.objectContaining({ params: { size: 11 } }), { authScope: 'anonymous' })
  await expect(listRandomFamily()).rejects.toThrow('表白墙数据不完整')
})

it('本人申请一次回填，使用完整字符串 ID，申请不存在时留空', async () => {
  const mine = { id: '998', userId: '9007199254741001', countdownTitle: '纪念日', familyInfo: '申请内容' }
  mock.request.mockResolvedValueOnce({ list: [mine], total: 1 }).mockResolvedValueOnce({ list: [], total: 0 })
  expect(await getMyFamily()).toEqual(mine)
  expect(mock.request).toHaveBeenCalledOnce()
  expect(mock.request).toHaveBeenCalledWith({
    url: '/admin/families/page', method: 'GET', params: { pageNum: 1, pageSize: 1 }, authScope: 'web',
  })
  expect(await getMyFamily()).toBeNull()
})

it('已退出时不加载表单，旧接口返回其他记录时也不回填', async () => {
  mock.web.status = 'anonymous'
  await expect(getMyFamily()).rejects.toThrow('登录')
  expect(mock.request).not.toHaveBeenCalled()
  mock.web.status = 'verified'
  mock.request.mockResolvedValueOnce({ list: [{ id: '998', userId: '3' }], total: 1 })
  await expect(getMyFamily()).rejects.toThrow('本人')
})

it('后台筛选禁用状态保留 0，使用后台身份', async () => {
  mock.request.mockResolvedValue({ list: [], total: 0 })
  await listFamily({ pageNum: 2, pageSize: 20, status: 0 }, 'admin')
  expect(mock.request).toHaveBeenCalledWith(expect.objectContaining({
    params: { pageNum: 2, pageSize: 20, status: 0 }, authScope: 'admin',
  }))
})
