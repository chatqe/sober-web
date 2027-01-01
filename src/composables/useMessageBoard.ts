import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { useAuthStore, useUiStore } from '@/stores'
import { messageApi } from '@/api/modules/message'
import type { MessageVO } from '@/types/modules/messageVO'
import type { MessageReplyVO } from '@/types/modules/messageReplyVO'

type BoardItem = MessageVO & { id: string }

export function useMessageBoard() {
  const comments = ref<BoardItem[]>([])
  const pagination = reactive({ current: 1, size: 10, total: 0 })
  const loading = ref(true)
  const failedPage = ref<number>()
  const loaded = ref(false)
  let version = 0
  let disposed = false

  async function loadPage(page = 1) {
    if (disposed || !Number.isSafeInteger(page) || page < 1) return
    const id = ++version
    loading.value = true
    failedPage.value = undefined
    try {
      const result = await messageApi.list({ pageNum: page, pageSize: pagination.size, sortBy: 'latest' })
      if (id !== version) return
      const { list, total, pageNum } = result
      if (!Array.isArray(list) || !list.every(item => !!item?.id)
          || typeof total !== 'number' || !Number.isSafeInteger(total) || total < list.length) {
        throw new Error('留言分页数据不完整')
      }
      const last = Math.max(1, Math.ceil(total / pagination.size))
      if (!list.length && page > last) {
        await loadPage(last)
        return
      }
      if (!list.length && total) throw new Error('留言列表与总数不一致')
      comments.value = list.map(item => ({ ...item, id: String(item.id) }))
      pagination.total = total
      pagination.current = pageNum && pageNum >= 1 && pageNum <= last ? pageNum : Math.min(page, last)
      loaded.value = true
    } catch {
      // 保留上一页数据和位置。错误提示由请求拦截器处理，重试仍指向失败的页码。
      if (id === version) failedPage.value = page
    } finally {
      if (id === version) loading.value = false
    }
  }

  onMounted(() => loadPage())
  onBeforeUnmount(() => { disposed = true; version++ })
  return { comments, pagination, loading, loaded, failedPage, loadPage }
}

export function useMessageComposer() {
  const auth = useAuthStore()
  const ui = useUiStore()
  const user = computed(() => auth.web.status === 'verified' ? auth.web.session?.user : undefined)
  const needsEmail = computed(() => !!user.value && !user.value.email?.trim())
  const draft = ref('')
  const saving = ref(false)
  let disposed = false
  onBeforeUnmount(() => { disposed = true })

  // 游客登录后继续编辑。退出或切换已登录账号时清空原账号的草稿。
  watch(() => user.value?.id, (next, previous) => {
    if (previous && next !== previous) draft.value = ''
  }, { flush: 'sync' })

  async function submit() {
    if (disposed || saving.value) return false
    const snapshot = auth.snapshot('web')
    if (!user.value) {
      ui.openAuthModal()
      return false
    }
    if (needsEmail.value) {
      ElMessage.warning('请先在个人中心绑定邮箱')
      return false
    }
    const content = draft.value.trim()
    if (!content || content.length > 1000) {
      ElMessage.warning(content ? '留言不能超过 1000 字' : '请先写下留言')
      return false
    }
    saving.value = true
    try {
      await messageApi.save({ content })
      if (disposed || !auth.matches(snapshot)) return false
      if (draft.value.trim() === content) draft.value = ''
      ElMessage.success('留言成功！')
      return true
    } catch {
      return false
    } finally {
      saving.value = false
    }
  }

  return { user, needsEmail, draft, saving, submit }
}

interface Thread {
  open: boolean
  loading: boolean
  failed: boolean
  expanded: boolean
  replies?: MessageReplyVO[]
}

// 每页独立缓存。翻页后，即使旧请求完成也只能更新已丢弃的对象。
export function useMessageReplies(comments: ReturnType<typeof useMessageBoard>['comments']) {
  const threads = ref<Record<string, Thread>>({})
  watch(comments, () => { threads.value = {} }, { flush: 'sync' })

  async function loadReplies(item: BoardItem) {
    const thread = threads.value[item.id]
    if (!thread || thread.loading) return
    thread.loading = true
    thread.failed = false
    try {
      const rows = await messageApi.getReplies(item.id)
      if (!Array.isArray(rows)) throw new Error('留言回复数据不完整')
      thread.replies = rows
      item.replyCount = rows.length
    } catch {
      thread.failed = true
    } finally {
      thread.loading = false
    }
  }

  function toggleReplies(item: BoardItem) {
    threads.value[item.id] ??= { open: false, loading: false, failed: false, expanded: false }
    const thread = threads.value[item.id]
    thread.open = !thread.open
    thread.expanded = false
    if (thread.open && !thread.replies) void loadReplies(item)
  }

  return { threads, loadReplies, toggleReplies }
}
