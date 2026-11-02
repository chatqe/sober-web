/**
 * 操作日志 API 模块
 *
 * 后端 generated 层未覆盖该新端点（orval 生成物不入库），按仓内惯例走手写 request 层；
 * request.ts 返回完整信封 { code, msg, data }，模块内统一剥壳返回 data（PageResult 载荷读 list）。
 */

import request from '@/utils/request';
import type { OperLog, OperLogPageParams, PageResult } from '../types/operLog';

export const operLogApi = {
  // 分页查询操作日志
  list: (params: OperLogPageParams) =>
    request.post<PageResult<OperLog>>('/admin/operLog/list', params, { authScope: 'admin' })
      .then(res => res.data),

  // 查询日志详情（后端 @RequestParam Long id，请求方向直接传字符串）
  detail: (id: string) =>
    request.post<OperLog>(`/admin/operLog/detail?id=${id}`, {}, { authScope: 'admin' })
      .then(res => res.data),

  // 清除全部日志（物理删除，不可恢复）
  clear: () =>
    request.post<void>('/admin/operLog/clear', {}, { authScope: 'admin' })
      .then(res => res.data),
};
