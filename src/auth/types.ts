export type SessionScope = 'web' | 'admin'
export type AuthScope = SessionScope | 'anonymous'
export type Role = 0 | 1 | 2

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
