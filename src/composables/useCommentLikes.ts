import { computed, onScopeDispose, reactive, ref, watch, type Ref } from 'vue'
import { ElMessage } from 'element-plus'
import { getLikedComments, likeBehavior, unlikeBehavior } from '@/api/modules/behavior'

export interface LikeableComment {
  id: string
  userId?: string
  authorId?: string
  likeCount?: number
  likeCnt?: number
  childComments?: { list: LikeableComment[] }
}

// 同一轮渲染中的多张动态卡片合并读取一次。不同账号永远不共享结果。
type Batch = { ids: Set<string>; promise: Promise<Set<string>> }
const batches = new Map<string, Batch>()

function readLikes(user: string, ids: string[]) {
  let batch = batches.get(user)
  if (!batch) {
    const pending = new Set<string>()
    batch = {
      ids: pending,
      promise: Promise.resolve().then(async () => {
        batches.delete(user)
        return new Set(await getLikedComments([...pending]))
      }),
    }
    batches.set(user, batch)
  }
  ids.forEach(id => batch.ids.add(id))
  return batch.promise
}

export function useCommentLikes(comments: Readonly<Ref<LikeableComment[]>>, userId: Ref<string | undefined>) {
  const liked = reactive(new Set<string>())
  const pending = reactive(new Set<string>())
  const loading = ref(false)
  const failed = ref(false)
  const items = computed(() => comments.value.flatMap(item => [item, ...(item.childComments?.list ?? [])]))
  const ids = computed(() => items.value.map(item => item.id).join(','))
  let version = 0
  let account = 0

  async function refresh() {
    const current = ++version
    const user = userId.value
    const requested = items.value.map(item => item.id)
    loading.value = false
    failed.value = false
    if (!user || !requested.length) {
      liked.clear()
      return
    }
    loading.value = true
    try {
      const result = await readLikes(user, requested)
      if (current !== version || user !== userId.value) return
      liked.clear()
      requested.forEach(id => { if (result.has(id)) liked.add(id) })
    } catch {
      if (current === version) failed.value = true
    } finally {
      if (current === version) loading.value = false
    }
  }
  watch(userId, () => {
    account++
    pending.clear()
    liked.clear()
  }, { flush: 'sync' })
  watch([userId, ids], refresh, { immediate: true })
  onScopeDispose(() => { account++; version++ })

  async function toggleLike(item: LikeableComment) {
    if (!userId.value) return ElMessage.warning('请先登录')
    if (pending.has(item.id) || loading.value) return
    if (failed.value) return refresh()
    pending.add(item.id)
    const remove = liked.has(item.id)
    const current = version
    const actor = account
    try {
      const action = remove ? unlikeBehavior : likeBehavior
      await action({ bizType: 3, bizId: item.id })
      if (actor !== account) return
      const count = Math.max(0, (item.likeCount ?? item.likeCnt ?? 0) + (remove ? -1 : 1))
      if ('likeCount' in item) item.likeCount = count
      else item.likeCnt = count
      if (version !== current) return await refresh()
      if (remove) liked.delete(item.id)
      else liked.add(item.id)
    } catch {
      if (actor === account) await refresh()
    } finally {
      if (actor === account) pending.delete(item.id)
    }
  }
  return { liked, pending, loading, failed, toggleLike, refresh }
}
