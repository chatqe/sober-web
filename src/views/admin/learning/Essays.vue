<template>
  <div class="page-container">
    <ProTable
      v-model:page="pageNum"
      :page-size="pageSize"
      :total="total"
      :loading="loading"
      @page-change="load"
    >
      <template #header>
        <div class="learning-admin-heading">
          <div>
            <h1>范文管理</h1>
            <p>从今日词表创建草稿，把 DeepSeek 生成的范文粘贴保存；已保存的范文会出现在前台范文库。草稿绑定的账号、日期与词表不可更改。</p>
          </div>
        </div>
      </template>
      <template #toolbar>
        <el-select v-model="accountId" placeholder="全部账号" class="learning-admin-filter" clearable @change="search">
          <el-option v-for="item in accounts" :key="item.id" :label="item.name" :value="item.id!" />
        </el-select>
        <el-select v-model="status" placeholder="全部状态" class="learning-admin-filter" clearable @change="search">
          <el-option label="草稿" :value="LearningAdminListEssaysStatus.DRAFT" />
          <el-option label="已保存" :value="LearningAdminListEssaysStatus.SAVED" />
        </el-select>
        <el-button :loading="loading" @click="load">刷新</el-button>
      </template>
      <template #actions>
        <span v-if="context && !context.snapshot?.id" class="learning-admin-muted">
          今日暂无词表快照，<router-link to="/admin/learning/sync">先去同步</router-link>
        </span>
        <el-button type="primary" :disabled="!context?.snapshot?.id || loading" :loading="creating" @click="createFromSnapshot">创建草稿</el-button>
      </template>

      <el-alert v-if="error" :title="error" type="error" :closable="false" show-icon class="learning-admin-alert" />
      <el-table :data="data?.list ?? []" border stripe empty-text="还没有范文；同步今日词表后可创建草稿">
        <el-table-column prop="title" label="标题" min-width="200" show-overflow-tooltip />
        <el-table-column prop="accountName" label="墨墨账号" min-width="130" show-overflow-tooltip />
        <el-table-column prop="studyDate" label="学习日期" width="115" align="center" />
        <el-table-column prop="wordCount" label="词数" width="75" align="center" />
        <el-table-column label="状态" width="95" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === 'SAVED' ? 'success' : 'warning'">{{ row.status === 'SAVED' ? '已保存' : '草稿' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="更新时间（北京）" min-width="175">
          <template #default="{ row }">{{ formatBeijingTime(row.updatedAt) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="130" fixed="right" align="center">
          <template #default="{ row }">
            <div class="learning-admin-row-actions">
              <el-button link type="primary" :disabled="!row.id" @click="openEditor(row.id)">编辑</el-button>
              <el-button link type="danger" :disabled="!row.id" @click="remove(row)">删除</el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>
    </ProTable>

    <el-dialog
      v-model="dialogVisible"
      :title="editor.detail.value?.status === 'SAVED' ? '编辑已保存范文' : '编辑范文'"
      width="min(720px, 94vw)"
      class="pro-dialog"
      :close-on-click-modal="false"
      :close-on-press-escape="!editor.saving.value"
      :show-close="!editor.saving.value"
      destroy-on-close
      @closed="editor.close()"
    >
      <p v-if="editor.loading.value" class="learning-admin-muted" role="status">正在加载范文…</p>
      <template v-else-if="editor.detail.value">
        <div class="learning-admin-meta">
          <span>{{ editor.detail.value.accountName }}</span>
          <span>{{ editor.detail.value.studyDate }}</span>
          <span>{{ editor.detail.value.wordCount }} 词</span>
          <el-tag v-if="editor.detail.value.limited" type="warning" size="small">词表可能截断</el-tag>
        </div>
        <div v-if="editor.detail.value.words?.length" class="learning-admin-words" aria-label="绑定词表（不可更改）">
          <el-tag v-for="word in editor.detail.value.words" :key="word.vocId ?? word.spelling" size="small" effect="plain">{{ word.spelling }}</el-tag>
        </div>
        <el-form class="pro-form" label-position="top" :disabled="editor.saving.value" @submit.prevent="save">
          <el-form-item label="原始提示词（只读，创建时已冻结）">
            <div class="learning-admin-field">
              <el-input :model-value="editor.detail.value.prompt ?? ''" type="textarea" :rows="5" readonly class="pro-field--full" />
              <div class="learning-admin-copy">
                <el-button size="small" :loading="editor.copying.value" @click="editor.copy()">复制提示词</el-button>
                <span v-if="editor.copyMessage.value" class="learning-admin-help" role="status">{{ editor.copyMessage.value }}</span>
              </div>
            </div>
          </el-form-item>
          <el-form-item label="标题" required>
            <el-input v-model="editor.title.value" class="pro-field--full" maxlength="200" show-word-limit placeholder="范文标题" />
          </el-form-item>
          <el-form-item label="正文（纯文本）" required>
            <el-input
              v-model="editor.content.value"
              class="pro-field--full"
              type="textarea"
              :rows="10"
              maxlength="100000"
              show-word-limit
              placeholder="粘贴在 DeepSeek 生成的范文，保存后前台可见"
            />
          </el-form-item>
        </el-form>
      </template>
      <el-alert v-if="editor.error.value" :title="editor.error.value" type="warning" :closable="false" show-icon />
      <template #footer>
        <el-button :disabled="editor.saving.value" @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :disabled="!editor.detail.value" :loading="editor.saving.value" @click="save">保存范文</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { learningAdminApi, type LearningAccountVO, type LearningContextVO, type LearningEssayVO } from '@/api/modules/learning'
