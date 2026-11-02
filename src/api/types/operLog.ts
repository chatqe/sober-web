/**
 * 操作日志类型定义
 * ID 全链路字符串（id/userId 为 string），状态/类型码值保持数字（见 src/api/README.md）
 */

/** 操作日志条目（对应后端 OperLogVO） */
export interface OperLog {
  id: string;
  userId: string | null;
  username: string | null;
  module: string;
  operDesc: string;
  /** 0=新增,1=修改,2=删除,3=清除,4=其他 */
  operType: number;
  requestMethod: string;
  requestUrl: string;
  requestParam: string | null;
  ip: string | null;
  /** 0=失败,1=成功 */
  status: number;
  errorMsg: string | null;
  costTime: number | null;
  createTime: string;
}

/** 操作日志分页查询参数（对应后端 OperLogPageReqDTO） */
export interface OperLogPageParams {
  module?: string;
  status?: number | undefined;
  startTime?: string;
  endTime?: string;
  pageNum: number;
  pageSize: number;
}

/** 统一分页载荷 PageResult */
export interface PageResult<T> {
  list: T[];
  total: number;
  pages: number;
  pageNum: number;
  pageSize: number;
}

/** 操作类型码 → 文案 */
export const OPER_TYPE_LABELS: Record<number, string> = {
  0: '新增',
  1: '修改',
  2: '删除',
  3: '清除',
  4: '其他',
};
