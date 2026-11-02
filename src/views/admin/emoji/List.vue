<template>
  <div class="page-container">
    <ProTable
      v-model:page="pagination.pageNum"
      :page-size="pagination.pageSize"
      :total="pagination.total"
      @page-change="handlePageChange"
    >
      <template #toolbar>
        <span class="tip">管理评论表情面板数据源：IMAGE 包用 CDN 图片、EMOJI 包为 Unicode 字符</span>
      </template>
      <template #actions>
        <el-button type="primary" plain @click="openAdd">新增表情包</el-button>
      </template>

      <el-table :data="packages" border class="table" stripe header-cell-class-name="table-header">
        <el-table-column prop="id" label="ID" min-width="90" align="center" />
        <el-table-column prop="name" label="名称" min-width="140" align="left" />
        <el-table-column label="类型" width="110" align="center">
          <template #default="{ row }">
            <el-tag size="small" :type="row.type === 'IMAGE' ? 'warning' : 'success'" effect="plain">{{ row.type }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="code" label="编码" min-width="150" align="left" show-overflow-tooltip />
        <el-table-column label="封面" width="90" align="center">
          <template #default="{ row }">
            <el-image v-if="row.coverUrl" :src="row.coverUrl" :preview-src-list="[row.coverUrl]" fit="cover" style="width: 32px; height: 32px; border-radius: 6px" />
            <span v-else class="muted">-</span>
          </template>
        </el-table-column>
        <el-table-column prop="sort" label="排序" width="80" align="center" />
        <el-table-column label="状态" width="90" align="center">
          <template #default="{ row }">
            <el-switch :model-value="row.status" @change="(v: boolean) => toggleStatus(row, v)" />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="150" align="center" fixed="right">
          <template #default="scope">
            <el-button size="small" @click="openItems(scope.row)">条目</el-button>
            <TableActions :items="[
              { action: 'edit', onClick: () => openEdit(scope.row) },
              { action: 'delete', onClick: () => handleDelete(scope.row) },
            ]" />
          </template>
        </el-table-column>
      </el-table>
    </ProTable>

    <!-- 表情包 新增/编辑 -->
    <el-dialog v-model="pkgDialogVisible" :title="pkgForm.id ? '编辑表情包' : '新增表情包'" width="520px" class="pro-dialog" destroy-on-close>
      <el-form ref="pkgFormRef" :model="pkgForm" :rules="pkgRules" label-width="90px" class="pro-form">
        <el-form-item label="名称" prop="name">
          <el-input v-model="pkgForm.name" placeholder="如 抖音1 / Unicode 默认" maxlength="100" />
        </el-form-item>
        <el-form-item label="类型" prop="type">
          <el-select v-model="pkgForm.type" placeholder="选择类型">
            <el-option label="IMAGE（图片贴纸）" value="IMAGE" />
            <el-option label="EMOJI（Unicode 字符）" value="EMOJI" />
          </el-select>
        </el-form-item>
        <el-form-item label="编码" prop="code">
          <el-input v-model="pkgForm.code" placeholder="留空自动生成" maxlength="64" />
        </el-form-item>
        <el-form-item label="封面图" prop="coverUrl">
          <el-input v-model="pkgForm.coverUrl" placeholder="封面图 URL（CDN 直链，选填）" maxlength="500" />
        </el-form-item>
        <el-form-item label="排序" prop="sort">
          <el-input-number :model-value="pkgForm.sort ?? 0" :min="0" :max="9999" step-strictly @update:model-value="(v: any) => pkgForm.sort = (v == null ? 0 : Number(v))" />
        </el-form-item>
        <el-form-item label="启用" prop="status">
          <el-switch v-model="pkgForm.status" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="pkgDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="submitPackage">确定</el-button>
      </template>
    </el-dialog>

    <!-- 表情条目抽屉 -->
    <el-drawer v-model="itemDrawerVisible" :title="`表情条目 - ${activePack?.name || ''}（${activePack?.type || ''}）`" size="60%">
      <div class="drawer-toolbar">
        <el-button type="primary" plain @click="openItemAdd">新增条目</el-button>
      </div>
      <el-table :data="items" border stripe v-loading="itemsLoading">
        <el-table-column prop="id" label="ID" width="90" align="center" />
        <el-table-column prop="name" label="名称" min-width="120" align="left" />
        <el-table-column label="预览" width="90" align="center">
          <template #default="{ row }">
            <el-image v-if="activePack?.type === 'IMAGE' && row.imageUrl" :src="row.imageUrl" :preview-src-list="[row.imageUrl]" fit="contain" style="width: 30px; height: 30px" />
            <span v-else class="emoji-char">{{ row.value || '-' }}</span>
          </template>
        </el-table-column>
        <el-table-column v-if="activePack?.type === 'IMAGE'" prop="imageUrl" label="图片地址" min-width="220" align="left" show-overflow-tooltip />
        <el-table-column v-else prop="value" label="字符" width="90" align="center" />
        <el-table-column prop="code" label="编码" min-width="130" align="left" show-overflow-tooltip />
        <el-table-column label="操作" width="90" align="center" fixed="right">
          <template #default="scope">
            <TableActions :items="[
              { action: 'edit', onClick: () => openItemEdit(scope.row) },
              { action: 'delete', onClick: () => handleItemDelete(scope.row) },
            ]" />
          </template>
        </el-table-column>
      </el-table>
    </el-drawer>

    <!-- 条目 新增/编辑 -->
    <el-dialog v-model="itemDialogVisible" :title="itemForm.id ? '编辑条目' : '新增条目'" width="520px" class="pro-dialog" destroy-on-close append-to-body>
      <el-form ref="itemFormRef" :model="itemForm" :rules="itemRules" label-width="90px" class="pro-form">
        <el-form-item label="名称" prop="name">
          <el-input v-model="itemForm.name" :placeholder="activePack?.type === 'IMAGE' ? '表情名，插入正文用 [名称]' : '字符说明名'" maxlength="100" />
        </el-form-item>
        <el-form-item v-if="activePack?.type === 'IMAGE'" label="图片地址" prop="imageUrl">
          <el-input v-model="itemForm.imageUrl" placeholder="CDN 图片直链" maxlength="500" />
        </el-form-item>
        <el-form-item v-else label="Unicode" prop="value">
          <el-input v-model="itemForm.value" placeholder="直接粘贴一个 emoji 字符，如 😀" maxlength="16" />
        </el-form-item>
        <el-form-item label="编码" prop="code">
          <el-input v-model="itemForm.code" placeholder="留空自动生成" maxlength="64" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="itemDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="itemSaving" @click="submitItem">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import * as emojiApi from '@/api/modules/emoji'