import type { PageResultLearningEssayVO } from '@/types/modules/pageResultLearningEssayVO'
import type { LearningAdminListEssaysStatus as StatusValue } from '@/types/modules/learningAdminListEssaysStatus'
import { LearningAdminListEssaysStatus } from '@/types/modules/learningAdminListEssaysStatus'
import { formatBeijingTime, useLearningEditor, useLearningResource } from '@/composables/useLearningContext'

const route = useRoute()
const router = useRouter()
const { data, loading, error, run } = useLearningResource<PageResultLearningEssayVO>()
const editor = useLearningEditor(learningAdminApi)

const pageNum = ref(1)
const pageSize = 10
const total = computed(() => data.value?.total ?? 0)
const accountId = ref<string>()
const status = ref<StatusValue>()
const accounts = ref<LearningAccountVO[]>([])
const context = ref<LearningContextVO | null>(null)
const creating = ref(false)
const dialogVisible = ref(false)

function load() {
  return run(() => learningAdminApi.listEssays({
    pageNum: String(pageNum.value),
    pageSize: String(pageSize),
    accountId: accountId.value || undefined,
    status: status.value || undefined,
  }), { message: '范文列表加载失败，请重试。' })
}

function search() {
  pageNum.value = 1
  void load()
}

async function loadFilters() {
  try {
    accounts.value = await learningAdminApi.listAccounts()
  } catch {
    // 拦截器负责 API 错误提示；筛选下拉保持为空。
  }
  try {
    context.value = await learningAdminApi.context()
  } catch {
    // 拦截器负责 API 错误提示；创建草稿按钮保持禁用。
  }
}

// 编辑弹窗支持 ?essayId= 深链；保存/删除/关闭后清掉查询参数，避免刷新或回退时重新打开
function discardEssayQuery() {
  if (route.query.essayId === undefined) return
  const { essayId: _essayId, ...rest } = route.query
  void router.replace({ query: rest })
}

function openEditor(id: string) {
  dialogVisible.value = true
  void editor.open(id)
}

async function createFromSnapshot() {
  const snapshotId = context.value?.snapshot?.id
  if (!snapshotId || creating.value) return
  creating.value = true
  try {
    const created = await learningAdminApi.createDraft(snapshotId)
    ElMessage.success('草稿已创建，粘贴范文后保存')
    await load()
    if (created.id) openEditor(created.id)
  } catch {
    // 拦截器负责 API 错误提示。
  } finally {
    creating.value = false
  }
}

async function save() {
  if (!await editor.save()) return
  ElMessage.success('范文已保存，前台范文库可见')
  dialogVisible.value = false
  discardEssayQuery()
  await load()
}

async function remove(essay: LearningEssayVO) {
  if (!essay.id) return
  try {
    await ElMessageBox.confirm(`确认删除「${essay.title ?? '未命名范文'}」？删除后前台不再展示。`, '删除范文', {
      confirmButtonText: '删除',
      cancelButtonText: '取消',
      type: 'warning',
    })
    await learningAdminApi.deleteEssay(essay.id)
    ElMessage.success('范文已删除')
    if (route.query.essayId === essay.id) {
      dialogVisible.value = false
      discardEssayQuery()
    }
    await load()
  } catch {
    // 取消确认框静默；API 错误提示由拦截器统一发出。
  }
}

// 深链指向已删除/无权访问的范文时不留在空弹窗里；保存失败（detail 仍在）则保留输入
watch([editor.loading, editor.error], ([isLoading, loadError]) => {
  if (!isLoading && loadError && !editor.detail.value && dialogVisible.value) {
    dialogVisible.value = false
    discardEssayQuery()
  }
})

onMounted(async () => {
  void loadFilters()
  await load()
  const essayId = route.query.essayId
  if (typeof essayId === 'string' && essayId) openEditor(essayId)
})
</script>

<style scoped>
.page-container { color: var(--admin-text); }
.learning-admin-heading { margin-bottom: 20px; }
.learning-admin-heading h1 { margin: 0 0 8px; font-size: 20px; line-height: 1.4; }
.learning-admin-heading p { margin: 0; color: var(--admin-text-secondary); font-size: 13px; line-height: 1.7; }
.learning-admin-alert { margin-bottom: 16px; }
.learning-admin-filter { width: 150px; }
.learning-admin-muted { color: var(--admin-text-muted); font-size: 13px; }
.learning-admin-muted a { color: var(--admin-accent); }
.learning-admin-row-actions { display: flex; align-items: center; justify-content: center; gap: 12px; }
.learning-admin-row-actions :deep(.el-button + .el-button) { margin-left: 0; }
.learning-admin-meta { display: flex; align-items: center; flex-wrap: wrap; gap: 8px 16px; margin-bottom: 12px; color: var(--admin-text-secondary); font-size: 13px; }
.learning-admin-words { display: flex; flex-wrap: wrap; gap: 6px; max-height: 120px; overflow: auto; margin-bottom: 16px; padding: 10px; border: 1px solid var(--admin-border); border-radius: 8px; background: var(--admin-subtle); }
.learning-admin-field { width: 100%; }
.learning-admin-copy { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; margin-top: 8px; }
.learning-admin-help { color: var(--admin-text-secondary); font-size: 12px; line-height: 1.6; }
@media (max-width: 640px) {
  .learning-admin-filter { width: 130px; }
  .learning-admin-row-actions { flex-wrap: wrap; gap: 6px 12px; }
}
</style>