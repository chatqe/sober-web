import { defineStore } from 'pinia'
import { computed, reactive } from 'vue'
import { ElMessage } from 'element-plus'
import { SESSION_KEYS, USER_TYPE, validSession } from '@/auth/types'
import type { AuthSession, SessionProfile, SessionScope, SessionSnapshot } from '@/auth/types'

type Status = 'unknown' | 'loading' | 'verified' | 'anonymous' | 'unavailable'
interface State {
  token: string
  session: AuthSession | null
  status: Status
  generation: number
}
const emptyState = (): State => ({ token: '', session: null, status: 'unknown', generation: 0 })

/** 两个独立登录域；持久化凭据不代表身份已经验证。 */
export const useAuthStore = defineStore('authorization-v2', () => {
  let storageAvailable = true
  const web = reactive(emptyState())
  const admin = reactive(emptyState())
  const state = (scope: SessionScope) => scope === 'web' ? web : admin
  const userToken = computed(() => web.token)
  const adminToken = computed(() => admin.token)
  const webCanManage = computed(() => web.status === 'verified'
    && [0, 1].includes(web.session?.user.userType))
  const adminIsOwner = computed(() => admin.status === 'verified' && admin.session?.user.userType === USER_TYPE.BOSS)
  // 后台可管理身份：与后端 @LoginCheck(value = 1) 对齐，站长(BOSS) 与管理员(ADMIN) 均可，
  // 用于媒体库元数据登记这类后台写接口；本地磁盘落盘仍只放开给站长（见 uploadFile）。
  const adminCanManage = computed(() => admin.status === 'verified'
    && admin.session!.user.userType <= USER_TYPE.ADMIN)
  // 前台发布权限只认已验证的 WEB 站长会话，不借用后台登录身份。
  const webIsBoss = computed(() => web.status === 'verified' && web.session?.user.userType === USER_TYPE.BOSS)
  const adminEditableUserTypes = computed(() => {
    if (admin.status !== 'verified') return []
    if (admin.session?.user.userType === USER_TYPE.BOSS) return Object.values(USER_TYPE)
    if (admin.session?.user.userType === USER_TYPE.ADMIN) return [USER_TYPE.ADMIN, USER_TYPE.NORMAL]
    return []
  })
  // 同时用于判断可编辑的目标角色和可授予的新角色，不能借用 WEB 身份。
  function adminCanEditUser(userType: number): boolean {
    return adminEditableUserTypes.value.some(role => role === userType)
  }

  function snapshot(scope: SessionScope): SessionSnapshot {
    readStorage(scope)
    return { scope, token: state(scope).token, generation: state(scope).generation }
  }
  function matches(value: SessionSnapshot): boolean {
    readStorage(value.scope)
    const current = state(value.scope)
    return current.token === value.token && current.generation === value.generation
  }
  function persist(scope: SessionScope) {
    const current = state(scope)
    try {
      if (current.token) localStorage.setItem(SESSION_KEYS[scope], JSON.stringify({ token: current.token }))
      else localStorage.removeItem(SESSION_KEYS[scope])
    } catch {
      storageAvailable = false
      ElMessage.warning('浏览器无法保存登录状态，当前状态仅在本页面有效')
    }
  }
  function clear(scope: SessionScope, expected?: SessionSnapshot): boolean {
    if (expected && !matches(expected)) return false
    const current = state(scope)
    Object.assign(current, { token: '', session: null, status: 'anonymous', generation: current.generation + 1 })
    persist(scope)
    return true
  }
  function accept(scope: SessionScope, session: AuthSession) {
    if (!validSession(scope, session) || !/^[A-Za-z0-9]{64}$/.test(session.accessToken || '')) {
      throw new Error('登录响应无效')
    }
    const current = state(scope)
    Object.assign(current, {
      token: session.accessToken, session, status: 'verified', generation: current.generation + 1,
    })
    persist(scope)
  }
  function restore(value: SessionSnapshot, session: AuthSession): boolean {
    if (!matches(value)) return false
    if (!validSession(value.scope, session)) throw new Error('会话响应无效')
    Object.assign(state(value.scope), { session, status: 'verified' })
    return true
  }
  function updateProfile(scope: SessionScope, profile: Partial<SessionProfile>) {
    const current = state(scope)
    if (current.status === 'verified' && current.session && profile.id === current.session.user.id) {
      // 角色仅由登录或 /session 验证结果更新，资料接口不能改变权限。
      for (const key of ['username', 'avatar', 'email', 'phoneNumber', 'gender', 'introduction', 'subscribe'] as const) {
        if (profile[key] !== undefined) Object.assign(current.session.user, { [key]: profile[key] })
      }
    }
  }
  function readStorage(scope: SessionScope): boolean {
    if (!storageAvailable) return false
    let raw: string | null
    try { raw = localStorage.getItem(SESSION_KEYS[scope]) }
    catch { storageAvailable = false; return false }
    let token = ''
    try {
      const stored = JSON.parse(raw || 'null')
      if (typeof stored?.token === 'string' && /^[A-Za-z0-9]{64}$/.test(stored.token)) token = stored.token
    } catch { /* 损坏的认证数据按未登录处理，不影响其他存储。 */ }
    const current = state(scope)
    if (current.token === token) {
      if (!token) current.status = 'anonymous'
      return false
    }
    Object.assign(current, {
      token, session: null, status: token ? 'unknown' : 'anonymous', generation: current.generation + 1,
    })
    return true
  }
  function initialize() {
    try { localStorage.removeItem('authorization') }
    catch { storageAvailable = false }
    readStorage('web')
    readStorage('admin')
  }
  return {
    web, admin, state, userToken, adminToken, webCanManage, adminIsOwner, adminCanManage, webIsBoss,
    adminEditableUserTypes, adminCanEditUser,
    snapshot, matches, clear, accept, restore, updateProfile, readStorage, initialize,
  }
})
