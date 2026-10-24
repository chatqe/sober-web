/**
 * 微言模块
 *
 * @author Joy
 * @since 2026-01-03 17:15
 */

import request from '@/utils/request';
import type {
  WeiYanListParams,
  WeiYanListResponse,
  WeiYanBase,
  WeiYanDetail,
  WeiYanDeleteParams
} from '../types';


// ── 旧版 API（兼容）──────────────────────────────────────────────

// 获取微言列表（旧版，保留兼容）
export const listWeiYan = async (pagination: WeiYanListParams): Promise<WeiYanListResponse> => {
    const res = await request.post<WeiYanListResponse>('/moment/list', pagination, { authScope: 'anonymous' });
    return res.data;
};

// 保存微言（旧版）
export const saveWeiYan = async (weiYan: WeiYanBase): Promise<WeiYanDetail> => {
    const res = await request.post<WeiYanDetail>('/moment/save', weiYan, { authScope: 'web' });
    return res.data;
};

// 删除微言（旧版）
export const deleteWeiYan = async (id: number): Promise<boolean> => {
    const res = await request.get<boolean>('/moment/del', {id}, { authScope: 'web' });
    return res.data;
};

// 获取微言新闻列表（旧版）
export const listNews = async (pagination: WeiYanListParams): Promise<WeiYanListResponse> => {
    const res = await request.post<WeiYanListResponse>('/moment/listNews', pagination, { authScope: 'anonymous' });
    return res.data;
};

// 保存微言新闻（旧版）
export const saveNews = async (weiYan: WeiYanBase): Promise<WeiYanDetail> => {
    const res = await request.post<WeiYanDetail>('/moment/saveNews', weiYan, { authScope: 'web' });
    return res.data;
};


// ── 新版 Timeline API ───────────────────────────────────────────

export interface MomentItem {
  id: number;
  userId: number;
  authorName: string;
  authorAvatar: string;
  contentSummary: string;
  hasImages?: boolean;
  hasVideos?: boolean;
  hasAudios?: boolean;
  likesCount: number;
  commentsCount: number;
  viewsCount: number;
  visibility: number;
  source: number;
  liked?: boolean;
  createTime: string;
}

export interface MomentMediaVO {
  id: number;
  fileId: number;
  mediaType: number;
  sortOrder: number;
  url: string;
}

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

// 发布动态
export const publishMoment = async (data: { content: string; visibility?: number; mediaIds?: number[] }): Promise<number> => {
  const res = await request.post<number>('/moment/publish', data, { authScope: 'web' });
  return res.data;
};

// 删除动态
export const deleteMoment = async (id: number): Promise<void> => {
  await request.delete(`/moment/${id}`, {}, { authScope: 'web' });
};

// 点赞
export const likeMoment = async (id: number): Promise<void> => {
  await request.post<void>(`/moment/${id}/like`, {}, { authScope: 'web' });
};

// 取消点赞
export const unlikeMoment = async (id: number): Promise<void> => {
  await request.delete(`/moment/${id}/like`, {}, { authScope: 'web' });
};

// 获取评论列表
export const getComments = async (id: number) => {
  const res = await request.get<Array<{
    id: number;
    username: string;
    avatar: string;
    content: string;
    likeCnt: number;
    createTime: string;
  }>>(`/moment/${id}/comments`, {}, { authScope: 'anonymous' });
  return res.data;
};

// 发表评论
export const postComment = async (id: number, content: string): Promise<void> => {
  await request.post<void>(`/moment/${id}/comment`, { content }, { authScope: 'web' });
};


// ── 后台管理 API ───────────────────────────────────────────

export interface AdminMomentItem {
  id: number;
  userId: number;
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
  source: number;
  createTime: string;
}

export interface AdminMomentPageQuery {
  pageNum: number;
  pageSize: number;
  userId?: number;
  status?: number;
  visibility?: number;
  source?: number;
}

export interface AdminMomentSavePayload {
  id?: number;
  userId?: number;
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
export const adminDeleteMoment = async (id: number): Promise<void> => {
  await request.delete(`/admin/moment/delete/${id}`, {}, { authScope: 'admin' });
};
