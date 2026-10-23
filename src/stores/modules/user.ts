import { defineStore } from 'pinia'
import { computed } from 'vue'
import { useAuthStore } from './auth'
import type { SessionProfile } from '@/auth/types'

/** 保留现有资料读取入口，身份来源只允许对应登录域。 */
export const useUserStore = defineStore('user', () => {
  const auth = useAuthStore()
  const currentUser = computed<Partial<SessionProfile>>(() =>
    auth.web.status === 'verified' ? auth.web.session?.user || {} : {})
  const currentAdmin = computed<Partial<SessionProfile>>(() =>
    auth.admin.status === 'verified' ? auth.admin.session?.user || {} : {})
  const loadCurrentUser = (profile: Partial<SessionProfile>) => auth.updateProfile('web', profile)
  const loadCurrentAdmin = (profile: Partial<SessionProfile>) => auth.updateProfile('admin', profile)
  return { currentUser, currentAdmin, loadCurrentUser, loadCurrentAdmin }
})
