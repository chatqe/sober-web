import { onMounted, ref } from 'vue'
import type { RMapStringListWeblinksVOData } from '@/types/modules/rMapStringListWeblinksVOData'

export function useGroupedLinks(fetchGroups: () => Promise<RMapStringListWeblinksVOData>) {
  const groups = ref<RMapStringListWeblinksVOData>({})
  const loading = ref(false)
  const failed = ref(false)

  async function load() {
    if (loading.value) return
    loading.value = true
    failed.value = false
    try {
      const result = await fetchGroups()
      groups.value = Object.fromEntries(Object.entries(result ?? {}).filter(([, items]) => items.length))
    } catch {
      failed.value = true
    } finally {
      loading.value = false
    }
  }
  onMounted(load)
  return { groups, loading, failed, load }
}