import type { EmojiPackageAdminItem, EmojiItemAdmin } from '@/api/modules/emoji'

interface Pagination {
  pageNum: number
  pageSize: number
  total: number
}

const packages = ref<EmojiPackageAdminItem[]>([])
const pagination = reactive<Pagination>({ pageNum: 1, pageSize: 10, total: 0 })

// ===== 表情包表单 =====
const pkgDialogVisible = ref(false)
const saving = ref(false)
const pkgFormRef = ref<any>(null)
const pkgForm = reactive<EmojiPackageAdminItem>({ id: '', name: '', type: 'IMAGE', code: '', coverUrl: '', sort: 0, status: true })
const pkgRules = {
  name: [{ required: true, message: '请输入名称', trigger: 'blur' }],
  type: [{ required: true, message: '请选择类型', trigger: 'change' }],
}

const getPackages = async () => {
  try {
    const res = await emojiApi.pagePackage(pagination.pageNum, pagination.pageSize)
    packages.value = res?.list || []
    pagination.total = res?.total ?? 0
  } catch (error: any) {
    ElMessage.error(error.message || '获取表情包列表失败')
  }
}

const handlePageChange = (val: number) => {
  pagination.pageNum = val
  getPackages()
}

const openAdd = () => {
  Object.assign(pkgForm, { id: '', name: '', type: 'IMAGE', code: '', coverUrl: '', sort: 0, status: true })
  pkgDialogVisible.value = true
}

const openEdit = (row: EmojiPackageAdminItem) => {
  Object.assign(pkgForm, { id: row.id, name: row.name, type: row.type, code: row.code ?? '', coverUrl: row.coverUrl ?? '', sort: row.sort ?? 0, status: row.status ?? true })
  pkgDialogVisible.value = true
}

