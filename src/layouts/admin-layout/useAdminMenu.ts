import { computed, type Component } from 'vue'
import { useAuthStore } from '@/stores'
import { canAccessAdmin } from '@/auth/navigation'
import type { Role } from '@/auth/types'
import {
  House, Setting, User, Document, Notebook,
  EditPen, ChatDotRound, ChatLineSquare, Paperclip, CreditCard, Sugar, CollectionTag, Tickets, Picture,
} from '@element-plus/icons-vue'

interface MenuEntry {
  title: string
  index: string
  icon?: Component
  isAdmin?: boolean
  subs?: MenuEntry[]
}

export function useAdminMenu() {
  const authStore = useAuthStore()
  const visible = (items: MenuEntry[], role?: Role): MenuEntry[] =>
    items.flatMap(item => {
      if (item.subs?.length) {
        const subs = visible(item.subs, role)
        return subs.length ? [{ ...item, subs }] : []
      }
      return canAccessAdmin(item.index, role) ? [item] : []
    })

  return computed(() => authStore.admin.status === 'verified' ? visible([
      { icon: House,         index: '/admin/main',             title: '报表管理', isAdmin: true  },
      { icon: Document,      index: '/admin/article/list',     title: '文章管理', isAdmin: false, subs: [
        { index: '/admin/article/list', title: '文章列表' },
        { index: '/admin/article/draft', title: '草稿箱' },
        { index: '/admin/article/edit', title: '文章编辑' },
      ]},
      { icon: Notebook,      index: '/admin/learning',         title: '英语学习', isAdmin: true, subs: [
        { index: '/admin/learning/accounts', title: '墨墨账号' },
        { index: '/admin/learning/sync', title: '词表同步' },
        { index: '/admin/learning/essays', title: '范文管理' },
        { index: '/admin/learning/report', title: '学习报表' },
      ]},
      { icon: Notebook,      index: '/admin/category/list',    title: '分类管理', isAdmin: true  },
      { icon: CollectionTag, index: '/admin/tag/list',         title: '标签管理', isAdmin: true  },
      { icon: Picture,       index: '/admin/emoji/list',       title: '表情包管理', isAdmin: true },
      { icon: Paperclip,     index: '/admin/file',             title: '文件管理', isAdmin: true, subs: [
        { index: '/admin/file/list', title: '文件库' },
        { index: '/admin/file/recycle', title: '回收站' },
        { index: '/admin/file/governance', title: '治理工具' },
      ]},
      { icon: ChatLineSquare, index: '/admin/moment/list',     title: '动态管理', isAdmin: false },
      { icon: EditPen,       index: '/admin/comment/list',     title: '评论管理', isAdmin: false },
      { icon: CollectionTag, index: '/admin/message/list',     title: '留言管理', isAdmin: true  },
      { icon: ChatDotRound,  index: '/admin/danmaku/list',     title: '弹幕管理', isAdmin: true  },
      { icon: Sugar,         index: '/admin/loveList',         title: '表白墙',   isAdmin: true  },
      { icon: User,          index: '/admin/user/list',        title: '用户管理', isAdmin: true  },
      { icon: Tickets,       index: '/admin/operLog/list',     title: '操作日志', isAdmin: true  },
      { icon: CreditCard,    index: '/admin/resourcePathList', title: '资源聚合', isAdmin: true  },
      { icon: Setting,       index: '/admin/webEdit',          title: '网站设置', isAdmin: true  },
    ], authStore.admin.session?.user.userType) : []
  )
}
