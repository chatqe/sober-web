import { watch } from 'vue'
import type { Router } from 'vue-router'
import { useAuthStore } from '@/stores/modules/auth'
import { useAdminTabsStore } from '@/stores/modules/adminTabs'
import { SESSION_KEYS } from './types'
import type { SessionScope } from './types'
import { ensureSession } from './sessionActions'
import { canAccessAdmin, adminHome } from './navigation'

export function installSessionLifecycle(router: Router): () => void {
  const auth = useAuthStore()
  const tabs = useAdminTabsStore()
  const stopGeneration = watch(() => auth.admin.generation, () => tabs.reset())
  const stopStatus = watch(() => [auth.admin.generation, auth.admin.status], () => {
    const route = router.currentRoute.value
    if (!route.matched.some(record => record.meta.requiresAuth)) return
    if (auth.admin.status === 'anonymous' || auth.admin.status === 'unavailable') {
      void router.replace({ path: '/verify', query: { redirect: route.fullPath } })
    } else if (auth.admin.status === 'verified') {
      const role = auth.admin.session!.user.userType
      if (!canAccessAdmin(route.path, role)) void router.replace(adminHome(role))
      else tabs.initFromRoute(route)
    }
  })
  const onStorage = (event: StorageEvent) => {
    if (event.storageArea && event.storageArea !== localStorage) return
    for (const scope of ['web', 'admin'] as SessionScope[]) {
      if (event.key !== null && event.key !== SESSION_KEYS[scope]) continue
      auth.readStorage(scope)
      if (auth.state(scope).status === 'unknown') void ensureSession(scope)
    }
  }
  const onPageShow = (event: PageTransitionEvent) => {
    if (!event.persisted) return
    const scope = router.currentRoute.value.path.startsWith('/admin')
      || router.currentRoute.value.path === '/verify' ? 'admin' : 'web'
    auth.readStorage(scope)
    void ensureSession(scope, true)
  }
  window.addEventListener('storage', onStorage)
  window.addEventListener('pageshow', onPageShow)
  return () => {
    stopGeneration()
    stopStatus()
    window.removeEventListener('storage', onStorage)
    window.removeEventListener('pageshow', onPageShow)
  }
}
