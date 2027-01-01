import { computed, onScopeDispose, reactive, watch, type Ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useUserStore } from '@/stores'
import { deleteOwnComment, reportComment } from '@/api/modules/comment'
import { useCommentLikes, type LikeableComment } from './useCommentLikes'

export function useCommentActions(
  items: Readonly<Ref<LikeableComment[]>>,
  source: () => string,
  login: () => void,
  onDelete: () => void,
) {
  const user = useUserStore()
  const userId = computed(() => user.currentUser?.id)
  const likes = useCommentLikes(items, userId)
  const reported = reactive(new Set<string>())
  const busy = reactive(new Set<string>())
  let version = 0
  watch([source, userId], () => {
    version++
    reported.clear()
    busy.clear()
  }, { flush: 'sync' })
  onScopeDispose(() => { version++ })

  function owns(item: LikeableComment) {
    return !!userId.value && userId.value === (item.authorId ?? item.userId)
  }

  async function moderate(item: LikeableComment) {
    if (!userId.value) return login()
    if (busy.has(item.id) || reported.has(item.id)) return
    const current = version
    const remove = owns(item)
    busy.add(item.id)
    try {
      await ElMessageBox.confirm(
        remove ? '删除后这条评论和下方的回复将不再显示。' : '这条评论会交给管理员审核。每个账号只能举报同一条评论一次。',
        remove ? '删除我的评论' : '举报这条评论',
        { confirmButtonText: remove ? '删除' : '确认举报', cancelButtonText: '取消', type: 'warning' },
      )
      if (version !== current) return
      if (remove) await deleteOwnComment(item.id)
      else await reportComment(item.id)
      if (version !== current) return
      if (remove) onDelete()
      else reported.add(item.id)
      ElMessage.success(remove ? '评论已删除' : '举报已提交，感谢反馈')
    } catch {
      // 取消时保留原状态，网络错误由统一拦截器提示，允许重试。
    } finally {
      if (current === version) busy.delete(item.id)
    }
  }

  return reactive({
    ...likes, owns, reported, busy, moderate,
    like: (item: LikeableComment) => userId.value ? likes.toggleLike(item) : login(),
  })
}

export type CommentActions = ReturnType<typeof useCommentActions>
