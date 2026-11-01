<template>
  <div class="verify-page admin-login" :data-theme="uiStore.isDarkFor('admin') ? 'dark' : 'light'">
    <div class="verify-card">
      <div class="avatar-wrap">
        <el-avatar :size="50" :src="webInfoAvatar" />
      </div>
      <div class="form-item">
        <el-input v-model="account" placeholder="请输入账号">
          <template #prefix><el-icon><User /></el-icon></template>
        </el-input>
      </div>
      <div class="form-item">
        <el-input v-model="password" type="password" placeholder="请输入密码" show-password>
          <template #prefix><el-icon><Lock /></el-icon></template>
        </el-input>
      </div>
      <div class="form-item">
        <el-button type="primary" class="login-btn" :loading="submitting" @click="login">登录</el-button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, inject, computed } from 'vue'
import { useRoute } from 'vue-router'
import router from '@/router'
import { ElMessage } from 'element-plus'
import { User, Lock } from '@element-plus/icons-vue'
import { useWebInfoStore, useUiStore } from '@/stores'
import { safeAdminRedirect } from '@/auth/navigation'
import { isCancel } from 'axios'
import { authApi } from '@/api/modules'

interface CommonUtils {
  isEmpty: (value: any) => boolean
  encrypt: (value: string) => string
}
interface AppConstants {
  [key: string]: any
}

const $constant = inject<AppConstants>('$constant')!
const $common = inject<CommonUtils>('$common')!
const webInfoStore = useWebInfoStore()
const uiStore = useUiStore()
const route = useRoute()

const account = ref<string>('')
const password = ref<string>('')
const submitting = ref(false)
const webInfoAvatar = computed(() => webInfoStore.webInfo?.avatar || '')

const login = async () => {
  if (submitting.value) return
  if ($common.isEmpty(account.value) || $common.isEmpty(password.value)) {
    ElMessage.error('请输入账号或密码！')
    return
  }
  submitting.value = true
  try {
    const session = await authApi.login({
      account: account.value.trim(),
      password: $common.encrypt(password.value.trim()),
    }, 'admin')
    account.value = ''
    password.value = ''
    await router.replace(safeAdminRedirect(route.query.redirect, session.user.userType))
  } catch (error: any) {
    if (!isCancel(error)) ElMessage.error(error.message || '登录失败')
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.verify-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--admin-bg);
}
.verify-card {
  width: 380px;
  background: var(--admin-card);
  border-radius: 16px;
  padding: 40px 32px 32px;
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.08);
  text-align: center;
}
.avatar-wrap {
  margin-bottom: 20px;
}
.form-item {
  margin: 16px 0;
}
.login-btn {
  width: 100%;
  height: 44px;
  border-radius: 8px;
  font-size: 15px;
}
</style>
