/**
 * 评论模块类型定义
 *
 * @author sjq
 * @since 2025-10-29 19:30
 */

// 评论基础信息接口 (对应后端 CommentVO)
// ID 全链路字符串：id/bizId/parentId/rootId/authorId/replyToUserId 在后端都是 Long，
// 由全局 JacksonConfig + LongIdSchemaConverter 下发为字符串；bizType 是枚举码，保持 number
export interface CommentBase {
  id?: string;
  bizId?: string;
  bizType?: number;
  parentId?: string;
  replyToUserId?: string;
  authorId?: string;
  likeCnt?: number;
  content: string;
  rootId?: string;
  createTime?: string;
  parentUsername?: string;
  username?: string;
  avatar?: string;
  [key: string]: any;
}

// 评论详情接口
export interface CommentDetail extends CommentBase {
  id: string;
  bizId: string;
  bizType: number;
  content: string;
  createTime: string;
  username: string;
  avatar?: string;
  reportCount?: number;
  childComments?: CommentListResponse;
  [key: string]: any;
}

// 评论列表查询参数 (对应后端 BaseReqVO)
export interface CommentListParams {
  pageNum?: number;
  pageSize?: number;
  order?: string;
  reportedOnly?: boolean;
  current?: number;
  size?: number;
  desc?: boolean;
  bizId?: string;
  commentType?: string;
  rootId?: string;
  searchKey?: string;
  articleSearch?: string;
  recommendStatus?: boolean;
  sortId?: string;
  labelId?: string;
  userStatus?: number;
  userType?: number;
  userId?: string;
  resourceType?: number;
  status?: number;
  classify?: string;
  [key: string]: any;
}

// 评论列表响应
export interface CommentListResponse {
  list: CommentDetail[];
  total: number;
  [key: string]: any;
}

// 评论删除参数
export interface CommentDeleteParams {
  id: string;
  [key: string]: any;
}

// 评论总数响应
export interface CommentCountResponse {
  count: number;
  [key: string]: any;
}
