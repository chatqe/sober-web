<template>
  <div class="page-container">
    <ProTable
      v-model:page="pagination.current"
      :page-size="pagination.size"
      :total="pagination.total"
      @page-change="handlePageChange"
      @refresh="getUsers"
    >
      <template #toolbar>
        <el-select v-model="pagination.userType" placeholder="用户类型" class="filter-select">
          <el-option
            v-for="userType in USER_TYPE"
            :key="userType"
            :label="USER_TYPE_LABELS[userType]"
            :value="userType"
          />
        </el-select>
        <el-select v-model="pagination.userStatus" placeholder="用户状态" class="filter-select">
          <el-option key="1" label="启用" :value="true"></el-option>
          <el-option key="2" label="禁用" :value="false"></el-option>
        </el-select>
        <el-input v-model="pagination.searchKey" placeholder="用户名/手机号" class="filter-input" clearable />
        <el-button type="primary" @click="searchUser()">搜索</el-button>
        <el-button @click="clearSearch()">清除</el-button>
      </template>
      <template #actions>
        <el-button type="primary" @click="openAddUser">新增用户</el-button>
      </template>
      <el-table :data="users" border class="table" stripe header-cell-class-name="table-header">
        <el-table-column prop="id" label="ID" min-width="90" align="center" show-overflow-tooltip />
        <el-table-column label="头像" align="center" width="70">
          <template #default="scope">
            <TableThumb class="table-td-thumb" :src="scope.row.avatar" :preview="false" />
          </template>
        </el-table-column>
        <el-table-column prop="username" label="用户名" align="left" width="120" show-overflow-tooltip />
        <el-table-column prop="phoneNumber" label="手机号" align="center" width="130" show-overflow-tooltip />
        <el-table-column prop="email" label="邮箱" align="left" min-width="180" show-overflow-tooltip />
        <el-table-column prop="admire" label="赞赏" width="120" align="center" show-overflow-tooltip />
        <el-table-column label="用户状态" align="center" width="100">
          <template #default="scope">
            <el-tag :type="scope.row.userStatus === 1 ? 'success' : 'danger'"
                    disable-transitions size="small">
              {{ scope.row.userStatus === 1 ? '启用' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="性别" align="center" width="70">
          <template #default="scope">
            <el-tag type="info" size="small" disable-transitions>
              {{ scope.row.gender === 1 ? '男' : scope.row.gender === 2 ? '女' : '保密' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="introduction" label="简介" align="left" min-width="160" show-overflow-tooltip />
        <el-table-column label="用户类型" align="center" width="100">
          <template #default="scope">
            <el-tag
              :type="scope.row.userType === USER_TYPE.BOSS ? 'warning' : scope.row.userType === USER_TYPE.ADMIN ? 'primary' : 'info'"
              size="small"
              disable-transitions>
              {{ USER_TYPE_LABELS[scope.row.userType] || '未知' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="注册时间" align="center" width="170">
          <template #default="{ row }">{{ formatDateTime(row.createTime) }}</template>
        </el-table-column>
        <el-table-column label="操作" align="center" width="100" fixed="right">
          <template #default="{ row }">
            <TableActions v-if="authStore.adminCanEditUser(row.userType)" :items="[
              { action: 'edit', onClick: () => editUser(row) },
              { action: 'delete', onClick: () => handleDelete(row) },
            ]" />
            <span v-else class="readonly-label">只读</span>
          </template>
        </el-table-column>
      </el-table>
    </ProTable>

    <el-dialog title="编辑用户"
               v-model="editVisible"
               width="600px"
               class="pro-dialog"
               :before-close="handleClose"
               :close-on-click-modal="false"
               :append-to-body="true"
               destroy-on-close>
      <el-form ref="editFormRef" :model="editForm" :rules="editRules" label-width="90px" class="pro-form" :disabled="saving">
        <el-form-item label="用户ID"><span>{{ editForm.id }}</span></el-form-item>
        <el-form-item label="用户名" prop="username">
          <el-input v-model="editForm.username" maxlength="32" show-word-limit />
        </el-form-item>
        <el-form-item label="头像" prop="avatar" class="pro-field--full">
          <div class="avatar-field">
            <TableThumb class="avatar-preview" :src="deriveImage(editForm.avatar, 112)" :preview="false" />
            <div>
              <el-button @click="openAvatarPicker">从头像库选择</el-button>
              <el-button v-if="editForm.avatar" @click="editForm.avatar = ''">清空</el-button>
            </div>
          </div>
        </el-form-item>
        <el-form-item label="手机号" prop="phoneNumber">
          <el-input v-model.trim="editForm.phoneNumber" maxlength="11" placeholder="11位手机号，留空可清除" clearable />
        </el-form-item>
        <el-form-item label="邮箱" prop="email">
          <el-input v-model.trim="editForm.email" maxlength="32" placeholder="邮箱地址，留空可清除" clearable />
        </el-form-item>
        <el-form-item label="性别" prop="gender">
          <el-radio-group v-model="editForm.gender">
            <el-radio :label="0">保密</el-radio>
            <el-radio :label="1">男</el-radio>
            <el-radio :label="2">女</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="简介" prop="introduction" class="pro-field--full">
          <el-input v-model="editForm.introduction" type="textarea" :rows="3" maxlength="4096" show-word-limit />
        </el-form-item>
        <el-form-item label="赞赏信息" prop="admire">
          <el-input v-model="editForm.admire" maxlength="32" clearable />
        </el-form-item>
        <el-form-item label="用户状态" prop="userStatus">
          <el-switch v-model="editForm.userStatus" :active-value="1" :inactive-value="0" active-text="启用" inactive-text="禁用" />
        </el-form-item>
        <el-form-item label="用户类型" prop="userType">
          <el-radio-group v-model="editForm.userType">
            <el-radio-button v-for="userType in authStore.adminEditableUserTypes" :key="userType" :label="userType">
              {{ USER_TYPE_LABELS[userType] }}
            </el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-alert title="修改角色、状态、手机号或邮箱将使该用户的前后台登录失效；密码不在此处修改。" type="info" :closable="false" />
      </el-form>
      <template #footer>
        <el-button :disabled="saving" @click="handleClose()">取消</el-button>
        <el-button type="primary" :loading="saving" @click="saveEdit()">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog title="新增用户"
               v-model="addVisible"
               width="520px"
               class="pro-dialog"
               :close-on-click-modal="false"
               :append-to-body="true"
               destroy-on-close>
      <el-form ref="addFormRef" :model="addForm" :rules="addRules" label-width="90px" class="pro-form" :disabled="adding">
        <el-form-item label="用户名" prop="username">
          <el-input v-model="addForm.username" maxlength="32" show-word-limit placeholder="1-32位，不能为11位数字或包含@" />
        </el-form-item>
        <el-form-item label="密码" prop="password">
          <el-input v-model="addForm.password" type="password" show-password maxlength="32" placeholder="6-32位，加密传输" />
        </el-form-item>
        <el-form-item label="头像" prop="avatar" class="pro-field--full">
          <div class="avatar-field">
            <TableThumb class="avatar-preview" :src="deriveImage(addForm.avatar, 112)" :preview="false" />
            <div>
              <el-button @click="openAddAvatarPicker">从头像库选择</el-button>
              <el-button v-if="addForm.avatar" @click="addForm.avatar = ''">清空</el-button>
            </div>
          </div>
        </el-form-item>
        <el-form-item label="用户类型" prop="userType">
          <el-radio-group v-model="addForm.userType">
            <el-radio-button v-for="userType in addableUserTypes" :key="userType" :label="userType">
              {{ USER_TYPE_LABELS[userType] }}
            </el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="手机号" prop="phoneNumber">
          <el-input v-model.trim="addForm.phoneNumber" maxlength="11" placeholder="选填，11位手机号" clearable />
        </el-form-item>
        <el-form-item label="邮箱" prop="email">
          <el-input v-model.trim="addForm.email" maxlength="32" placeholder="选填" clearable />
        </el-form-item>
        <el-form-item label="用户状态" prop="userStatus">
          <el-switch v-model="addForm.userStatus" :active-value="1" :inactive-value="0" active-text="启用" inactive-text="禁用" />
        </el-form-item>
        <el-alert title="头像留空则默认随机分配；Boss 可新增全部类型，Admin 不可新增 Boss。创建后请通过安全渠道告知密码。" type="info" :closable="false" />
      </el-form>
      <template #footer>
        <el-button :disabled="adding" @click="handleAddClose">取消</el-button>
        <el-button type="primary" :loading="adding" @click="saveAdd">创建</el-button>
      </template>
    </el-dialog>

    <ImagePickerDialog
      v-if="addVisible && addAvatarPickerVisible && !adding"
      v-model="addAvatarPickerVisible"
      title="选择用户头像（文件库）"
      scope="admin"
      source="library"
      scene="avatar"
      lock-scene
      upload-prefix="userAvatar"
      :max-size="1"
      @confirm="applyAddAvatarPick" />
    <ImagePickerDialog
      v-if="editVisible && avatarPickerVisible && !saving"
      v-model="avatarPickerVisible"
      title="选择用户头像（文件库）"
      scope="admin"
      source="library"
      scene="avatar"
      lock-scene
      upload-prefix="userAvatar"
      :max-size="1"
      @confirm="applyAvatarPick" />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, reactive, onMounted, watch, nextTick } from 'vue'
import type { Ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import { userApi } from '@/api/index.js'
import { useAuthStore } from '@/stores'
import { USER_TYPE, USER_TYPE_LABELS } from '@/auth/types'
import { formatDateTime } from '@/utils/time/timeFormat'
import type { AdminUserCreateParams, AdminUserUpdateParams } from '@/api/types/user'
import type { FileItem } from '@/api/types/file'
import ImagePickerDialog from '@/components/media/ImagePickerDialog.vue'
import { deriveImage } from '@/utils/file/fileFormat'

const authStore = useAuthStore()

// 定义数据接口
interface User {
  // 用户主键：后端 Long，经全局 Jackson 约定下发为字符串
  id: string
  username: string
  phoneNumber: string
  email: string
  admire: string
  userStatus: 0 | 1
  avatar: string
  gender: 0 | 1 | 2
  introduction: string
  userType: 0 | 1 | 2
  createTime: string
  [key: string]: any
}

interface Pagination {
  current: number
  size: number
  total: number
  searchKey: string
  userStatus: boolean | null
  userType: number | null
}

// 从全局注入获取公共工具函数
import { inject } from 'vue'

interface CommonUtils {
  isEmpty: (obj: any) => boolean
  encrypt: (value: string) => string
}

const $common = inject<CommonUtils>('$common')!

// 响应式数据
const pagination: Pagination = reactive({
  current: 1,
  size: 10,
  total: 0,
  searchKey: "",
  userStatus: null,
  userType: null
})
const users: Ref<User[]> = ref([])
const emptyEditForm = (): AdminUserUpdateParams => ({
  id: '', username: '', phoneNumber: '', email: '', avatar: '', gender: 0,
  introduction: '', admire: '', userStatus: 1, userType: USER_TYPE.NORMAL,
})
const editForm = reactive<AdminUserUpdateParams>(emptyEditForm())
const editFormRef = ref<FormInstance>()
const editingUser = ref<User | null>(null)
const editVisible = ref(false)
const avatarPickerVisible = ref(false)
const avatarPickerSnapshot = ref<ReturnType<typeof authStore.snapshot> | null>(null)
const saving = ref(false)
const deleting = ref(false)
const editRules: FormRules = {
  phoneNumber: [{ pattern: /^(?:1[3-9][0-9]{9})?$/, message: '请输入有效的11位手机号', trigger: 'blur' }],
  email: [
    { type: 'email', message: '请输入有效的邮箱地址', trigger: 'blur' },
    { pattern: /^(?:[^\s@]+@[^\s@]+\.[^\s@]+)?$/, message: '请输入有效的邮箱地址', trigger: 'blur' },
    { max: 32, message: '邮箱不能超过32个字符', trigger: 'blur' },
  ],
  avatar: [{ max: 256, message: '头像地址不能超过256个字符', trigger: 'change' }],
  username: [
    { required: true, whitespace: true, message: '请输入用户名', trigger: 'blur' },
    { max: 32, message: '用户名不能超过32个字符', trigger: 'blur' },
    { validator: (_rule, value, callback) => {
      const name = String(value ?? '').trim()
      callback(/^\d{11}$/.test(name) || name.includes('@') ? new Error('用户名不能为11位数字或包含@') : undefined)
    }, trigger: 'blur' },
  ],
}

// 会话退出、切换账号或权限失效后丢弃旧编辑草稿与新增草稿。
watch(() => [authStore.admin.generation, authStore.admin.status, authStore.admin.session?.user.userType], () => {
  editVisible.value = false
  editingUser.value = null
  Object.assign(editForm, emptyEditForm())
  handleAddClose()
})

watch(editVisible, visible => {
  if (!visible) {
    avatarPickerVisible.value = false
    avatarPickerSnapshot.value = null
  }
})

const openAvatarPicker = (): void => {
  if (saving.value || !editVisible.value || !editingUser.value
      || !authStore.adminCanEditUser(editingUser.value.userType)) return
  avatarPickerSnapshot.value = authStore.snapshot('admin')
  avatarPickerVisible.value = true
}

// 仅回填编辑草稿，确认保存时再统一提交；旧会话的选择结果不再生效。
const applyAvatarPick = (_file: FileItem, url: string): void => {
  if (!avatarPickerVisible.value || !editVisible.value || saving.value || !editingUser.value
      || !avatarPickerSnapshot.value || !authStore.matches(avatarPickerSnapshot.value)
      || !authStore.adminCanEditUser(editingUser.value.userType)) return
  if (!url || url.length > 256) {
    ElMessage.warning('头像地址无效或超过256个字符，请选择其他图片')
    return
  }
  editForm.avatar = url
  void editFormRef.value?.validateField('avatar').catch(() => {})
}

// 清除搜索参数
const clearSearch = (): void => {
  Object.assign(pagination, {
    current: 1,
    size: 10,
    total: 0,
    searchKey: "",
    userStatus: null,
    userType: null
  })
  getUsers()
}

// 获取用户列表
const getUsers = async (): Promise<void> => {
  try {
    const res: any = await userApi.listUsers(pagination)
    if (!$common.isEmpty(res)) {
      users.value = res.list
      pagination.total = res.total
    }
  } catch (error: any) {
    ElMessage({
      message: error.message || '获取用户列表失败',
      type: "error"
    })
  }
}

// 使用独立草稿，取消编辑不会改变列表行。
const editUser = (user: User): void => {
  if (saving.value || deleting.value || !authStore.adminCanEditUser(user.userType)) return
  editingUser.value = { ...user }
  Object.assign(editForm, {
    id: user.id, username: user.username ?? '', avatar: user.avatar ?? '',
    phoneNumber: user.phoneNumber ?? '', email: user.email ?? '',
    gender: user.gender ?? 0, introduction: user.introduction ?? '', admire: user.admire ?? '',
    userStatus: user.userStatus, userType: user.userType,
  })
  editVisible.value = true
  nextTick(() => editFormRef.value?.clearValidate())
}

const handleDelete = async (user: User): Promise<void> => {
  if (saving.value || deleting.value || !authStore.adminCanEditUser(user.userType)) return
  const snapshot = authStore.snapshot('admin')
  deleting.value = true
  try {
    await ElMessageBox.confirm(`确认删除用户「${user.username}」？该账号将无法登录，已有会话会失效，历史内容保留。`, '删除用户', {
      type: 'warning', confirmButtonText: '确认删除', cancelButtonText: '取消',
    })
    if (!authStore.matches(snapshot) || !authStore.adminCanEditUser(user.userType)) return
    await userApi.deleteAdminUser(user.id)
    ElMessage.success('删除成功')
    if (authStore.matches(snapshot) && authStore.admin.status === 'verified') {
      if (users.value.length === 1 && pagination.current > 1) pagination.current -= 1
      await getUsers()
    }
  } catch (error: any) {
    if (error !== 'cancel' && error !== 'close') ElMessage.error(error.message || '删除失败')
  } finally {
    deleting.value = false
  }
}

// 分页变化处理
const handlePageChange = (val: number): void => {
  pagination.current = val
  getUsers()
}

// 搜索用户
const searchUser = (): void => {
  pagination.total = 0
  pagination.current = 1
  getUsers()
}

// 新增用户：可授予的角色与编辑授权同口径（Boss 全量，Admin 不含 Boss）。
const addVisible = ref(false)
const adding = ref(false)
const addFormRef = ref<FormInstance>()
const emptyAddForm = () => ({
  username: '', password: '', userType: USER_TYPE.NORMAL as 0 | 1 | 2,
  userStatus: 1 as 0 | 1, phoneNumber: '', email: '', avatar: '',
})
const addForm = reactive(emptyAddForm())
const addableUserTypes = computed<number[]>(() => authStore.adminEditableUserTypes)
const addRules: FormRules = {
  username: editRules.username,
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, max: 32, message: '密码长度须为6至32个字符', trigger: 'blur' },
  ],
  phoneNumber: editRules.phoneNumber,
  email: editRules.email,
  avatar: editRules.avatar,
}

// 新增弹窗头像：与编辑链路同口径，仅回填草稿，旧会话的选择结果不再生效。
const addAvatarPickerVisible = ref(false)
const addAvatarPickerSnapshot = ref<ReturnType<typeof authStore.snapshot> | null>(null)

watch(addVisible, visible => {
  if (!visible) {
    addAvatarPickerVisible.value = false
    addAvatarPickerSnapshot.value = null
  }
})

const openAddAvatarPicker = (): void => {
  if (adding.value || !addVisible.value) return
  addAvatarPickerSnapshot.value = authStore.snapshot('admin')
  addAvatarPickerVisible.value = true
}

const applyAddAvatarPick = (_file: FileItem, url: string): void => {
  if (!addAvatarPickerVisible.value || !addVisible.value || adding.value
      || !addAvatarPickerSnapshot.value || !authStore.matches(addAvatarPickerSnapshot.value)) return
  if (!url || url.length > 256) {
    ElMessage.warning('头像地址无效或超过256个字符，请选择其他图片')
    return
  }
  addForm.avatar = url
  void addFormRef.value?.validateField('avatar').catch(() => {})
}

const openAddUser = (): void => {
  if (adding.value || !addableUserTypes.value.length) return
  Object.assign(addForm, emptyAddForm())
  addVisible.value = true
  nextTick(() => addFormRef.value?.clearValidate())
}

const handleAddClose = (): void => {
  if (adding.value) return
  addVisible.value = false
  Object.assign(addForm, emptyAddForm())
}

const saveAdd = async (): Promise<void> => {
  if (adding.value || !addVisible.value) return
  if (!addableUserTypes.value.includes(addForm.userType)) {
    ElMessage.warning('没有授予该角色的权限')
    return
  }
  if (!await addFormRef.value?.validate().catch(() => false)) return
  const snapshot = authStore.snapshot('admin')
  const payload: AdminUserCreateParams = {
    username: addForm.username.trim(),
    password: $common.encrypt(addForm.password.trim()),
    userType: addForm.userType,
    userStatus: addForm.userStatus,
    phoneNumber: addForm.phoneNumber.trim() || undefined,
    email: addForm.email.trim() || undefined,
    avatar: addForm.avatar.trim() || undefined,
  }
  adding.value = true
  try {
    await userApi.addAdminUser(payload)
    ElMessage.success('新增用户成功')
    addVisible.value = false
    Object.assign(addForm, emptyAddForm())
    if (authStore.matches(snapshot) && authStore.admin.status === 'verified') await getUsers()
  } catch (error: any) {
    ElMessage.error(error.message || '新增用户失败')
  } finally {
    adding.value = false
  }
}

// 关闭对话框
const handleClose = (): void => {
  if (saving.value) return
  editVisible.value = false
  editingUser.value = null
  Object.assign(editForm, emptyEditForm())
}

// 保存编辑
const saveEdit = async (): Promise<void> => {
  if (saving.value || !editingUser.value) return
  const snapshot = authStore.snapshot('admin')
  if (!authStore.adminCanEditUser(editingUser.value.userType)
      || !authStore.adminCanEditUser(editForm.userType)) {
    ElMessage.warning('没有编辑该用户或授予该角色的权限')
    return
  }
  if (!await editFormRef.value?.validate().catch(() => false)) return
  if (!authStore.matches(snapshot) || !editingUser.value || !editVisible.value) return
  const request = {
    ...editForm, username: editForm.username.trim(),
    phoneNumber: editForm.phoneNumber.trim(), email: editForm.email.trim(),
  }
  saving.value = true
  try {
    if (request.userType !== editingUser.value.userType || request.userStatus !== editingUser.value.userStatus
        || request.phoneNumber !== (editingUser.value.phoneNumber ?? '').trim()
        || request.email !== (editingUser.value.email ?? '').trim()) {
      await ElMessageBox.confirm('角色、状态或联系方式变更后，该用户需重新登录。若修改的是当前账号，也会退出后台。确认保存？', '确认修改', {
        type: 'warning', confirmButtonText: '确认保存', cancelButtonText: '取消',
      })
    }
    if (!authStore.matches(snapshot) || !editingUser.value
        || !authStore.adminCanEditUser(editingUser.value.userType)
        || !authStore.adminCanEditUser(request.userType)) return
    const revoked = await userApi.updateAdminUser(request)
    editVisible.value = false
    editingUser.value = null
    Object.assign(editForm, emptyEditForm())
    ElMessage.success(revoked ? '保存成功，该用户需重新登录' : '保存成功')
    if (authStore.matches(snapshot) && authStore.admin.status === 'verified') await getUsers()
  } catch (error: any) {
    if (error !== 'cancel' && error !== 'close') ElMessage.error(error.message || '修改失败')
  } finally {
    saving.value = false
  }
}

// 组件挂载时获取数据
onMounted(() => {
  getUsers()
})
</script>

<style scoped>
.page-container { display: flex; flex-direction: column; gap: 16px; }
.filter-select { width: 120px; }
.filter-input { width: 180px; }
.table-td-thumb {
  display: block;
  margin: auto;
  width: 36px;
  height: 36px;
  border-radius: 6px;
}
.avatar-field { display: flex; align-items: center; gap: 12px; }
.avatar-preview { width: 56px; height: 56px; flex: none; border-radius: 8px; }
.readonly-label { color: var(--el-text-color-placeholder); }
</style>
