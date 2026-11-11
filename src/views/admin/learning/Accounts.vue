<template>
  <div class="page-container">
    <ProTable :loading="loading" :show-pagination="false" :show-density="false">
      <template #header>
        <div class="learning-admin-heading">
          <div>
            <h1>墨墨账号</h1>
            <p>管理自己的墨墨连接，并选择前台学习使用的账号。凭据加密保存，页面不会回显 Token。</p>
          </div>
        </div>
      </template>
      <template #toolbar>
        <el-button :loading="loading" @click="load">刷新账号</el-button>
        <el-button type="primary" :disabled="loading" @click="openForm()">新增账号</el-button>
      </template>

      <el-alert v-if="error" :title="error" type="error" :closable="false" show-icon class="learning-admin-alert" />
      <el-table :data="accounts ?? []" border stripe empty-text="还没有墨墨账号，请先新增">
        <el-table-column prop="name" label="账号名称" min-width="180" show-overflow-tooltip />
        <el-table-column label="当前使用" width="110" align="center">
          <template #default="{ row }">
            <el-tag v-if="row.active" type="success" effect="light">当前账号</el-tag>
            <span v-else class="learning-admin-muted">未启用</span>
          </template>
        </el-table-column>
        <el-table-column label="凭据" width="110" align="center">
          <template #default="{ row }">
            <el-tag :type="row.credentialConfigured ? 'success' : 'warning'">
              {{ row.credentialConfigured ? '已配置' : '未配置' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="最近同步" width="110" align="center">
          <template #default="{ row }">
            <el-tag :type="row.lastSyncStatus === 'SUCCESS' ? 'success' : row.lastSyncStatus === 'FAILED' ? 'danger' : 'info'">
              {{ syncStatusLabel(row.lastSyncStatus) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="同步时间（北京）" min-width="180">
          <template #default="{ row }">{{ formatBeijingTime(row.lastSyncAt) }}</template>
        </el-table-column>
        <el-table-column prop="lastSyncMessage" label="安全状态说明" min-width="200" show-overflow-tooltip>
          <template #default="{ row }">{{ row.lastSyncMessage || '—' }}</template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right" align="center">
          <template #default="{ row }">
            <div class="learning-admin-row-actions">
              <el-button link type="primary" :disabled="!row.id || loading || !!activatingId" @click="openForm(row)">编辑</el-button>
              <el-button
                link
                type="primary"
                :disabled="!row.id || row.active || !row.credentialConfigured || loading || !!activatingId"
                :loading="activatingId === row.id"
                @click="activate(row)"
              >{{ row.active ? '已启用' : '设为当前' }}</el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>
    </ProTable>

    <el-dialog
      v-model="dialogVisible"
      :title="form.id.value ? '编辑墨墨账号' : '新增墨墨账号'"
      width="min(560px, 92vw)"
      class="pro-dialog"
      :close-on-click-modal="false"
      :close-on-press-escape="!form.saving.value"
      :show-close="!form.saving.value"
      destroy-on-close
      @closed="closeForm"
    >
      <el-form class="pro-form" label-width="88px" :disabled="form.saving.value" @submit.prevent="save">
        <el-form-item label="账号名称" required>
          <el-input v-model="form.name.value" class="pro-field--full" maxlength="80" show-word-limit placeholder="例如：我的墨墨主账号" autocomplete="off" />
        </el-form-item>
        <el-form-item label="墨墨 Token" :required="!form.id.value">
          <div class="learning-admin-field">
            <el-input
              v-model="form.token.value"
              class="pro-field--full"
              type="password"
              maxlength="4096"
              show-password
              autocomplete="new-password"
              :placeholder="form.id.value ? '留空则保留已保存的 Token' : '粘贴墨墨开放平台 Token'"
            />
            <p class="learning-admin-help">{{ form.id.value ? '只有需要更换凭据时才填写；保存或关闭后会清空本次输入。' : 'Token 仅用于同步，保存后不会再次显示。' }}</p>
          </div>
        </el-form-item>
      </el-form>
      <el-alert v-if="form.error.value" :title="form.error.value" type="warning" :closable="false" show-icon />
      <template #footer>
        <el-button :disabled="form.saving.value" @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="form.saving.value" @click="save">保存账号</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { learningAdminApi, type LearningAccountVO } from '@/api/modules/learning'
import { formatBeijingTime, syncStatusLabel, useLearningAccountForm, useLearningResource } from '@/composables/useLearningContext'

const { data: accounts, loading, error, run } = useLearningResource<LearningAccountVO[]>()
const form = useLearningAccountForm(learningAdminApi)
const dialogVisible = ref(false)
const activatingId = ref('')

function load() {
  return run(learningAdminApi.listAccounts, { message: '账号列表加载失败，请重试。' })
}

function openForm(account?: LearningAccountVO) {
  form.open(account)
  dialogVisible.value = true
}

function closeForm() {
  form.close()
}

async function save() {
  if (!await form.save()) return
  dialogVisible.value = false
  ElMessage.success(form.id.value ? '账号已更新' : '账号已创建，请手动设为当前账号')
  await load()
}

async function activate(account: LearningAccountVO) {
  if (!account.id || account.active || activatingId.value || loading.value) return
  activatingId.value = account.id
  try {
    await learningAdminApi.activateAccount(account.id)
    ElMessage.success(`已切换到「${account.name}」`)
    await load()
  } catch {
    // 拦截器负责 API 错误提示；保留当前账号列表。
  } finally {
    activatingId.value = ''
  }
}

watch([loading, error], ([isLoading, loadError]) => {
  if (isLoading || loadError) dialogVisible.value = false
})

onMounted(load)
</script>

<style scoped>
.page-container { color: var(--admin-text); }
.learning-admin-heading { margin-bottom: 20px; }
.learning-admin-heading h1 { margin: 0 0 8px; font-size: 20px; line-height: 1.4; }
.learning-admin-heading p { margin: 0; color: var(--admin-text-secondary); font-size: 13px; line-height: 1.7; }
.learning-admin-alert { margin-bottom: 16px; }
.learning-admin-muted { color: var(--admin-text-muted); }
.learning-admin-row-actions { display: flex; align-items: center; justify-content: center; gap: 12px; }
.learning-admin-row-actions :deep(.el-button + .el-button) { margin-left: 0; }
.learning-admin-field { width: 100%; }
.learning-admin-help { margin: 8px 0 0; color: var(--admin-text-secondary); font-size: 12px; line-height: 1.6; }
@media (max-width: 640px) {
  .learning-admin-row-actions { flex-wrap: wrap; gap: 6px 12px; }
}
</style>