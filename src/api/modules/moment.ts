/**
 * 动态模块
 *
 * @author Joy
 * @since 2026-01-03 17:15
 */

import request from '@/utils/request';
import type {
  MomentListParams,
  MomentListResponse,
  MomentBase,
  MomentDetail,
  MomentDeleteParams
} from '../types';


// ── 旧版 API（兼容）──────────────────────────────────────────────

// 获取动态列表（旧版，保留兼容）
export const listMoments = async (pagination: MomentListParams): Promise<MomentListResponse> => {
    const res = await request.post<MomentListResponse>('/moment/list', pagination, { authScope: 'anonymous' });
    return res.data;
};

// 保存动态（旧版）
export const saveMoment = async (moment: MomentBase): Promise<MomentDetail> => {
    const res = await request.post<MomentDetail>('/moment/save', moment, { authScope: 'web' });
    return res.data;
};

// 删除动态（旧版）
export const delMoment = async (id: string): Promise<boolean> => {
    const res = await request.get<boolean>('/moment/del', {id}, { authScope: 'web' });
    return res.data;
};

// 获取动态新闻列表（旧版）
export const listNews = async (pagination: MomentListParams): Promise<MomentListResponse> => {
    const res = await request.post<MomentListResponse>('/moment/listNews', pagination, { authScope: 'anonymous' });
    return res.data;
};

// 保存动态新闻（旧版）
export const saveNews = async (moment: MomentBase): Promise<MomentDetail> => {
    const res = await request.post<MomentDetail>('/moment/saveNews', moment, { authScope: 'web' });
    return res.data;
};


// ── 新版 Timeline API ───────────────────────────────────────────

export interface MomentItem {
  // ID 全链路字符串：动态/用户/挂靠文章主键在后端是 Long；counts/visibility 等非 ID 数值保持 number
  id: string;
  userId: string;
  authorName: string;
  authorAvatar: string;
  contentSummary: string;
  hasImages?: boolean;
  hasVideos?: boolean;
  hasAudios?: boolean;
  likesCount: number;
  commentsCount: number;
  commentPreview?: MomentComment[];
  interactive?: boolean;
  content?: string;
  mediaList?: MomentMediaVO[];
  viewsCount: number;
  visibility: number;
  source: string;
  liked?: boolean;
  createTime: string;
}

export interface MomentMediaVO {
  id: string;
  fileId: string;
  mediaType: number;
  sortOrder: number;
  url?: string;
  thumbnailUrl?: string;
  protectedImage?: boolean;
}

/** 非公开图片不能直接用 img 带认证头。通过会话请求读取后，仅在当前卡片内使用临时地址。 */
export const getMomentImage = (id: string, fileId: string, signal: AbortSignal) =>
  request.image(`/moment/${id}/images/${fileId}`, { authScope: 'web', sessionActivity: 'passive', silent: true, signal });

export interface MomentDetailItem extends MomentItem {
  content: string;
  mediaList?: MomentMediaVO[];
  hasText?: boolean;
  updateTime?: string;
}

export interface MomentPageResult {
  list: MomentItem[];
  total: number;
}

// 公开动态时间线（未登录时快照无 token，自动降级为匿名请求，但需按当前用户计算 liked）
export const getTimeline = async (params: { pageNum: number; pageSize: number }): Promise<MomentPageResult> => {
  const res = await request.post<MomentPageResult>('/moment/timeline', params, { authScope: 'web' });
  return res.data;
};

// 我的动态时间线
export const getMyTimeline = async (params: { pageNum: number; pageSize: number }): Promise<MomentPageResult> => {
  const res = await request.post<MomentPageResult>('/moment/my/timeline', params, { authScope: 'web' });
  return res.data;
};

// 发布动态：后端返回 R<Long>，经全局约定新动态 ID 为字符串
export interface PublishMoment {
  content: string;
  visibility?: number;
  mediaList?: Pick<MomentMediaVO, 'fileId' | 'mediaType' | 'sortOrder'>[];
  mediaIds?: string[];
}

export const publishMoment = async (data: PublishMoment): Promise<string> => {
  const res = await request.post<string>('/moment/publish', data, { authScope: 'web' });
  return res.data;
};

// 删除动态
export const deleteMoment = async (id: string): Promise<void> => {
  await request.delete(`/moment/${id}`, {}, { authScope: 'web' });
};

// 点赞
export const likeMoment = async (id: string): Promise<void> => {
  await request.post<void>(`/moment/${id}/like`, {}, { authScope: 'web' });
};

// 取消点赞
export const unlikeMoment = async (id: string): Promise<void> => {
  await request.delete(`/moment/${id}/like`, {}, { authScope: 'web' });
};

export interface MomentComment {
  id: string;
  authorId: string;
  username: string;
  parentId: string;
  parentUsername?: string;
  likeCnt?: number;
  content: string;
  createTime: string;
}

// 游客查看公开评论，已登录时按会话核对好友和仅自己可见的动态。
export const getComments = async (id: string): Promise<MomentComment[]> => {
  const res = await request.get<MomentComment[]>(`/moment/${id}/comments`, {}, { authScope: 'web' });
  return res.data;
};

// 获取点赞该动态的用户列表（用于展示爱心 + 点赞用户名）
export interface MomentLikeUser {
  id: string;
  username: string;
  avatar: string;
}

export const getLikeUsers = async (id: string): Promise<MomentLikeUser[]> => {
  const res = await request.get<MomentLikeUser[]>(`/moment/${id}/likes`, {}, { authScope: 'web' });
  return res.data;
};

// 发表评论
export const postComment = async (id: string, content: string, parentId = '0', notifyReply = false): Promise<void> => {
  await request.post<void>(`/moment/${id}/comment`, { content, parentId, notifyReply }, { authScope: 'web' });
};


// ── 后台管理 API ───────────────────────────────────────────

export interface AdminMomentItem {
  id: string;
  userId: string;
  authorName: string;
  authorAvatar: string;
  contentSummary: string;
  hasImages?: boolean;
  hasVideos?: boolean;
  hasAudios?: boolean;
  likesCount: number;
  commentsCount: number;
  viewsCount: number;
  status: number;
  visibility: number;
  source: string;
  createTime: string;
}

export interface AdminMomentPageQuery {
  pageNum: number;
  pageSize: number;
  userId?: string;
  status?: number;
  visibility?: number;
  source?: string;
}

export interface AdminMomentSavePayload {
  id?: string;
  userId?: string;
  content: string;
  status?: number;
  visibility?: number;
  hasText?: boolean;
}

// 后台分页（含私密/全部状态）
export const adminPageMoments = async (params: AdminMomentPageQuery): Promise<MomentPageResult> => {
  const res = await request.post<MomentPageResult>('/admin/moment/page', params, { authScope: 'admin' });
  return res.data;
};

// 后台新增
export const adminSaveMoment = async (data: AdminMomentSavePayload): Promise<void> => {
  await request.post<void>('/admin/moment/save', data, { authScope: 'admin' });
};

// 后台更新
export const adminUpdateMoment = async (data: AdminMomentSavePayload): Promise<void> => {
  await request.put<void>('/admin/moment/update', data, { authScope: 'admin' });
};

// 后台删除
export const adminDeleteMoment = async (id: string): Promise<void> => {
  await request.delete(`/admin/moment/delete/${id}`, {}, { authScope: 'admin' });
};
