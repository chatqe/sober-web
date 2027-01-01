export const aboutSections = {
  Programs: '项目 · Programs',
  Learnings: '学习记录 · Learnings',
  sponsorship: '赞赏码 · Sponsorship',
} as const

export type AboutSection = keyof typeof aboutSections
export type ProjectSection = Exclude<AboutSection, 'sponsorship'>

// 站内入口只接受根相对路径，站外地址只接受不含用户信息的 HTTP(S) 链接。
export function aboutLink(raw?: string): string {
  const value = raw?.trim() ?? ''
  if (!value || /[\s\\\u0000-\u001f\u007f]/.test(value)) return ''
  if (value.startsWith('/') && !value.startsWith('//')) return value
  if (!/^https?:\/\/[^/]/i.test(value)) return ''
  try {
    const parsed = new URL(value)
    return parsed.username || parsed.password ? '' : parsed.href
  } catch {
    return ''
  }
}
