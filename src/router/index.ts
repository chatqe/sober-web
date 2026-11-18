import {createRouter, createWebHistory} from 'vue-router'
import type {RouteLocationNormalized, RouteRecordRaw} from 'vue-router'
import {useAuthStore, useUiStore} from "@/stores";
import {ensureSession} from '@/auth/sessionActions'
import {ADMIN_ROLES, adminHome, canAccessAdmin, canAccessWeb, safeAdminRedirect} from '@/auth/navigation'
import type {Role} from '@/auth/types'
import type {AppRouteMeta} from '@/router/metaCfg'
import {resolveThemeScope} from '@/router/metaCfg'

// 定义扩展后的路由记录接口（meta 字段契约见 metaCfg.AppRouteMeta）
type AppRouteRecordRaw = RouteRecordRaw & {
    meta?: AppRouteMeta
    children?: AppRouteRecordRaw[]
}

const routes: AppRouteRecordRaw[] = [
    {
        path: '/',
        component: () => import('../layouts/front-layout/index.vue'),
        children: [
            {
                path: "", // 路径建议使用空字符串，与 path: '/' 组合成根路径
                name: "index",
                component: () => import('../views/front/index.vue')
            },
            {
                path: "/sort",
                name: "sort",
                component: () => import('../views/front/sort/index.vue')
            }, {
                // 前台总览三页：标签/分类卡片总览/时间线，分类文章列表在 /category?c=ID（复刻 ragnote.top 布局）
                path: "/tags",
                name: "tags",
                component: () => import('../views/front/tags/index.vue')
            }, {
                path: "/collection",
                name: "collection",
                component: () => import('../views/front/collection/index.vue')
            }, {
                path: "/category",
                name: "category",
                component: () => import('../views/front/category/index.vue')
            }, {
                path: "/timeline",
                name: "timeline",
                component: () => import('../views/front/timeline/index.vue')
            }, {
                path: "/article",
                name: "article",
                component: () => import('../views/front/article/index.vue')
            }, {
                path: "/moment",
                name: "moment",
                component: () => import('@/views/front/moment/index.vue')
            }, {
                path: "/love",
                name: "love",
                component: () => import('../views/front/love/index.vue')
            }, {
                path: "/favorite",
                name: "favorite",
                component: () => import('../views/front/favorite/index.vue'),
                children: [
                    {
                        path: "music",
                        name: "favMusic",
                        component: () => import('../views/front/music/index.vue')
                    }, {
                        path: "friend",
                        name: "favFriend",
                        component: () => import('../views/front/friend/index.vue')
                    }, {
                        path: "collect",
                        name: "favCollect",
                        component: () => import('../views/front/collect/index.vue')
                    },
                ]
            }, {
                path: "/travel",
                name: "travel",
                // 页脚遮罩配置已收口到 metaCfg.routeMeta.travel（旧 route.meta.gradDir 无读取方，属死配置）
                component: () => import('../views/front/travel/index.vue')
            }, {
                path: "/message",
                name: "message",
                component: () => import('../views/front/message/index.vue')
            },
            {
                path: "/danmaku",
                name: "danmaku",
                component: () => import('../views/front/danmaku/index.vue')
            },
            // {
            //     path: "/friend",
            //     name: "friend",
            //     component: () => import('../views/front/friend/index.vue')
            // },
            {
                path: "/about",
                name: "about",
                component: () => import('../views/front/about/index.vue')
            }, {
                path: "/letter",
                name: "letter",
                component: () => import('../views/front/letter/index.vue')
            }, {
                // 个人中心：只服务已登录态，登录/注册统一走布局层的 AuthModal
                path: "/user",
                name: "user",
                meta: {requiresWebAuth: true},
                component: () => import('../views/front/user/index.vue')
            }, {
                path: '/learning',
                name: 'learningToday',
                meta: {requiresWebAuth: true, roles: [0]},
                component: () => import('../views/front/learning/Today.vue')
            }, {
                path: '/learning/essays',
                name: 'learningEssays',
                meta: {requiresWebAuth: true, roles: [0]},
                component: () => import('../views/front/learning/EssayList.vue')
            }, {
                path: '/learning/essays/:id',
                name: 'learningEssayDetail',
                meta: {requiresWebAuth: true, roles: [0]},
                component: () => import('../views/front/learning/EssayDetail.vue')
            }
        ]
    },
    {
        path: '/admin',
        // scope: 'admin' 标记后台主题域，子路由继承生效（见 metaCfg.resolveThemeScope）
        meta: {requiresAuth: true, scope: 'admin'},
        component: () => import('../layouts/admin-layout/index.vue'),
        children: [
            {
                path: 'main',
                name: 'main',
                component: () => import('../views/admin/dashboard/index.vue')
            }, {
                path: 'webEdit',
                name: 'webEdit',
                component: () => import('../views/admin/settings/WebEdit.vue')
            }, {
                path: 'user/list',
                name: 'userList',
                component: () => import('../views/admin/user/List.vue')
            }, {
                path: 'article/list',
                name: 'articleList',
                component: () => import('@/views/admin/article/List.vue')
            }, {
                path: 'article/edit',
                name: 'articleEdit',
                component: () => import('@/views/admin/article/Edit.vue')
            }, {
                path: 'article/draft',
                name: 'articleDraft',
                component: () => import('@/views/admin/article/Draft.vue')
            }, {
                path: 'category/list',
                name: 'categoryList',
                component: () => import('../views/admin/category/List.vue')
            }, {
                path: 'comment/list',
                name: 'commentList',
                component: () => import('../views/admin/comment/List.vue')
            }, {
                path: 'danmaku/list',
                name: 'adminDanmakuList',
                component: () => import('../views/admin/danmaku/List.vue')
            }, {
                path: 'fileList',
                redirect: '/admin/file/list'
            }, {
                path: 'file/list',
                name: 'fileList',
                component: () => import('../views/admin/file/List.vue')
            }, {
                path: 'file/recycle',
                name: 'fileRecycle',
                component: () => import('../views/admin/file/Recycle.vue')
            }, {
                path: 'file/governance',
                name: 'fileGovernance',
                component: () => import('../views/admin/file/Governance.vue')
            }, {
                path: 'loveList',
                name: 'loveList',
                component: () => import('../views/admin/love/List.vue')
            }, {
                path: 'resourcePathList',
                name: 'resourcePathList',
                component: () => import('../views/admin/resource/PathList.vue')
            }, {
                path: 'tag/list',
                name: 'tagList',
                component: () => import('../views/admin/tag/List.vue')
            }, {
                path: 'emoji/list',
                name: 'emojiList',
                component: () => import('../views/admin/emoji/List.vue')
            }, {
                path: 'message/list',
                name: 'messageList',
                component: () => import('../views/admin/message/List.vue')
            }, {
                path: 'moment/list',
                name: 'momentList',
                component: () => import('../views/admin/moment/List.vue')
            }, {
                // 操作日志：回看后台管理行为（谁在什么时候改了什么），支持模块/状态/时间范围筛选
                path: 'operLog/list',
                name: 'operLogList',
                component: () => import('../views/admin/oper-log/List.vue')
            }, {
                path: 'learning/accounts',
                name: 'learningAccountsAdmin',
                component: () => import('../views/admin/learning/Accounts.vue')
            }, {
                path: 'learning/sync',
                name: 'learningSyncAdmin',
                component: () => import('../views/admin/learning/Sync.vue')
            }, {
                path: 'learning/essays',
                name: 'learningEssaysAdmin',
                component: () => import('../views/admin/learning/Essays.vue')
            }, {
                path: 'learning/report',
                name: 'learningReportAdmin',
                component: () => import('../views/admin/learning/Report.vue')
            }
        ]
    },
    {
        // 独立于受保护的后台布局，避免登录页继承 requiresAuth。
        path: '/admin/verify',
        name: 'verify',
        meta: {scope: 'admin'},
        component: () => import('../views/admin/login/index.vue')
    },
    {
        path: '/verify',
        redirect: to => ({ path: '/admin/verify', query: to.query, hash: to.hash })
    }
]

