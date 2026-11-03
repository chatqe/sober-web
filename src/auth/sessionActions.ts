import axios, { CanceledError } from 'axios'
import { ElMessage } from 'element-plus'
import request from '@/utils/request'
import { useAuthStore } from '@/stores/modules/auth'
import { ApiError } from './requestPolicy'
import type { AuthSession, SessionScope } from './types'

const endpoint = (scope: SessionScope) => scope === 'admin' ? '/admin/user' : '/user'
type Store = ReturnType<typeof useAuthStore>
const pending = new WeakMap<Store, Partial<Record<SessionScope, { generation: number; promise: Promise<boolean> }>>>()
const attempts = new WeakMap<Store, Record<SessionScope, number>>()
// 校验失败冷却：置 unavailable 后窗口内的重复调用直接短路，不再发请求。
// force 也不豁免：路由守卫正是 force 调用，后端抖动时逐次导航会连续失败刷屏，冷却覆盖这条路径。
export const VERIFY_COOLDOWN_MS = 4000
const verifyCooldowns = new WeakMap<Store, Partial<Record<SessionScope, number>>>()
const verifyWarnedAt = new WeakMap<Store, number>()

// 使用被替换会话的凭据退出，不能再从当前 store 读取 token。
async function retire(scope: SessionScope, token: string): Promise<void> {
  if (!token) return
  const response = await axios.post(`${import.meta.env.VITE_BASE_URL}${endpoint(scope)}/logout`, null, {
    headers: { Authorization: token }, timeout: 10000, withCredentials: false,
  })
  if (response.data?.code !== 200) throw new Error(response.data?.msg || '会话撤销失败')
}

async function authenticate(scope: SessionScope, send: () => Promise<AuthSession>): Promise<AuthSession> {
  const store = useAuthStore()
  const previous = store.snapshot(scope)
  const counters = attempts.get(store) || { web: 0, admin: 0 }
  attempts.set(store, counters)
  const attempt = ++counters[scope]
  const result = await send()
  if (attempt !== counters[scope] || !store.matches(previous)) {
    if (result?.accessToken) await retire(scope, result.accessToken).catch(() => {
      ElMessage.warning('过期登录请求的会话未能撤销，将按有效期失效')
    })
    throw new CanceledError('已忽略被替换的登录请求')
  }
  try { store.accept(scope, result) }
  catch (error) {
    if (result?.accessToken) await retire(scope, result.accessToken).catch(() => {})
    throw error
  }
  const accepted = store.snapshot(scope)
  if (previous.token && previous.token !== result.accessToken) {
    await retire(scope, previous.token).catch(() => ElMessage.warning('新登录已生效，但旧会话撤销失败'))
  }
  if (!store.matches(accepted)) throw new CanceledError('登录完成前会话已被替换')
  return result
}

export function loginSession(scope: SessionScope, params: { account: string; password: string }) {
  return authenticate(scope, async () => (await request.post<AuthSession>(`${endpoint(scope)}/login`, params,
    { authScope: 'anonymous', silent: true }, false)).data)
}

export function registerSession(params: Record<string, any>) {
  return authenticate('web', async () => (await request.post<AuthSession>('/user/register', params,
    { authScope: 'anonymous', silent: true })).data)
}

export async function logoutSession(scope: SessionScope): Promise<void> {
  const store = useAuthStore()
  const current = store.snapshot(scope)
  store.clear(scope, current)
  try { await retire(scope, current.token) }
  catch { throw new Error('本地已退出，但服务端会话撤销失败，请稍后重试或等待会话过期') }
}

export function ensureSession(scope: SessionScope, force = false): Promise<boolean> {
  const store = useAuthStore()
  store.readStorage(scope)
  const current = store.state(scope)
  if (!current.token) return Promise.resolve(false)
  if (!force && current.status === 'verified') return Promise.resolve(true)
  if (current.status === 'unavailable') {
    // 失败冷却窗口内短路：不重发请求，导航守卫按未验证处理（跳 /admin/verify），行为与失败一致
    const last = (verifyCooldowns.get(store) || {})[scope] || 0
    if (Date.now() - last < VERIFY_COOLDOWN_MS) return Promise.resolve(false)
  }
  const tasks = pending.get(store) || {}
  pending.set(store, tasks)
  if (tasks[scope]?.generation === current.generation) return tasks[scope]!.promise
  const snapshot = store.snapshot(scope)
  if (current.status !== 'verified') current.status = 'loading'
  const promise = (async () => {
    try {
      const result = await request.get<AuthSession>(`${endpoint(scope)}/session`, {},
        { authScope: scope, sessionActivity: 'passive', silent: true })
      return store.restore(snapshot, result.data)
    } catch (error) {
      if (store.matches(snapshot)) {
        // 网络失败、403 均不删除凭据，但未经验证的身份不能挂载管理页面。
        current.status = 'unavailable'
        current.session = null
        const times = verifyCooldowns.get(store) || {}
        times[scope] = Date.now()
        verifyCooldowns.set(store, times)
      }
      if (error instanceof ApiError && error.status !== 401 && error.status !== 300) {
        // 去重节流：冷却窗口内同类失败只弹一次，避免后端抖动时提示刷屏
        if (Date.now() - (verifyWarnedAt.get(store) || 0) >= VERIFY_COOLDOWN_MS) {
          verifyWarnedAt.set(store, Date.now())
          ElMessage.warning('暂时无法验证登录状态，请重试')
        }
      }
      return false
    } finally {
      if (tasks[scope]?.generation === snapshot.generation) delete tasks[scope]
    }
  })()
  tasks[scope] = { generation: snapshot.generation, promise }
  return promise
}
