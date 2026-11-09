<template>
  <div class="tab-bar">
    <div class="tab-scroll" ref="scrollRef">
      <div
        v-for="tab in tabs"
        :key="tab.path"
        :class="['tab-item', { active: tab.path === activePath }]"
        @click="handleClick(tab)"
      >
        <span class="tab-title">{{ tab.title }}</span>
        <el-icon
          v-if="tab.path !== store.homePath"
          class="tab-close"
          @click.stop="handleClose(tab.path)"
        ><Close /></el-icon>
      </div>
    </div>
    <div class="tab-more">
      <el-icon><ArrowDown /></el-icon>
    </div>
    <el-dropdown :show-timeout="80" :hide-timeout="120" @command="handleMoreCommand">
      <template #dropdown>
        <el-dropdown-menu>
          <el-dropdown-item command="closeOthers">关闭其他</el-dropdown-item>
          <el-dropdown-item command="closeAll">关闭全部</el-dropdown-item>
        </el-dropdown-menu>
      </template>
    </el-dropdown>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, nextTick, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAdminTabsStore, type RouteTab } from '@/stores/modules/adminTabs'
import { Close, ArrowDown } from '@element-plus/icons-vue'

const route = useRoute()
const router = useRouter()
const store = useAdminTabsStore()

const tabs = computed(() => store.tabs)
const activePath = computed(() => store.activePath)

const scrollRef = ref<HTMLElement | null>(null)

const scrollToTab = (path: string): void => {
  const el = scrollRef.value
  if (!el) return
  const items = el.querySelectorAll<HTMLElement>('.tab-item')
  const target = Array.from(items).find(i => i.dataset.path === path)
  if (target) {
    target.scrollIntoView({ block: 'nearest', inline: 'center' })
  }
}

const handleClick = (tab: RouteTab): void => {
  // 优先用页签记住的 fullPath(含 ?id 等)，切回时还原到同一个 keep-alive 编辑会话
  router.push(tab.fullPath || tab.path)
}

const handleClose = (path: string): void => {
  store.closeTab(path)
  const remaining = store.tabs
  if (remaining.length > 0) {
    const last = remaining[remaining.length - 1]
    router.push(last.fullPath || last.path)
  }
}

const handleMoreCommand = (cmd: string): void => {
  if (cmd === 'closeOthers') {
    const cur = store.tabs.find(t => t.path === activePath.value)
    if (cur) store.closeOthers(cur.path)
    router.push(cur?.fullPath || cur?.path || store.homePath)
  } else {
    store.closeAll()
    router.push(store.homePath)
  }
}

const addTabFromRoute = (): void => {
  const current = router.currentRoute.value
  const path = current.path || current.fullPath.split('?')[0]
  if (!path) return
  store.addTab(current as any)
  nextTick(() => scrollToTab(path))
}

// 路由变更后自动添加页签
const removeRouteHook = router.afterEach(addTabFromRoute)
onBeforeUnmount(removeRouteHook)
</script>

<style scoped>
.tab-bar {
  display: flex;
  align-items: center;
  height: 38px;
  background: transparent;
  padding: 0 12px;
  gap: 4px;
  user-select: none;
}

.tab-scroll {
  display: flex;
  align-items: center;
  gap: 2px;
  flex: 1;
  overflow-x: auto;
  overflow-y: hidden;
  scroll-behavior: smooth;
  min-width: 0;
}
.tab-scroll::-webkit-scrollbar {
  display: none;
}

.tab-item {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: 5px;
  font-size: 12.5px;
  color: var(--admin-text-regular);
  cursor: pointer;
  white-space: nowrap;
  border: 1px solid transparent;
  transition: all 0.15s ease;
  flex-shrink: 0;
  background: var(--admin-card);
}
.tab-item:hover {
  color: var(--admin-accent);
}
.tab-item.active {
  color: var(--admin-accent);
  font-weight: 500;
}

.tab-title {
  max-width: 100px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tab-close {
  font-size: 12px;
  opacity: 0.5;
  border-radius: 3px;
  padding: 1px;
  transition: opacity 0.15s, background 0.15s;
  flex-shrink: 0;
}
.tab-close:hover {
  opacity: 1 !important;
  background: var(--admin-close-tint);
}

.tab-more {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: 4px;
  color: var(--admin-text-muted);
  cursor: pointer;
  flex-shrink: 0;
  transition: background 0.15s;
}
.tab-more:hover {
  background: var(--admin-active-bg);
  color: var(--admin-text-regular);
}
</style>
