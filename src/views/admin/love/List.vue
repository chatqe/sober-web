<template>
  <div class="page-container">
    <ProTable
      v-model:page="pagination.current"
      :page-size="pagination.size"
      :total="pagination.total"
      @page-change="handlePageChange"
      @refresh="getLoves"
    >
      <template #header>
        <div class="section-header">
          <el-icon size="16"><Sugar /></el-icon>
          <span>表白墙</span>
        </div>
      </template>
      <template #toolbar>
        <el-select v-model="pagination.status" placeholder="状态" class="filter-select">
          <el-option key="1" label="启用" :value="true"></el-option>
          <el-option key="2" label="禁用" :value="false"></el-option>
        </el-select>
        <el-button type="primary" @click="search()">搜索</el-button>
      </template>
      <el-table :data="loves" border class="table" stripe header-cell-class-name="table-header">
        <el-table-column prop="id" label="ID" min-width="90" align="center" show-overflow-tooltip />
        <el-table-column prop="userId" label="用户ID" align="center" width="90" />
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
            <el-switch @change="() => changeStatus(scope.row)" v-model="scope.row.status" size="small" />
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
import { ref, onMounted } from 'vue'
import type { Ref } from 'vue'
import {ElMessage, ElMessageBox} from 'element-plus'
import { Sugar } from '@element-plus/icons-vue'
import {familyApi} from '@/api/index.js'
import { formatDateTime } from '@/utils/time/timeFormat'
// 定义接口
// ID 全链路字符串：家庭卡片主键与拥有者 ID 在后端是 Long，按字符串消费
interface Love {
  id: string;
  userId: string;
  manName: string;
  womanName: string;
  bgCover: string;
  manCover: string;
  womanCover: string;
  status: boolean;
  timing: string;
  countdownTitle: string;
  countdownTime: string;
  familyInfo: string;
  createTime: string;
  updateTime: string;
  [key: string]: any;
}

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
const loading: Ref<boolean> = ref(false)

// 方法
const handleDelete = async (item: Love): Promise<void> => {
  try {
    await ElMessageBox.confirm('确认删除资源？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
      center: true
    })

    const deleteRequest: DeleteLoveRequest = {id: item.id};
    await familyApi.deleteFamily(deleteRequest, 'admin')
    pagination.value.current = 1
    await getLoves()
    ElMessage.success('删除成功！')
  } catch (error: any) {
    if (error !== 'cancel') {
      ElMessage.error(error.message || '删除失败')
    }
  }
}

const search = (): void => {
  pagination.value.current = 1
  getLoves()
}

const getLoves = async (): Promise<void> => {
  try {
    loading.value = true
    const res = await familyApi.listFamily({
      pageNum: pagination.value.current,
      pageSize: pagination.value.size,
      // 后端 FamilyPageQueryDTO.status 为 Integer：1-启用 0-禁用，null 表示不过滤
      status: pagination.value.status === null ? null : (pagination.value.status ? 1 : 0)
    }, 'admin')

    const records: Love[] = res?.list || []
    pagination.value.total = res?.total || 0
    // 列表 VO 只有基础字段，背景/头像/倒计时需要逐个取详情补齐
    loves.value = await Promise.all(records.map(async (item) => {
      try {
        return {...item, ...(await familyApi.getFamilyDetail(item.id, 'admin'))}
      } catch (error) {
        return item
      }
    }))
  } catch (error: any) {
    ElMessage.error(error.message || '获取数据失败')
  } finally {
    loading.value = false
  }
}

const changeStatus = async (item: Love): Promise<void> => {
  try {
    const statusRequest: ChangeStatusRequest = {
      id: item.id,
      flag: item.status
    };
    await familyApi.changeLoveStatus(statusRequest, 'admin')
    ElMessage.success('修改成功！')
  } catch (error: any) {
    ElMessage.error(error.message || '修改失败')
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
