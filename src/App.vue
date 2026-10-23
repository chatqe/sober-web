<script setup>
import { RouterView, useRoute } from 'vue-router'
import { computed } from 'vue'
import { useAuthStore } from '@/stores/modules/auth'

const route = useRoute()
const auth = useAuthStore()
const viewKey = computed(() => route.path === '/user'
  ? `user-${auth.web.generation}-${auth.web.status === 'verified'}` : undefined)
</script>

<template>
  <RouterView :key="viewKey" />
</template>

<style scoped>
</style>
