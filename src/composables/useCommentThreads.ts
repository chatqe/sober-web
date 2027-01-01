import { computed, onScopeDispose, reactive, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { getCommentTotal, listComment, saveComment, type CommentOrder } from '@/api/modules/comment'
import type { Comment } from '@/types'

export interface ReplyTarget {
  parent: Comment
  root: Comment
}

export function useCommentThreads(
  props: { source: string; type: string },
  account: () => string | undefined,
  countChanged: (count: number) => void,
) {
  const comments = ref<Comment[]>([])
  const order = ref<CommentOrder>('newest')
  const page = reactive({ current: 1, size: 10, total: 0 })
  const count = ref<number>()
  const loading = ref(false)
  const loadFailed = ref(false)
  const countFailed = ref(false)
  const sending = ref(false)
  const loadingReplies = reactive(new Set<string>())
  const failedReplies = reactive(new Map<string, 'next' | 'latest'>())
  // 较长楼层保留当前已读页。新回复可先显示在“展开更多”后，不必下载所有中间页。
  const recent = reactive(new Map<string, Comment[]>())
  const sourceKey = computed(() => [props.type, props.source, account()].join(':'))
  let generation = 0
  let listVersion = 0
  let countVersion = 0
  let requestedPage = 1

  async function loadCount() {
    const key = ++countVersion
    countFailed.value = false
    try {
      const value = await getCommentTotal(props.source, props.type)
      if (key !== countVersion) return
      count.value = value
      countChanged(value)
    } catch {
      if (key === countVersion) countFailed.value = true
    }
  }

  async function loadPage(current = page.current): Promise<void> {
    requestedPage = current
    const key = ++listVersion
    loading.value = true
    loadFailed.value = false
    loadingReplies.clear()
    failedReplies.clear()
    try {
      const result = await listComment({
        source: props.source, commentType: props.type, current, size: page.size, order: order.value,
      })
      if (key !== listVersion) return
      const last = Math.max(1, result.pages)
      if (!result.list.length && current > last) return await loadPage(last)
      comments.value = result.list
      recent.clear()
      page.current = result.pageNum
      page.total = result.total
    } catch {
      if (key === listVersion) loadFailed.value = true
    } finally {
      if (key === listVersion) loading.value = false
    }
  }

  function refresh(current = loadFailed.value ? requestedPage : page.current) {
    void loadCount()
    return loadPage(current)
  }

  async function readReplies(root: Comment, mode: 'next' | 'latest' = 'next') {
    const child = root.childComments
    if (!child || loading.value || loadingReplies.has(root.id)) return
    const key = listVersion
    const size = child.pageSize || 5
    const next = child.pageNum + 1
    const current = mode === 'latest' ? Math.ceil((child.total + 1) / size) : next
    if (mode === 'next' && current > child.pages) return
    loadingReplies.add(root.id)
    failedReplies.delete(root.id)
    try {
      const params = { source: props.source, commentType: props.type, rootId: root.id, size }
      let result = await listComment({ ...params, current })
      if (key !== listVersion) return
      if (mode === 'latest' && result.pages > current) {
        result = await listComment({ ...params, current: result.pages })
        if (key !== listVersion) return
      }
      if (result.total < child.total || (!result.list.length && child.total)) {
        // 其他人删除了回复，分页边界已经改变。
        await refresh()
        return
      }
      child.total = result.total
      child.pages = result.pages
      if (result.pageNum > next) {
        const tail = new Map([...(recent.get(root.id) ?? []), ...result.list].map(item => [item.id, item]))
        recent.set(root.id, [...tail.values()])
        return
      }
      const merged = new Map([...child.list, ...result.list].map(item => [item.id, item]))
      child.list = [...merged.values()]
      child.pageNum = result.pageNum
      const tail = (recent.get(root.id) ?? []).filter(item => !merged.has(item.id))
      if (child.list.length + tail.length >= child.total) {
        child.list.push(...tail)
        child.pageNum = child.pages
        recent.delete(root.id)
      } else recent.set(root.id, tail)
    } catch {
      if (key === listVersion) failedReplies.set(root.id, mode)
    } finally {
      if (key === listVersion) loadingReplies.delete(root.id)
    }
  }

  async function publish(content: string, notifyReply: boolean, target?: ReplyTarget): Promise<boolean> {
    if (sending.value || !account() || !content.trim()) return false
    const current = generation
    sending.value = true
    try {
      await saveComment({
        source: props.source, type: props.type, content: content.trim(), notifyReply,
        parentId: target?.parent.id ?? '0',
      })
      if (current !== generation) return false
      ElMessage.success(target ? '回复已发布' : '评论已发布')
      // 写入成功后只重试读取。刷新失败时不能让同一份草稿再提交一次。
      if (target?.root.childComments && !loading.value && comments.value.includes(target.root) && !loadingReplies.has(target.root.id)) {
        void loadCount()
        void readReplies(target.root, 'latest')
      } else {
        if (!target) order.value = 'newest'
        void refresh(target ? page.current : 1)
      }
      return true
    } catch {
      return false
    } finally {
      if (current === generation) sending.value = false
    }
  }

  function invalidate() {
    generation++
    listVersion++
    countVersion++
  }

  watch(sourceKey, () => {
    invalidate()
    comments.value = []
    count.value = undefined
    recent.clear()
    sending.value = false
    page.current = 1
    page.total = 0
    order.value = 'newest'
    loading.value = loadFailed.value = countFailed.value = false
    loadingReplies.clear()
    failedReplies.clear()
    if (props.source) void refresh(1)
  }, { immediate: true })
  onScopeDispose(invalidate)

  return {
    comments, order, page, count, loading, loadFailed, countFailed, sending, sourceKey, recent,
    loadingReplies, failedReplies, loadCount, loadPage, refresh, readReplies, publish,
  }
}
