#!/usr/bin/env node
/**
 * 主题硬编码纪律检查（P2 首批引入）
 *
 * 规则：禁止新增硬编码浅色背景/字面色引用（见记忆规范「禁止新增硬编码浅色背景」）。
 * 做法：对 src/ 下 .vue/.css/.scss 扫描违规模式，与 temp/theme-hardcode-baseline.json
 * 基线（按文件聚合的命中数）比对；任何文件命中数超过基线即失败并列出新增行。
 * 存量收敛采用增量制：修掉一处后跑 --update 刷新基线，只降不升。
 *
 * 用法：
 *   node scripts/theme-hardcode-check.js            # CI/本地检查
 *   node scripts/theme-hardcode-check.js --update   # 收敛存量后刷新基线
 */
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'

const ROOT = path.resolve(import.meta.dirname, '..')
const SRC = path.join(ROOT, 'src')
const BASELINE_FILE = path.join(ROOT, 'temp', 'theme-hardcode-baseline.json')

// 违规模式：浅色硬背景、恒白/恒黑字面色引用（遮罩 rgba(255,255,255,0) 类透明值不算）
const PATTERNS = [
  { name: 'light-bg', re: /background(?:-color)?:\s*(?:white|#[fF]{3,6}\b|#[fF][0-9a-fA-F]{2,5}\b|rgba?\(\s*255\s*,\s*255\s*,\s*255\s*,?\s*[^)]*\))(?![;)]*\s*0\s*[;)])/, },
  { name: 'literal-color-ref', re: /color:\s*var\(--(?:black|white)\)/ },
]

function walk(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name)
    if (ent.isDirectory()) walk(p, out)
    else if (/\.(vue|css|scss)$/.test(ent.name)) out.push(p)
  }
  return out
}

function scan() {
  const hits = {} // relPath -> [{line, pattern, text}]
  for (const file of walk(SRC)) {
    const rel = path.relative(ROOT, file).replaceAll('\\', '/')
    if (rel.includes('assets/css/color.css')) continue // 变量定义本体豁免
    const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/)
    const found = []
    lines.forEach((text, i) => {
      const trimmed = text.trim()
      if (trimmed.startsWith('/*') || trimmed.startsWith('*') || trimmed.startsWith('//') || trimmed.startsWith('<!--')) return
      for (const { name, re } of PATTERNS) {
        // 全透明值（alpha 0）不构成视觉底色，跳过
        if (name === 'light-bg' && /rgba?\(\s*255\s*,\s*255\s*,\s*255\s*,\s*0\s*\)/.test(trimmed)) continue
        if (re.test(trimmed)) { found.push({ line: i + 1, pattern: name, text: trimmed }); break }
      }
    })
    if (found.length) hits[rel] = found
  }
  return hits
}

const hits = scan()

if (process.argv.includes('--update')) {
  fs.mkdirSync(path.dirname(BASELINE_FILE), { recursive: true })
  const baseline = Object.fromEntries(Object.entries(hits).map(([k, v]) => [k, v.length]))
  fs.writeFileSync(BASELINE_FILE, JSON.stringify(baseline, null, 2) + '\n', 'utf8')
  console.log(`[theme-hardcode-check] baseline updated: ${Object.values(baseline).reduce((a, b) => a + b, 0)} hits across ${Object.keys(baseline).length} files`)
  process.exit(0)
}

if (!fs.existsSync(BASELINE_FILE)) {
  console.error('[theme-hardcode-check] 缺少基线 temp/theme-hardcode-baseline.json，先运行: node scripts/theme-hardcode-check.js --update')
  process.exit(1)
}

const baseline = JSON.parse(fs.readFileSync(BASELINE_FILE, 'utf8'))
let failed = false
for (const [rel, found] of Object.entries(hits)) {
  const allowed = baseline[rel] || 0
  if (found.length > allowed) {
    failed = true
    console.error(`[theme-hardcode-check] ${rel}: 命中 ${found.length} 处，超过基线 ${allowed} 处（禁止新增硬编码浅色/字面色，请改用主题语义变量）`)
    for (const h of found.slice(allowed, allowed + 20)) console.error(`    ${rel}:${h.line} [${h.pattern}] ${h.text}`)
  }
}
if (failed) process.exit(1)
console.log('[theme-hardcode-check] OK：无新增硬编码主题色')
