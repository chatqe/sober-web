/**
 * 评论模块
 *
 * 组件使用的是历史字段名（source/type/commentContent），
 * 后端 CommentVO 使用 bizId/commentType/content，本模块负责双向映射。
 *
 * @author sjq
 * @since 2025-10-29 19:30
 */
import request from '@/utils/request';
import type { Comment } from '@/types';
import { getComment } from '../generated/comment';
import type {
  CommentListParams,
  CommentListResponse,
  CommentDeleteParams
} from '../types';

const commentGenerated = getComment();

/**
 * 前端评论来源标识 → 后端 CommentTypeEnum 编码（1-文章 2-树洞留言 3-表白墙留言 4-动态评论）
 * 后端只认数字编码或枚举描述，article/love/message 会被判为“评论来源类型不存在”
 */
const COMMENT_TYPE_MAP: Record<string, number> = {
  article: 1,
  '文章': 1,
  '文章评论': 1,
  message: 2,
  treehole: 2,
  moment: 4,
  '动态': 4,
  '动态评论': 4,
  '树洞': 2,
  '树洞留言': 2,
  love: 3,
  '表白墙': 3,
  '表白墙留言': 3
};

/**
 * 归一化评论类型：兼容数字、数字字符串、英文标识与后端中文描述
 * @param type 前端标识或后端编码
 * @returns 后端 CommentTypeEnum 编码，无法识别时返回 0
 */
function toCommentType(type: string | number | null | undefined): number {
  if (typeof type === 'number' && !Number.isNaN(type)) {
    return type;
  }
  const raw = String(type ?? '').trim();
  if (raw === '') {
    return 0;
  }
  const numeric = Number(raw);
  if (!Number.isNaN(numeric)) {
    return numeric;
  }
  return COMMENT_TYPE_MAP[raw.toLowerCase()] ?? COMMENT_TYPE_MAP[raw] ?? 0;
}

/**
 * 子评论分页对象归一化（后端 childComments 统一为 PageResult，数据在 list）
 */
function normalizeCommentPage(page: any): any {
  if (!page || !Array.isArray(page.list)) {
    return page;
  }
  return { ...page, list: page.list.map(normalizeComment) };
}

/**
 * 后端 CommentVO → 组件字段
 * content→commentContent、authorId→userId、likeCnt→likeCount、
 * parentId→parentCommentId、replyToUserId→parentUserId
 */
function normalizeComment(item: any): any {
  if (!item) {
    return item;
  }
  const normalized: Record<string, any> = {
    ...item,
    userId: item.authorId ?? item.userId,
    commentContent: item.content ?? item.commentContent ?? '',
    likeCount: item.likeCnt ?? item.likeCount ?? 0,
    parentCommentId: item.parentId ?? item.parentCommentId,
    parentUserId: item.replyToUserId ?? item.parentUserId
  };
  if (item.childComments) {
    normalized.childComments = normalizeCommentPage(item.childComments);
  }
  return normalized;
}

// 只传入实际父评论 ID，楼层和收件人由服务端查得。
export const saveComment = async (comment: {
  source: string;
  type: string;
  content: string;
  parentId?: string;
  notifyReply?: boolean;
}): Promise<void> => {
  const payload = {
    bizId: comment.source,
    bizType: toCommentType(comment.type),
    content: comment.content,
    parentId: comment.parentId ?? '0',
    notifyReply: comment.notifyReply === true
  };
  await commentGenerated.saveComment(payload, { authScope: 'web' });
};

export const reportComment = async (id: string): Promise<void> => {
  await request.post<void>(`/comment/${id}/report`, {}, { authScope: 'web' });
};

export const dismissCommentReports = async (id: string): Promise<void> => {
  await request.post<void>(`/admin/comment/${id}/dismiss-reports`, {}, { authScope: 'admin' });
};

export const deleteOwnComment = async (id: string): Promise<void> => {
  await commentGenerated.delComment({ id }, { authScope: 'web' });
};

// 获取评论列表（管理员）
export const bossCommentList = async (params: CommentListParams): Promise<CommentListResponse> => {
    const res = await request.post<CommentListResponse>('/admin/comment/list', params, { authScope: 'admin' });
    return res.data;
};

// 获取评论列表（用户）
export const userCommentList = async (params: CommentListParams): Promise<CommentListResponse> => {
    const res = await request.post<CommentListResponse>('/comment/author/list', params, { authScope: 'admin' });
    return res.data;
};

// 删除评论（用户）
export const delUserComment = async (params: CommentDeleteParams): Promise<boolean> => {
    const res = await request.get<boolean>('/admin/comment/user/deleteComment', params, { authScope: 'admin' });
    return res.data;
};

// 删除评论（管理员，删除任意评论）
// 后端端点为 GET /admin/comment/delComment?id=，原 /boss/deleteComment 路径不存在
export const delAdminComment = async (params: CommentDeleteParams): Promise<boolean> => {
    const res = await request.get<boolean>('/admin/comment/delComment', params, { authScope: 'admin' });
    return res.data;
};

// 获取评论列表（公共），返回已归一化的分页对象
export type CommentOrder = 'newest' | 'oldest' | 'hot';
export interface CommentPage {
  list: Comment[];
  total: number;
  pageNum: number;
  pageSize: number;
  pages: number;
}

export const listComment = async (params: CommentListParams): Promise<CommentPage> => {
  const payload: Record<string, any> = {
    bizId: params.bizId ?? params.source,
    // 后端按 current/size 分页，排序作用于所有楼层。
    commentType: String(toCommentType(params.commentType ?? params.type)),
    current: params.current ?? params.pageNum ?? 1,
    size: params.size ?? params.pageSize ?? 10,
    order: params.order ?? 'newest'
  };
  const rootId = params.rootId ?? params.floorCommentId;
  if (rootId !== null && rootId !== undefined) {
    payload.rootId = rootId;
  }
  const { data } = await request.post<CommentPage>('/comment/list', payload, { authScope: 'anonymous' });
  return { ...data, list: data.list.map(normalizeComment) };
};

// 获取评论总数（后端返回 Integer，request.get 已剥掉 R 信封）
// bizId 是 ID，按字符串消费；保留 number 仅为兼容尚未迁移的旧调用方
export const getCommentTotal = async (bizId: string | number, type: string | number): Promise<number> => {
  const res = await request.get<number>('/comment/getCount', {bizId, type: toCommentType(type)}, { authScope: 'anonymous' });
  return typeof res.data === 'number' ? res.data : 0;
};
