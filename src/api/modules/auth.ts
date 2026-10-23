import request from '@/utils/request'
import { loginSession, logoutSession, ensureSession } from '@/auth/sessionActions'
import { useAuthStore } from '@/stores/modules/auth'
import type { SessionScope } from '@/auth/types'
import type { LoginParams, CaptchaParams, CaptchaResponse, CaptchaCheckParams, EmailCodeParams } from '../types'

export const login = (params: LoginParams, scope: SessionScope = 'web') => loginSession(scope, params)
export const logout = (scope: SessionScope = 'web') => logoutSession(scope)

export const getCurrentUser = async () => {
  if (!await ensureSession('web', true)) throw new Error('前台会话尚未验证')
  return useAuthStore().web.session!.user
}

export const getCaptchaCode = async (params: CaptchaParams): Promise<CaptchaResponse> =>
  (await request.get<CaptchaResponse>('/user/captcha', params, { authScope: 'anonymous' })).data

export const captchaCheck = async (params: CaptchaCheckParams): Promise<boolean> =>
  (await request.post<boolean>('/user/captchaCheck', params, { authScope: 'anonymous' }, false)).data

export const emailCode = async (params: EmailCodeParams): Promise<void> => {
  await request.get('/user/mailCode', params, { authScope: 'anonymous' })
}

export const resetPassword = async (params: { email: string; code: string; password: string }) =>
  (await request.post('/user/resetPwdForFgtPwd', params, { authScope: 'anonymous' }, false)).data

// 后端没有免密登录接口，不能把未验证结果写入会话。
export const passwordLessLogin = async (_params: { email: string; code: string }): Promise<never> => {
  throw new Error('暂未开放免密登录，请使用密码登录')
}
