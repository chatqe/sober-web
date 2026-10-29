export type SessionScope = 'web' | 'admin'
export type AuthScope = SessionScope | 'anonymous'
// 与后端 UserTypeEnum 对齐，角色重命名不改变存储与接口编码。
export const USER_TYPE = { BOSS: 0, ADMIN: 1, NORMAL: 2 } as const
export type Role = typeof USER_TYPE[keyof typeof USER_TYPE]
export const USER_TYPE_LABELS: Record<Role, string> = {
  [USER_TYPE.BOSS]: 'Boss',
  [USER_TYPE.ADMIN]: 'Admin',
  [USER_TYPE.NORMAL]: 'Normal',
}

export interface SessionProfile {
  /** 用户主键：后端 Long，经全局 Jackson 约定下发为字符串，不得当数字用 */
  id: string
  username: string
  userType: Role
  avatar?: string
  email?: string
  phoneNumber?: string
  gender?: number
  introduction?: string
  subscribe?: string
}

export interface AuthSession {
  accessToken?: string
  sessionId: string
  sessionType: 'WEB' | 'ADMIN'
  issuedAt: number
  idleExpiresAt: number
  absoluteExpiresAt: number
  user: SessionProfile
}

export interface SessionSnapshot {
  scope: SessionScope
  token: string
  generation: number
}

export const SESSION_KEYS: Record<SessionScope, string> = {
  web: 'authorization:web:v2',
  admin: 'authorization:admin:v2',
}

export function validSession(scope: SessionScope, session: AuthSession): boolean {
  return !!session && session.sessionType === scope.toUpperCase()
    && typeof session.sessionId === 'string' && !!session.sessionId
    && !!session.user?.id && [0, 1, 2].includes(session.user.userType)
    && (scope === 'web' || session.user.userType === 0 || session.user.userType === 1)
    && Number.isFinite(session.issuedAt) && Number.isFinite(session.idleExpiresAt)
    && Number.isFinite(session.absoluteExpiresAt)
}
