import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { useAuthStore } from './auth'
import { adminHome, canAccessAdmin } from '@/auth/navigation'
import type { RouteLocationNormalized } from 'vue-router'

export interface RouteTab {
  path: string
  fullPath: string
  title: string
  name?: string
}

const ROUTE_TITLE_MAP: Record<string, string> = {
  '/admin/main': '工作台',
  '/admin/webEdit': '网站设置',
  '/admin/user/list': '用户管理',
  '/admin/article/list': '文章列表',
  '/admin/article/draft': '草稿箱',
  '/admin/article/edit': '文章编辑',
  '/admin/category/list': '分类管理',
  '/admin/tag/list': '标签管理',
  '/admin/emoji/list': '表情包管理',
  '/admin/comment/list': '评论管理',
  '/admin/danmaku/list': '弹幕管理',
  '/admin/message/list': '留言管理',
  '/admin/moment/list': '动态管理',
  '/admin/operLog/list': '操作日志',
  '/admin/file/list': '文件库',
  '/admin/file/recycle': '回收站',
  '/admin/file/governance': '治理工具',
  '/admin/resourcePathList': '资源聚合',
  '/admin/loveList': '表白墙',
  '/admin/learning/accounts': '墨墨账号',
  '/admin/learning/sync': '词表同步',
  '/admin/learning/essays': '范文管理',
  '/admin/learning/report': '学习报表',
}

export const useAdminTabsStore = defineStore('adminTabs', () => {
  const tabs = ref<RouteTab[]>([])
  // .tab-scroll 页签容器最多驻留 10 个不重复页签，超出时剔除最早打开的非首页页签
  const MAX_TABS = 10
  const auth = useAuthStore()
  const homePath = computed(() => adminHome(auth.admin.session?.user.userType))
  const activePath = ref('')
  const openPaths = ref<Set<string>>(new Set())

  const reset = (): void => {
    tabs.value = []
    openPaths.value = new Set()
    activePath.value = ''
  }
  const allowed = (path: string): boolean => auth.admin.status === 'verified'
    && canAccessAdmin(path, auth.admin.session?.user.userType)

  const getTabTitle = (path: string): string => {
    return ROUTE_TITLE_MAP[path] || path.split('/').pop() || '页面'
  }

  // 新页签插入后统一限流：从头部剔除最早打开的非首页页签，工作台始终保底
  const trimToLimit = (): void => {
    while (tabs.value.length > MAX_TABS) {
      const dropIdx = tabs.value.findIndex(t => t.path !== homePath.value)
      if (dropIdx === -1) return
      const [dropped] = tabs.value.splice(dropIdx, 1)
      if (dropped) openPaths.value.delete(dropped.path)
    }
  }

  // 根据当前路由初始化 tabs（在 router ready 后调用一次）
  const initFromRoute = (route: RouteLocationNormalized): void => {
    if (!allowed(route.path)) return
    const existing = tabs.value.find(t => t.path === route.path)
    if (!existing) {
      tabs.value.push({
        path: route.path,
        fullPath: route.fullPath,
        title: getTabTitle(route.path),
        name: route.name as string | undefined,
      })
    } else {
      existing.fullPath = route.fullPath
    }
    openPaths.value.add(route.path)
    activePath.value = route.path
    trimToLimit()
  }

  const addTab = (route: RouteLocationNormalized): void => {
    if (!allowed(route.path)) return
    const path = route.path
    if (!openPaths.value.has(path)) {
      openPaths.value.add(path)
      tabs.value.push({
        path,
        fullPath: route.fullPath,
        title: getTabTitle(path),
        name: route.name as string | undefined,
      })
    } else {
      const existing = tabs.value.find(t => t.path === path)
      // 同路径页签已存在：记录最近一次的具体地址(含 ?id 等查询参数)，供点击页签时还原到该编辑会话
      if (existing) {
        existing.fullPath = route.fullPath
      } else if (path === homePath.value) {
        // /admin/main 始终保持在 tabs 中
        tabs.value.unshift({ path, fullPath: route.fullPath, title: getTabTitle(path) })
      }
    }
    trimToLimit()
    activePath.value = path
  }

  const closeTab = (path: string): void => {
    if (path === homePath.value) return
    const idx = tabs.value.findIndex(t => t.path === path)
    if (idx === -1) return
    tabs.value.splice(idx, 1)
    openPaths.value.delete(path)
    if (activePath.value === path) {
      const next = tabs.value[Math.min(idx, tabs.value.length - 1)]
      if (next) setActive(next.path)
    }
  }

  const closeOthers = (path: string): void => {
    const kept = tabs.value.filter(t => t.path === path)
    tabs.value = kept
    openPaths.value = new Set([path])
    activePath.value = path
  }

  const closeAll = (): void => {
    const path = homePath.value
    const home = tabs.value.find(t => t.path === path) || { path, fullPath: path, title: getTabTitle(path) }
    tabs.value = [home]
    openPaths.value = new Set([path])
    activePath.value = path
  }

  const setActive = (path: string): void => {
    activePath.value = path
  }

  return { tabs, activePath, homePath, reset, initFromRoute, addTab, closeTab, closeOthers, closeAll, setActive }
})