const submitPackage = async () => {
  try {
    await pkgFormRef.value.validate()
  } catch {
    return
  }
  saving.value = true
  try {
    const payload: EmojiPackageAdminItem = { ...pkgForm }
    if (!payload.id) delete (payload as any).id
    await emojiApi.savePackage(payload)
    ElMessage.success('保存成功！')
    pkgDialogVisible.value = false
    getPackages()
  } catch (error: any) {
    ElMessage.error(error.message || '保存失败')
  } finally {
    saving.value = false
  }
}

const toggleStatus = async (row: EmojiPackageAdminItem, val: boolean) => {
  try {
    await emojiApi.changePackageStatus(row.id, val)
    row.status = val
    ElMessage.success(val ? '已启用' : '已停用')
  } catch (error: any) {
    ElMessage.error(error.message || '状态切换失败')
  }
}

const handleDelete = async (row: EmojiPackageAdminItem) => {
  try {
    await ElMessageBox.confirm(`确认删除表情包「${row.name}」？其下所有条目将一并删除。`, '提示', {
      confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning', center: true,
    })
    await emojiApi.deletePackage(row.id)
    ElMessage.success('删除成功！')
    getPackages()
  } catch (error: any) {
    if (error !== 'cancel') ElMessage.error(error.message || '删除失败')
  }
}

// ===== 条目管理 =====
const itemDrawerVisible = ref(false)
const itemsLoading = ref(false)
const activePack = ref<EmojiPackageAdminItem | null>(null)
const items = ref<EmojiItemAdmin[]>([])

const openItems = async (row: EmojiPackageAdminItem) => {
  activePack.value = row
  itemDrawerVisible.value = true
  await loadItems()
}

const loadItems = async () => {
  if (!activePack.value) return
  itemsLoading.value = true
  try {
    items.value = await emojiApi.listItem(activePack.value.id)
  } catch (error: any) {
    ElMessage.error(error.message || '获取条目失败')
  } finally {
    itemsLoading.value = false
  }
}

const itemDialogVisible = ref(false)
const itemSaving = ref(false)
const itemFormRef = ref<any>(null)
const itemForm = reactive<EmojiItemAdmin>({ id: '', name: '', code: '', imageUrl: '', value: '' })
const itemRules = {
  name: [{ required: true, message: '请输入名称', trigger: 'blur' }],
}

const openItemAdd = () => {
  Object.assign(itemForm, { id: '', name: '', code: '', imageUrl: '', value: '' })
  itemDialogVisible.value = true
}

const openItemEdit = (row: EmojiItemAdmin) => {
  Object.assign(itemForm, { id: row.id, name: row.name, code: row.code ?? '', imageUrl: row.imageUrl ?? '', value: row.value ?? '' })
  itemDialogVisible.value = true
}

const submitItem = async () => {
  if (!activePack.value) return
  try {
    await itemFormRef.value.validate()
  } catch {
    return
  }
  if (activePack.value.type === 'IMAGE' && !itemForm.imageUrl) {
    ElMessage.error('IMAGE 包必须填写图片地址')
    return
  }
  if (activePack.value.type === 'EMOJI' && !itemForm.value) {
    ElMessage.error('EMOJI 包必须填写 Unicode 字符')
    return
  }
  itemSaving.value = true
  try {
    const payload: EmojiItemAdmin = { ...itemForm }
    if (!payload.id) delete (payload as any).id
    await emojiApi.saveItem(activePack.value.id, payload)
    ElMessage.success('保存成功！')
    itemDialogVisible.value = false
    loadItems()
  } catch (error: any) {
    ElMessage.error(error.message || '保存失败')
  } finally {
    itemSaving.value = false
  }
}

const handleItemDelete = async (row: EmojiItemAdmin) => {
  if (!activePack.value || !row.id) return
  try {
    await ElMessageBox.confirm(`确认删除条目「${row.name}」？`, '提示', {
      confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning', center: true,
    })
    await emojiApi.deleteItem(row.id)
    ElMessage.success('删除成功！')
    loadItems()
  } catch (error: any) {
    if (error !== 'cancel') ElMessage.error(error.message || '删除失败')
  }
}

onMounted(() => {
  getPackages()
})
</script>

<style scoped>
.page-container {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.tip {
  color: var(--greyFont);
  font-size: 13px;
}
.muted {
  color: var(--greyFont);
}
.emoji-char {
  font-size: 22px;
}
.drawer-toolbar {
  margin-bottom: 12px;
}
</style>
