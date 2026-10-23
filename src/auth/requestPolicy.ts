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
    if (body && typeof body === 'object' && body.code === 200) return response
    return fail(response.config, body?.code, body?.msg || '请求失败')
  }, (error: AxiosError<{ msg?: string; code?: number }>) => {
    if (error.code === 'ERR_CANCELED') return Promise.reject(error)
    return fail(error.config, error.response?.status,
      error.response?.data?.msg || (error.response?.status === 403 ? '没有权限访问该资源' : '请求失败，请稍后重试'))
  })
}
