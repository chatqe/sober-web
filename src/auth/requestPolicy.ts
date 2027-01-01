import { AxiosHeaders, CanceledError } from 'axios'
import type { AxiosInstance, AxiosRequestConfig, AxiosError } from 'axios'
import { ElMessage } from 'element-plus'
import { useAuthStore } from '@/stores/modules/auth'
import type { AuthScope, SessionSnapshot } from './types'

declare module 'axios' {
  interface AxiosRequestConfig {
    authScope?: AuthScope
    sessionActivity?: 'active' | 'passive'
    silent?: boolean
    authSnapshot?: SessionSnapshot
  }
}

export class ApiError extends Error {
  constructor(message: string, public status?: number) { super(message) }
}

/**
 * 错误提示同文案短窗去重兜底：拦截器 fail() 弹错后，同一错误抛到页面 catch 再次
 * ElMessage.error 时，1.5s 内相同文案只显示第一条，防止单请求双弹（sonner dedupe
 * 惯例）。此处包装 ElMessage.error 单点生效，覆盖全项目存量调用点；admin 与 front
 * 页存量 catch 双弹已按“API 错误提示只由拦截器发出”契约全部清理（2026-11），
 * 并由 src/auth/errorToastContract.test.ts 守卫防回归；本层保留为永久运行时兜底。
 */
const ERROR_TOAST_DEDUPE_MS = 1500
const recentErrorToasts = new Map<string, number>()
const dedupeFlag = Symbol.for('qs.errorToastDeduped')
if (!(ElMessage as unknown as Record<symbol, boolean>)[dedupeFlag]) {
  (ElMessage as unknown as Record<symbol, boolean>)[dedupeFlag] = true
  const rawError = ElMessage.error
  ElMessage.error = ((options: unknown) => {
    const message = typeof options === 'string' ? options
      : (options && typeof options === 'object' && 'message' in options && typeof (options as { message: unknown }).message === 'string')
        ? (options as { message: string }).message : ''
    const now = Date.now()
    for (const [text, shown] of recentErrorToasts) {
      if (now - shown >= ERROR_TOAST_DEDUPE_MS) recentErrorToasts.delete(text)
    }
    if (recentErrorToasts.has(message)) return () => {}
    recentErrorToasts.set(message, now)
    return rawError(options as Parameters<typeof rawError>[0])
  }) as typeof rawError
}

function fail(config: AxiosRequestConfig | undefined, status: number | undefined, message: string): never {
  const snapshot = config?.authSnapshot
  if (snapshot && !useAuthStore().matches(snapshot)) throw new CanceledError('已忽略旧会话响应')
  if ((status === 401 || status === 300) && snapshot) useAuthStore().clear(snapshot.scope, snapshot)
  if (!config?.silent) ElMessage.error(message)
  throw new ApiError(message, status)
}

/** 两套客户端共用凭据策略，但保留各自的 R 信封/业务数据返回契约。 */
export function installSessionPolicy(client: AxiosInstance) {
  client.interceptors.request.use(config => {
    const scope = config.authScope || 'anonymous'
    config.headers = AxiosHeaders.from(config.headers)
    config.headers.delete('Authorization')
    config.authSnapshot = undefined
    if (scope !== 'anonymous') {
      const snapshot = useAuthStore().snapshot(scope)
      config.authSnapshot = snapshot
      if (snapshot.token) config.headers.set('Authorization', snapshot.token)
    }
    if (config.sessionActivity === 'passive') config.headers.set('X-Session-Activity', 'passive')
    return config
  }, undefined, { synchronous: true })
  client.interceptors.response.use(response => {
    const snapshot = response.config.authSnapshot
    if (snapshot && !useAuthStore().matches(snapshot)) throw new CanceledError('已忽略旧会话响应')
    const body = response.data
    // 图片读接口仍校验发起时的会话。错误信封和非图片响应不得作为预览资源使用。
    if (response.config.responseType === 'blob' && body instanceof Blob && body.size > 0 &&
        /^image\/(png|jpeg|gif|webp|avif|bmp)$/i.test(body.type)) return response
    if (body && typeof body === 'object' && body.code === 200) return response
    return fail(response.config, body?.code, body?.msg || '请求失败')
  }, (error: AxiosError<{ msg?: string; code?: number }>) => {
    if (error.code === 'ERR_CANCELED') return Promise.reject(error)
    return fail(error.config, error.response?.status,
      error.response?.data?.msg || (error.response?.status === 403 ? '没有权限访问该资源' : '请求失败，请稍后重试'))
  })
}
