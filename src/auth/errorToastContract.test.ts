import { readFileSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * P3 守卫测试：错误提示唯一来源契约（见 README「错误提示唯一来源契约」）。
 * 扫描 src/views 全部页面，禁止在 catch 中用 ElMessage.error(error...) 重复弹
 * 拦截器已发出的 API 错误（双弹根因）。admin（2026-11 批次1-3）与 front（批次4）
 * 存量已全部收口，本测试防新增违规与存量回归。
 */
const VIEWS_DIR = join(process.cwd(), 'src/views')

// 合法白名单：页面 catch 弹错是“唯一提示来源”的场景——
// - admin/login/index.vue：登录请求 silent:true，拦截器不弹，页面必须自己弹
// - admin/article/Edit.vue：uploadMedia 上传链路提示归属调用方（有吞登记失败前科）
const ALLOWED_FILES = ['admin/login/index.vue', 'admin/article/Edit.vue']

const BANNED = /ElMessage\.error\(\s*error/

function collectVueFiles(dir: string): string[] {
  const out: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...collectVueFiles(full))
    else if (entry.name.endsWith('.vue')) out.push(full)
  }
  return out
}

const relPath = (file: string) => relative(VIEWS_DIR, file).replace(/\\/g, '/')

describe('错误提示唯一来源契约守卫', () => {
  const files = collectVueFiles(VIEWS_DIR)

  it('页面不得重复弹拦截器已发出的 API 错误（ElMessage.error(error...)）', () => {
    const violations = files
      .filter((f) => !ALLOWED_FILES.includes(relPath(f)))
      .filter((f) => BANNED.test(readFileSync(f, 'utf-8')))
      .map(relPath)
    expect(violations).toEqual([])
  })

  it('白名单文件仍应保持弹错（防止白名单过期漂移）', () => {
    for (const rel of ALLOWED_FILES) {
      expect(BANNED.test(readFileSync(join(VIEWS_DIR, rel), 'utf-8')), rel).toBe(true)
    }
  })
})
