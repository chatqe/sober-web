import { ref, watch, type Ref } from 'vue'
import { getArticleById } from '@/api/modules/article'
import type { ArticleVO as ArticleDetail } from '@/types/modules/articleVO'

export function useArticleReader(id: Ref<string>) {
  const article = ref<ArticleDetail | null>(null)
  const showPasswordDialog = ref(false)
  const password = ref('')
  const tips = ref('')
  const loading = ref(false)
  const error = ref('')
  let sequence = 0

  async function load(input?: string) {
    const request = ++sequence
    loading.value = true
    error.value = ''
    try {
      const detail = await getArticleById(id.value, input)
      if (sequence !== request) return
      if (!detail) throw new Error('文章不存在')
      article.value = detail
      showPasswordDialog.value = false
    } catch (e) {
      if (sequence !== request) return
      const message = e instanceof Error ? e.message : '读取文章失败'
      if (message.startsWith('密码错误')) {
        const hint = message.slice('密码错误'.length).trim()
        tips.value = input === undefined ? hint || '请输入文章密码' : '密码错误，请重试。' + hint
        showPasswordDialog.value = true
      } else if (showPasswordDialog.value) {
        tips.value = message
      } else {
        error.value = message
      }
    } finally {
      if (sequence === request) {
        password.value = ''
        loading.value = false
      }
    }
  }

  function submitPassword() {
    if (loading.value) return
    if (!password.value.trim()) {
      tips.value = '请先输入密码'
      return
    }
    return load(password.value)
  }

  watch(id, () => {
    article.value = null
    password.value = ''
    tips.value = ''
    showPasswordDialog.value = false
    if (id.value) void load()
    else {
      ++sequence
      loading.value = false
      error.value = '缺少文章编号'
    }
  }, { immediate: true, flush: 'sync' })

  return { article, showPasswordDialog, password, tips, loading, error, submitPassword, retry: () => load() }
}
