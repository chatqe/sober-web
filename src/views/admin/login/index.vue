<template>
  <div class="verify-page admin-login" :data-theme="uiStore.isDarkFor('admin') ? 'dark' : 'light'">
    <div class="login-shell">
      <!-- 左：品牌展示面板（移动端隐藏，信息在右栏头部兜底） -->
      <aside class="login-brand">
        <span class="brand-glow brand-glow--1" aria-hidden="true"></span>
        <span class="brand-glow brand-glow--2" aria-hidden="true"></span>

        <div class="brand-head">
          <el-avatar :size="38" :src="webInfoAvatar" class="brand-logo" />
          <span class="brand-name">{{ siteName }}</span>
        </div>

        <div class="brand-body">
          <h2 class="brand-title">管理控制台</h2>
          <p class="brand-sub">{{ siteName }} · 一体化内容与数据运营平台</p>
          <ul class="brand-features">
            <li>内容与数据一体化管理</li>
            <li>多角色权限与操作留痕</li>
            <li>深浅双主题 · 全响应式布局</li>
          </ul>
        </div>

        <div class="brand-foot">© {{ year }} {{ siteName }}</div>
      </aside>

      <!-- 右：登录表单 -->
      <main class="login-main">
        <el-tooltip :content="themeLabel + '（点击切换）'" placement="bottom">
          <button type="button" class="theme-toggle" @click="toggleTheme">
            <el-icon :size="18">
              <Monitor v-if="uiStore.themeModes.admin === 'auto'" />
              <Sunny v-else-if="uiStore.isDarkFor('admin')" />
              <Moon v-else />
            </el-icon>
          </button>
        </el-tooltip>

        <div class="login-head">
          <div class="head-brand">
            <el-avatar :size="32" :src="webInfoAvatar" />
            <span>{{ siteName }}</span>
          </div>
          <h1 class="login-title">欢迎回来</h1>
          <p class="login-desc">登录 {{ siteName }} 以继续</p>
        </div>

        <el-form class="login-form" @submit.prevent>
          <el-form-item>
            <el-input
              v-model="account"
              size="large"
              placeholder="请输入账号"
              clearable
              @keyup.enter="login"
            >
              <template #prefix><el-icon><User /></el-icon></template>
            </el-input>
          </el-form-item>
          <el-form-item>
            <el-input
              v-model="password"
              size="large"
              type="password"
              placeholder="请输入密码"
              show-password
              @keyup.enter="login"
            >
              <template #prefix><el-icon><Lock /></el-icon></template>
            </el-input>
          </el-form-item>
          <el-button type="primary" size="large" class="login-btn" :loading="submitting" @click="login">
            登 录
          </el-button>
        </el-form>

        <div class="login-foot">
          <span class="foot-copy">© {{ year }} {{ siteName }}</span>
          <button type="button" class="forgot" @click="onForgot">忘记密码？</button>
        </div>
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, inject, computed } from 'vue'
import { useRoute } from 'vue-router'
import router from '@/router'
import { ElMessage } from 'element-plus'
import { User, Lock, Sunny, Moon, Monitor } from '@element-plus/icons-vue'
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
const year = new Date().getFullYear()

const webInfoAvatar = computed(() => webInfoStore.webInfo?.avatar || '')
const siteName = computed(() => webInfoStore.webInfo?.webName || '管理后台')
const themeLabel = computed(() => ({ light: '浅色', dark: '深色', auto: '跟随系统' }[uiStore.themeModes.admin]))

// 后台域三态循环（浅色 → 深色 → 跟随系统）；与后台顶栏开关同源，登录页即可预览主题
const toggleTheme = () => uiStore.cycleScopeMode('admin')

const onForgot = () => ElMessage.info('如忘记密码，请联系站点管理员重置')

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
  padding: 24px;
  background: var(--admin-bg);
}

/* 主体：单张抬升卡片，桌面分两栏（左品牌 / 右表单） */
.login-shell {
  position: relative;
  width: min(940px, 100%);
  display: grid;
  grid-template-columns: 1.02fr 1fr;
  background: var(--admin-card);
  border: 1px solid var(--admin-border);
  border-radius: 20px;
  overflow: hidden;
  box-shadow: 0 24px 60px rgba(15, 23, 42, 0.16);
}

