<template>
  <div class="page-container">
    <ProTable
      v-model:page="pagination.current"
      v-model:page-size="pagination.size"
      :loading="loading"
      @size-change="search"
      :total="pagination.total"
      @page-change="handlePageChange"
    >
      <template #header>
        <div class="section-header">
          <el-icon size="16"><Sugar /></el-icon>
          <span>表白墙</span>
        </div>
      </template>
      <template #toolbar>
        <el-select clearable :value-on-clear="null" v-model="pagination.status" placeholder="状态" class="filter-select">
          <el-option key="1" label="启用" :value="true"></el-option>
          <el-option key="2" label="禁用" :value="false"></el-option>
        </el-select>
        <el-button type="primary" @click="search()">搜索</el-button>
      </template>
      <ContentState v-if="failed" retry text="表白墙加载失败" @retry="getLoves" />
      <el-table v-else :data="loves" border class="table" stripe header-cell-class-name="table-header">
        <el-table-column prop="id" label="ID" width="108" align="center" show-overflow-tooltip />
        <el-table-column prop="userId" label="用户ID" align="center" width="108" show-overflow-tooltip />
        <el-table-column prop="manName" label="男生昵称" align="left" width="110" show-overflow-tooltip />
        <el-table-column prop="womanName" label="女生昵称" align="left" width="110" show-overflow-tooltip />
        <el-table-column label="背景" align="center" width="70">
          <template #default="scope">
            <TableThumb class="table-td-thumb" :src="scope.row.bgCover" />
          </template>
        </el-table-column>
        <el-table-column label="男生头像" align="center" width="80">
          <template #default="scope">
            <TableThumb class="table-td-thumb" :src="scope.row.manCover" />
          </template>
        </el-table-column>
        <el-table-column label="女生头像" align="center" width="80">
          <template #default="scope">
            <TableThumb class="table-td-thumb" :src="scope.row.womanCover" />
          </template>
        </el-table-column>
        <el-table-column label="状态" align="center" width="96">
          <template #default="scope">
            <el-tag :type="scope.row.status === false ? 'danger' : 'success'" disable-transitions size="small">
              {{ scope.row.status === false ? '禁用' : '启用' }}
            </el-tag>
            <el-switch :disabled="changing.has(scope.row.id)" @change="() => changeStatus(scope.row)" v-model="scope.row.status" size="small" />
          </template>
        </el-table-column>
        <el-table-column prop="timing" label="计时" align="center" width="110" />
        <el-table-column prop="countdownTitle" label="倒计时标题" min-width="160" align="left" show-overflow-tooltip />
        <el-table-column label="倒计时时间" align="center" width="170">
          <template #default="{ row }">{{ formatDateTime(row.countdownTime) }}</template>
        </el-table-column>
        <el-table-column prop="familyInfo" label="额外信息" width="160" align="left" show-overflow-tooltip />
        <el-table-column label="创建时间" align="center" width="170">
          <template #default="{ row }">{{ formatDateTime(row.createTime) }}</template>
        </el-table-column>
        <el-table-column label="修改时间" align="center" width="170">
          <template #default="{ row }">{{ formatDateTime(row.updateTime) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="80" align="center" fixed="right">
          <template #default="scope">
            <TableActions :items="[
              { action: 'delete', onClick: () => handleDelete(scope.row) },
            ]" />
          </template>
        </el-table-column>
      </el-table>
    </ProTable>
  </div>
</template>

<script setup lang="ts">
import ContentState from '@/components/base/ContentState.vue'
import { ref, onMounted, onBeforeUnmount } from 'vue'
import type { Ref } from 'vue'
import {ElMessage, ElMessageBox} from 'element-plus'
import { Sugar } from '@element-plus/icons-vue'
import {familyApi} from '@/api/index.js'
import { formatDateTime } from '@/utils/time/timeFormat'
// 定义接口
// ID 全链路字符串：家庭卡片主键与拥有者 ID 在后端是 Long，按字符串消费
import type { FamilyListVO as Love } from '@/types/modules/familyListVO'

interface Pagination {
  current: number;
  size: number;
  total: number;
  status: boolean | null;
}

interface DeleteLoveRequest {
  id: string;
}

interface ChangeStatusRequest {
  id: string;
  flag: boolean;
}

// 响应式数据
const pagination: Ref<Pagination> = ref({
  current: 1,
  size: 10,
  total: 0,
  status: null
})

const loves: Ref<Love[]> = ref([])
const loading = ref(false)
const failed = ref(false)
const changing = ref(new Set<string>())
let version = 0
onBeforeUnmount(() => { version++ })

// 方法
const handleDelete = async (item: Love): Promise<void> => {
  if (!item.id) return
  try {
    await ElMessageBox.confirm('确认删除这张表白墙卡片？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
      center: true
    })

    const deleteRequest: DeleteLoveRequest = {id: item.id};
    const request = version
    await familyApi.deleteFamily(deleteRequest, 'admin')
    if (request === version && loves.value.length === 1 && pagination.value.current > 1) pagination.value.current--
    await getLoves()
    ElMessage.success('删除成功！')
  } catch {
    // 取消确认框静默；API 错误提示由请求拦截器统一发出（见 README 错误提示唯一来源契约）
  }
}

const search = (): void => {
  pagination.value.current = 1
  getLoves()
}

const getLoves = async (): Promise<void> => {
  const request = ++version
  failed.value = false
  try {
    loading.value = true
    const res = await familyApi.listFamily({
      pageNum: pagination.value.current,
      pageSize: pagination.value.size,
      // 后端 FamilyPageQueryDTO.status 为 Integer：1-启用 0-禁用，null 表示不过滤
      status: pagination.value.status === null ? null : (pagination.value.status ? 1 : 0)
    }, 'admin')

    if (request !== version) return
    const records: Love[] = res?.list || []
    pagination.value.total = res?.total || 0
    loves.value = records
  } catch {
    if (request === version) failed.value = true
  } finally {
    if (request === version) loading.value = false
  }
}

const changeStatus = async (item: Love): Promise<void> => {
  if (!item.id || item.status == null || changing.value.has(item.id)) return
  const request = version
  changing.value.add(item.id)
  try {
    const statusRequest: ChangeStatusRequest = {
      id: item.id,
      flag: item.status
    };
    await familyApi.changeLoveStatus(statusRequest, 'admin')
    ElMessage.success('修改成功！')
    if (request === version && pagination.value.status !== null) {
      if (loves.value.length === 1 && pagination.value.current > 1) pagination.value.current--
      await getLoves()
    }
  } catch {
    item.status = !item.status
  } finally {
    changing.value.delete(item.id)
  }
}

const handlePageChange = (val: number): void => {
  pagination.value.current = val
  getLoves()
}

// 生命周期
onMounted((): void => {
  getLoves()
})

</script>

<style scoped>
.page-container { display: flex; flex-direction: column; gap: 16px; }
.section-header {
  display: flex; align-items: center; gap: 8px;
  font-size: 15px; font-weight: 600; color: #1a1d2e;
  margin-bottom: 16px; padding-bottom: 12px;
  border-bottom: 1px solid #f0f0f0;
}
.filter-select { width: 100px; }
.table-td-thumb {
  display: block; margin: auto;
  width: 36px; height: 36px;
  border-radius: 6px;
}
</style>