for (const child of routes.find(route => route.path === '/admin')!.children!) {
    child.meta = { ...child.meta, roles: ADMIN_ROLES[`/admin/${child.path}`] }
}

const router = createRouter({
    history: createWebHistory(), // 替代 mode: 'history'
    routes,
    scrollBehavior(to: RouteLocationNormalized, from: RouteLocationNormalized, savedPosition: any) {
        // 返回的位置对象形态略有不同，Vue Router 4 中通常返回 { top: 0, left: 0 }
        return {top: 0, left: 0} // 或者 return { top: 0 }
        // 如果需要更精细的滚动行为，可以在此实现

    }
})

// 全局前置守卫 注意：Vue Router 4 中，通过 return 来控制导航
router.beforeEach(async (to: RouteLocationNormalized) => {
    const auth = useAuthStore()
    if (to.matched.some(record => record.meta?.requiresAuth)) {
        const verified = await ensureSession('admin', true)
        // 恢复完成后到守卫继续执行前，可能已经退出或收到其他标签页的变更。
        auth.readStorage('admin')
        if (!verified || auth.admin.status !== 'verified' || !auth.admin.session) {
            return { path: '/admin/verify', query: { redirect: to.fullPath } }
        }
        const role = auth.admin.session.user.userType
        if (to.path === '/admin' || !canAccessAdmin(to.path, role)) return adminHome(role)
        return true
    }
    if (to.path === '/admin/verify') {
        const verified = await ensureSession('admin')
        auth.readStorage('admin')
        if (verified && auth.admin.status === 'verified' && auth.admin.session) {
            return safeAdminRedirect(to.query.redirect, auth.admin.session.user.userType)
        }
        return true
    }
    // 前台登录态页面：未验证则回首页并唤起登录弹窗，不在页面内自带登录卡
    // 不复用 requiresAuth：该分支固定按 admin 会话校验并跳 /admin/verify，混用会把前台用户送到后台登录页
    if (to.meta?.requiresWebAuth) {
        const verified = await ensureSession('web')
        // 恢复期间可能已退出或收到其他标签页的变更，与 admin 分支同样重读一次
        auth.readStorage('web')
        if (!verified || auth.web.status !== 'verified' || !auth.web.session) {
            // 记录被拦截的目标页：登录成功后回到该页，而不是停在首页
            useUiStore().openAuthModal(to.fullPath)
            return { path: '/' }
        }
        if (!canAccessWeb(to.meta.roles as readonly Role[] | undefined, auth.web.session.user.userType)) {
            return { path: '/' }
        }
        return true
    }
    await ensureSession('web')
    return true
})

// 浏览器标签页标题：后台（含 /admin/verify 登录页）与前台区分；同帧同步主题作用域
router.afterEach((to: RouteLocationNormalized) => {
    const isAdmin = to.path === '/admin' || to.path.startsWith('/admin/')
    document.title = isAdmin ? 'SoberUP-Admin' : 'SoberUP'
    // 主题双域切换：进入新路由后按 meta.scope 重解析，html[data-theme] 随 store watch 同帧更新
    useUiStore().setActiveScope(resolveThemeScope(to.matched))
})

export default router