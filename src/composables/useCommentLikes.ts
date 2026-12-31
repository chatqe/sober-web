import { computed, reactive, ref, watch, type Ref } from 'vue'
import { ElMessage } from 'element-plus'
import { getLikedComments, likeBehavior, unlikeBehavior } from '@/api/modules/behavior'
import type { Comment } from '@/types'

export function useCommentLikes(comments: Ref<Comment[]>, userId: Ref<string | undefined>) {
  const liked = reactive(new Set<string>())
  const pending = reactive(new Set<string>())
  const loading = ref(false)
  const failed = ref(false)
  const ids = computed(() => comments.value.flatMap(item =>
    [item.id, ...(item.childComments?.list ?? []).map((reply: Comment) => reply.id)]))
  let version = 0

  async function refresh() {
    const current = ++version
    liked.clear()
    loading.value = false
    failed.value = false
    if (!userId.value || !ids.value.length) return
    loading.value = true
    try {
      const result = await getLikedComments(ids.value)
      if (current === version) result.forEach(id => liked.add(id))
    } catch {
      if (current === version) failed.value = true
    } finally {
      if (current === version) loading.value = false
    }
  }
  watch([userId, ids], refresh, { immediate: true })

  async function toggleLike(item: Comment) {
    if (!userId.value) return ElMessage.warning('请先登录')
    if (pending.has(item.id) || loading.value) return
    if (failed.value) return refresh()
    pending.add(item.id)
    const remove = liked.has(item.id)
    const current = version
    try {
      const action = remove ? unlikeBehavior : likeBehavior
      await action({ bizType: 3, bizId: item.id })
      if (version !== current) return await refresh()
      if (remove) liked.delete(item.id)
      else liked.add(item.id)
      item.likeCount = Math.max(0, (item.likeCount ?? 0) + (remove ? -1 : 1))
    } catch {
      if (current === version) await refresh()
    } finally {
      pending.delete(item.id)
    }
  }
  return { liked, pending, loading, failed, toggleLike }
}
