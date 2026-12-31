import { ref, watch, type Ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { stateBehavior, subscribeBehavior, unsubscribeBehavior } from '@/api/modules/behavior'

// 后端 BizTypeEnum.TAG 和 BehActionType.SUBSCRIBE
const TAG = 8
const SUBSCRIBE = 3

export function useTagSubscription(tagId: Ref<string | undefined>, userId: Ref<string | undefined>) {
  const subscribed = ref(false)
  const pending = ref(false)
  const failed = ref(false)
  let version = 0

  async function refresh() {
    const current = ++version
    subscribed.value = false
    failed.value = false
    pending.value = false
    if (!tagId.value || !userId.value) return
    pending.value = true
    try {
      const state = await stateBehavior({ bizId: tagId.value, bizType: TAG, action: SUBSCRIBE })
      if (version === current) subscribed.value = state
    } catch {
      if (version === current) failed.value = true
    } finally {
      if (version === current) pending.value = false
    }
  }

  watch([tagId, userId], refresh, { immediate: true, flush: 'sync' })

  async function toggle(name: string) {
    if (!userId.value) return ElMessage.warning('请先登录')
    if (!tagId.value || pending.value) return
    if (failed.value) return refresh()
    const current = version
    const dto = { bizId: tagId.value, bizType: TAG }
    const cancel = subscribed.value
    const action = cancel ? '取消订阅' : '订阅'
    pending.value = true
    try {
      const confirmed = await ElMessageBox.confirm(
        '确认' + action + '专栏【' + name + '】？' + (cancel ? '' : '新文章发布后将通过邮件通知你。'),
        action, { confirmButtonText: '确定', cancelButtonText: '取消', center: true }
      ).then(() => true, () => false)
      if (!confirmed || current !== version) return
      if (cancel) await unsubscribeBehavior(dto)
      else await subscribeBehavior(dto)
      if (current === version) {
        subscribed.value = !cancel
        ElMessage.success(action + '成功')
      }
    } catch {
      // 可能已写入但响应丢失，重新读取发信列表，提示由请求拦截器负责。
      if (current === version) await refresh()
    } finally {
      if (current === version) pending.value = false
    }
  }

  return { subscribed, pending, failed, toggle }
}
