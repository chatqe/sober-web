import { ref, watch, type Ref } from 'vue'
import { ElMessage } from 'element-plus'
import { likeBehavior, stateBehavior, unlikeBehavior } from '@/api/modules/behavior'
import { addArticleLikeCount } from '@/api/modules/article'
import type { ArticleVO } from '@/types/modules/articleVO'

const ARTICLE = 1
const LIKE = 1

export function useArticleLike(article: Ref<Pick<ArticleVO, 'id' | 'likeCount'> | null>, userId: Ref<string | undefined>) {
  const liked = ref(false)
  const pending = ref(false)
  const failed = ref(false)
  let version = 0

  async function refresh() {
    const current = ++version
    liked.value = false
    failed.value = false
    pending.value = false
    const id = article.value?.id
    if (!id || !userId.value) return
    pending.value = true
    try {
      const active = await stateBehavior({ bizId: id, bizType: ARTICLE, action: LIKE })
      if (current === version) liked.value = active
    } catch {
      if (current === version) failed.value = true
    } finally {
      if (current === version) pending.value = false
    }
  }

  watch([article, userId], refresh, { immediate: true, flush: 'sync' })

  async function toggleLike() {
    const detail = article.value
    if (!detail?.id || pending.value) return
    if (failed.value) return refresh()
    const cancel = liked.value
    const signedIn = !!userId.value
    if (!signedIn && cancel) return
    const current = version
    pending.value = true
    try {
      const dto = { bizId: detail.id, bizType: ARTICLE }
      if (!signedIn) await addArticleLikeCount({ articleId: detail.id, userId: null, operation: 1 })
      else if (cancel) await unlikeBehavior(dto)
      else await likeBehavior(dto)
      if (current !== version) return
      liked.value = !cancel
      detail.likeCount = Math.max(0, (detail.likeCount ?? 0) + (cancel ? -1 : 1))
      ElMessage.success(cancel ? '已取消点赞' : '点赞成功！')
    } catch {
      // 请求拦截器提示失败。登录用户重新读取状态，避免重复操作。
      if (signedIn && current === version) await refresh()
    } finally {
      if (current === version) pending.value = false
    }
  }

  return { liked, pending, failed, toggleLike }
}
