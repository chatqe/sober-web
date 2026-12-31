/**
 * 资源路径模块（资源聚合：友链、图集、音乐、收藏夹）
 *
 * 后端归属 weblinks 模块（WeblinksController @RequestMapping("/weblinks")），
 * 与文件媒体库(/file/*)无关；分页列表走 /weblinks/listWeblinks 返回 PageResult。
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

const ADMIN = { authScope: 'admin' } as const;

// 获取资源路径列表：listWeblinks 用 @RequestParam 接收，故参数走查询串（options.params）
export const listResourcePath = async (params: ResourcePathListParams): Promise<ResourcePathListResponse> => {
    const query = {
        resourceType: params.resourceType || undefined,
        classify: params.classify || undefined,
        status: params.status ?? undefined,
        order: params.order || 'createTime',
        desc: params.desc ?? true,
        pageNum: params.current || params.page || 1,
        pageSize: params.size || params.pageSize || 10,
    };
    const res = await request.post<ResourcePathListResponse>('/weblinks/listWeblinks', {}, { ...ADMIN, params: query });
    return res.data;
};

// 保存资源路径
export const saveResourcePath = async (data: ResourcePathBase): Promise<ResourcePathDetail> => {
    const res = await request.post<ResourcePathDetail>('/weblinks/saveWeblinks', data, ADMIN);
    return res.data;
};

// 删除资源路径：后端为 DELETE /weblinks/deleteWeblinks?id=
export const deleteResourcePath = async (id: string | number): Promise<boolean> => {
    const res = await request.delete<boolean>('/weblinks/deleteWeblinks', { id }, ADMIN);
    return res.data;
};

// 更新资源路径
export const updateResourcePath = async (data: ResourcePathBase): Promise<ResourcePathDetail> => {
    const res = await request.post<ResourcePathDetail>('/weblinks/update', data, ADMIN);
    return res.data;
};