/* ===== 左：品牌面板 ===== */
.login-brand {
  position: relative;
  display: flex;
  flex-direction: column;
  padding: 44px 40px;
  color: #fff;
  background: linear-gradient(150deg, #4f46e5 0%, #6366f1 42%, #8b5cf6 74%, #d946ef 100%);
  overflow: hidden;
}
.brand-glow {
  position: absolute;
  border-radius: 50%;
  filter: blur(6px);
  pointer-events: none;
}
.brand-glow--1 {
  width: 260px; height: 260px;
  top: -80px; right: -60px;
  background: radial-gradient(circle, rgba(255, 255, 255, 0.28) 0%, rgba(255, 255, 255, 0) 70%);
}
.brand-glow--2 {
  width: 320px; height: 320px;
  bottom: -120px; left: -80px;
  background: radial-gradient(circle, rgba(255, 255, 255, 0.18) 0%, rgba(255, 255, 255, 0) 70%);
}
.brand-head {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  z-index: 1;
}
.brand-logo {
  background: rgba(255, 255, 255, 0.2);
  border: 1px solid rgba(255, 255, 255, 0.35);
}
.brand-name {
  font-size: 16px;
  font-weight: 600;
  letter-spacing: 0.3px;
}
.brand-body {
  position: relative;
  z-index: 1;
  margin: auto 0;
  padding: 32px 0;
}
.brand-title {
  margin: 0 0 12px;
  font-size: 30px;
  font-weight: 700;
  line-height: 1.25;
}
.brand-sub {
  margin: 0 0 24px;
  font-size: 14px;
  line-height: 1.6;
  color: rgba(255, 255, 255, 0.85);
}
.brand-features {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.brand-features li {
  position: relative;
  padding-left: 24px;
  font-size: 14px;
  color: rgba(255, 255, 255, 0.92);
}
.brand-features li::before {
  content: '';
  position: absolute;
  left: 0; top: 50%;
  width: 8px; height: 8px;
  margin-top: -4px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.9);
  box-shadow: 0 0 0 4px rgba(255, 255, 255, 0.22);
}
.brand-foot {
  position: relative;
  z-index: 1;
  font-size: 12.5px;
  color: rgba(255, 255, 255, 0.72);
}

/* ===== 右：登录表单 ===== */
.login-main {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 48px 44px;
}
.theme-toggle {
  position: absolute;
  top: 20px; right: 20px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px; height: 36px;
  padding: 0;
  border: 1px solid var(--admin-border);
  border-radius: 10px;
  background: var(--admin-card);
  color: var(--admin-text-secondary);
  cursor: pointer;
  transition: background-color 0.18s ease, color 0.18s ease, border-color 0.18s ease;
}
.theme-toggle:hover {
  background: var(--admin-hover-bg);
  border-color: var(--admin-border-hover);
  color: var(--admin-accent);
}

.login-head { margin-bottom: 28px; }
.head-brand {
  display: none;
  align-items: center;
  gap: 8px;
  margin-bottom: 18px;
  font-size: 15px;
  font-weight: 600;
  color: var(--admin-text);
}
.login-title {
  margin: 0 0 6px;
  font-size: 24px;
  font-weight: 700;
  color: var(--admin-text);
}
.login-desc {
  margin: 0;
  font-size: 14px;
  color: var(--admin-text-secondary);
}

.login-form :deep(.el-form-item) { margin-bottom: 20px; }

/* 输入框现代化：柔和填充 + 清晰边框 + 大圆角 + 聚焦 accent 光环（EP 用 inset box-shadow 描边） */
.login-form :deep(.el-input__wrapper) {
  background: var(--admin-subtle);
  border-radius: 12px;
  box-shadow: 0 0 0 1px var(--admin-border) inset;
  padding: 5px 13px;
  transition: box-shadow 0.18s ease;
}
.login-form :deep(.el-input__wrapper:hover) {
  box-shadow: 0 0 0 1px var(--admin-border-hover) inset;
}
.login-form :deep(.el-input__wrapper.is-focus) {
  box-shadow: 0 0 0 1.5px var(--admin-accent) inset,
    0 0 0 3px color-mix(in srgb, var(--admin-accent) 15%, transparent);
}
.login-form :deep(.el-input__inner) {
  height: 32px;
  font-size: 14px;
  color: var(--admin-text);
}
.login-form :deep(.el-input__inner::placeholder) { color: var(--admin-text-muted); }
.login-form :deep(.el-input__prefix),
.login-form :deep(.el-input__suffix) { color: var(--admin-text-muted); }
.login-form :deep(.el-input__prefix .el-icon) { font-size: 16px; }
.login-form :deep(.el-input__wrapper.is-focus .el-input__prefix) { color: var(--admin-accent); }

/* 浏览器自动填充会强塞一层不随主题的灰黄底（显呆的根因之一），
   用 inset 阴影按当前主题弱表面覆盖回去，文字/光标取语义色 */
.login-form :deep(.el-input__inner:-webkit-autofill),
.login-form :deep(.el-input__inner:-webkit-autofill:hover),
.login-form :deep(.el-input__inner:-webkit-autofill:focus) {
  -webkit-text-fill-color: var(--admin-text);
  caret-color: var(--admin-text);
  -webkit-box-shadow: 0 0 0 1000px var(--admin-subtle) inset;
  transition: background-color 9999s ease-in-out 0s;
}

.login-btn {
  width: 100%;
  margin-top: 4px;
  border: none;
  border-radius: 10px;
  font-size: 15px;
  letter-spacing: 2px;
  background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%);
  transition: filter 0.18s ease, box-shadow 0.18s ease;
}
.login-btn:hover,
.login-btn:focus {
  filter: brightness(1.08);
  box-shadow: 0 8px 22px rgba(79, 70, 229, 0.32);
}

.login-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 26px;
  font-size: 12.5px;
  color: var(--admin-text-muted);
}
.foot-copy { display: none; }
.forgot {
  padding: 0;
  border: none;
  background: transparent;
  color: var(--admin-accent);
  font-size: 12.5px;
  cursor: pointer;
}
.forgot:hover { text-decoration: underline; }

/* ===== 响应式：窄屏收为单栏，隐藏品牌面板，右栏兜底品牌与版权 ===== */
@media (max-width: 860px) {
  .login-shell { grid-template-columns: 1fr; max-width: 440px; }
  .login-brand { display: none; }
  .login-main { padding: 40px 30px 32px; }
  .head-brand { display: flex; }
  .foot-copy { display: inline; }
}
</style>
