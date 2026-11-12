import { describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { resolveFrontSurface, resolveThemeScope, routeMeta } from './metaCfg'

describe('前台页面背景契约', () => {
  it.each(['about', 'article'])('%s 使用阅读底层', (name) => {
    expect(resolveFrontSurface([{ name }])).toBe('reading')
  })

  it.each([
    'index', 'travel', 'moment', 'danmaku', 'sort', 'message',
    'favorite', 'love', 'user', 'letter',
  ])('%s 保留图片背景体系', (name) => {
    expect(resolveFrontSurface([{ name }])).toBe('scenic')
  })

  it.each(['favMusic', 'favFriend', 'favCollect'])('%s 继承百宝箱父级外观', (name) => {
    expect(resolveFrontSurface([{ name: 'favorite' }, { name }])).toBe('scenic')
  })

  it('未声明外观的子路由继承最近的阅读型父级', () => {
    expect(resolveFrontSurface([
      { name: 'index' }, { name: 'about' }, { name: 'unconfigured-child' },
    ])).toBe('reading')
  })

  it('查找外观时跳过存在配置但未声明外观的子级', () => {
    expect(resolveFrontSurface([{ name: 'about' }, { name: 'user' }])).toBe('reading')
  })

  it('最深的显式配置可覆盖父级阅读型外观', () => {
    expect(resolveFrontSurface([{ name: 'about' }, { name: 'favorite' }])).toBe('scenic')
  })

  it('无名和 Symbol 路由不阻止父级外观继承', () => {
    expect(resolveFrontSurface([
      { name: 'article' }, { name: undefined }, { name: Symbol('child') },
    ])).toBe('reading')
  })

  it('空匹配和未知路由安全回退为图片体系', () => {
    expect(resolveFrontSurface([])).toBe('scenic')
    expect(resolveFrontSurface([{ name: 'unknown' }])).toBe('scenic')
    expect(resolveFrontSurface([{ name: undefined }])).toBe('scenic')
    expect(resolveFrontSurface([{ name: Symbol('unknown') }])).toBe('scenic')
  })

  it('路由查询参数、锚点和连续切换不残留旧外观', () => {
    const component = { render: () => null }
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/', name: 'index', component },
        { path: '/about', name: 'about', component },
        { path: '/article', name: 'article', component },
        { path: '/travel', name: 'travel', component },
      ],
    })
    const cases = [
      ['/article?id=13', 'reading'],
      ['/travel', 'scenic'],
      ['/about#about-sections', 'reading'],
      ['/', 'scenic'],
      ['/article?id=14#heading', 'reading'],
    ] as const
    for (const [url, expected] of cases) {
      expect(resolveFrontSurface(router.resolve(url).matched)).toBe(expected)
    }
  })

  it('外观解析不修改配置或输入，并保留页脚契约', () => {
    const matched = Object.freeze([
      Object.freeze({ name: 'article' }),
      Object.freeze({ name: 'unknown' }),
    ])
    const before = JSON.stringify(routeMeta)
    expect(resolveFrontSurface(matched)).toBe('reading')
    expect(JSON.stringify(routeMeta)).toBe(before)
    expect(routeMeta.article.mask).toBe('fade-up')
    expect(routeMeta.about.mask).toBe('fade-up')
    expect(routeMeta.index.mask).toBe('fade-down')
    expect(routeMeta.index.cover).toBe(true)
    expect(routeMeta.message.cover).toBeUndefined()
    expect(routeMeta.user.visible).toBe(false)
  })
})

describe('主题作用域契约', () => {
  // 命中真实路由表：后台子路由继承 meta.scope，前台与登录重定向各归其域
  const component = { render: () => null }
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'index', component },
      { path: '/article', name: 'article', component },
      { path: '/admin', name: 'admin', meta: { scope: 'admin' }, component, children: [
        { path: 'main', name: 'main', component },
      ] },
      { path: '/admin/verify', name: 'verify', meta: { scope: 'admin' }, component },
    ],
  })

  it('前台路由解析为 front 域', () => {
    expect(resolveThemeScope(router.resolve('/article?id=1').matched)).toBe('front')
  })

  it('后台子路由继承父级 admin 域', () => {
    expect(resolveThemeScope(router.resolve('/admin/main').matched)).toBe('admin')
  })

  it('后台登录页独立标 admin 域', () => {
    expect(resolveThemeScope(router.resolve('/admin/verify').matched)).toBe('admin')
  })

  it('空匹配和无标记路由回退 front 域', () => {
    expect(resolveThemeScope([])).toBe('front')
    expect(resolveThemeScope([{ meta: {} }])).toBe('front')
  })
})
