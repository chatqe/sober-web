/**
 * 动态模块类型定义
 *
 * @author Joy
 * @since 2026-01-03 17:15
 */

// 动态基础信息接口 (对应后端 Moment 实体)
// ID 全链路字符串：id/userId/source（挂靠的文章主键）在后端都是 Long
export interface MomentBase {
  id?: string;
  userId?: string;
  content: string;
  type?: string;
  source?: string;
  fileJson?: string;
  isPublic?: number;
  status?: number;
  createTime?: string;
  updateTime?: string;
  [key: string]: any;
}

// 动态详情接口
export interface MomentDetail extends MomentBase {
  id: string;
  content: string;
  createTime: string;
  updateTime: string;
  likes?: number;
  comments?: number;
  [key: string]: any;
}

// 动态列表查询参数 (对应后端 BaseReqVO)
export interface MomentListParams {
  pageNum?: number;
  pageSize?: number;
  order?: string;
  desc?: boolean;
  searchKey?: string;
  articleSearch?: string;
  recommendStatus?: boolean;
  [key: string]: any;
}

// 动态列表响应
export interface MomentListResponse {
  list: MomentDetail[];
  total: number;
  [key: string]: any;
}

// 动态删除参数
export interface MomentDeleteParams {
  id: string;
  [key: string]: any;
}
