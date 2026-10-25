/**
 * 资源路径模块（资源聚合：友链、图集、搞笑图等展示位）
 *
 * 与文件登记无关；文件媒体库请使用 @/api/modules/file。
 *
 * @author Joy
 * @since 2025-10-29 19:30
 */
import request from '@/utils/request';
import type {
  ResourcePathListParams,
  ResourcePathListResponse,
  ResourcePathBase,
  ResourcePathDetail
} from '../types';

// 获取资源路径列表
export const listResourcePath = async (params: ResourcePathListParams): Promise<ResourcePathListResponse> => {
    const res = await request.post<ResourcePathListResponse>('/file/list', params, { authScope: 'admin' });
    return res.data;
};

// 保存资源路径
export const saveResourcePath = async (data: ResourcePathBase): Promise<ResourcePathDetail> => {
    const res = await request.post<ResourcePathDetail>('/file/save', data, { authScope: 'admin' });
    return res.data;
};

// 删除资源路径
export const deleteResourcePath = async (id: number): Promise<boolean> => {
    const res = await request.post<boolean>('/file/delete', {id}, { authScope: 'admin' });
    return res.data;
};

// 更新资源路径
export const updateResourcePath = async (data: ResourcePathBase): Promise<ResourcePathDetail> => {
    const res = await request.post<ResourcePathDetail>('/file/update', data, { authScope: 'admin' });
    return res.data;
};
