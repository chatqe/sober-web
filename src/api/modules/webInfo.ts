/**
 * 网站信息模块
 *
 * @author sjq
 * @since 2025-10-28 19:25
 */

import request from '@/utils/request';
import type {
  WebInfoDetail,
  ResourcePathListParams,
  ResourcePathListResponse,
  HistoryInfo,
  FunnyContent
} from '../types';
import { getPictureController } from '../generated/picture-controller';
import { getCollect } from '../generated/collect';
import { getAdminCategory } from '../generated/admin-category';
import { getAdminTag } from '../generated/admin-tag';
import { getCategory } from '../generated/category';
import { getWebInfo as _getWebInfoApi } from '../generated/web-info';
import type { CategorySaveReqDTO } from '@/types/modules/categorySaveReqDTO';
import type { TagSaveReqDTO } from '@/types/modules/tagSaveReqDTO';

const _adminCategoryApi = getAdminCategory();
const _adminTagApi = getAdminTag();
const _categoryApi = getCategory();
const _webInfoApi = _getWebInfoApi();

// 获取网站信息（管理后台）
export const getAdminWebInfo = async (): Promise<WebInfoDetail> => {
    const res = await request.get<WebInfoDetail>('/admin/webInfo/get', {}, { authScope: 'admin' });
    return res.data;
};

// 更新网站信息
export const updateWebInfo = async (webInfoData: WebInfoDetail): Promise<WebInfoDetail> => {
    const res = await request.post<WebInfoDetail>('/webInfo/update', webInfoData, { authScope: 'admin' });
    return res.data;
};

// 获取爱情照片列表
export const listAdminLovePhoto = async () => {
    const res = await request.get<Array<{ classify: string; count: number }>>(
        '/webInfo/listAdminLovePhoto', {}, { authScope: 'anonymous' });
    return res.data ?? [];
};

export const listAlbumPhotos = async (classify: string, pageNum: number) => {
    const page = await getPictureController().albumPhotos({ classify, pageNum }, { authScope: 'anonymous' });
    return { list: page.list ?? [], total: page.total ?? 0 };
};

// 获取网站信息（前台）
export const getWebInfo = async (): Promise<WebInfoDetail> => {
    const res = await request.get<WebInfoDetail>('/webInfo/get', {}, { authScope: 'anonymous' });
    return res.data;
};

// 获取资源路径列表
export const listResourcePath = async (params: ResourcePathListParams): Promise<ResourcePathListResponse> => {
    const res = await request.post<ResourcePathListResponse>('/webInfo/listResourcePath', params, { authScope: 'anonymous' });
    return res.data;
};

// 获取历史信息
export const getHistoryInfo = async (): Promise<HistoryInfo> => {
    const res = await request.get<HistoryInfo>('/admin/accessLog/getData', {}, { authScope: 'admin' });
    return res.data;
};

// 获取有趣内容（音乐/搞笑）
export const listFunny = async (params: any = {}): Promise<FunnyContent[]> => {
    const res = await request.get<FunnyContent[]>('/music/listFunny', params, { authScope: 'anonymous' });
    return res.data;
};

// 获取收藏内容
export const listCollect = () => getCollect().listCollect({ authScope: 'anonymous' });

// ===== 分类// ===== 分类（Sort）管理 API =====

// 获取分类信息（管理后台分页列表）
export const getSortInfo = async (params?: any): Promise<any> => {
    return _adminCategoryApi.pageList3(params, { authScope: 'admin' });
};

// 保存分类（新增）
export const saveSort = async (data: CategorySaveReqDTO): Promise<any> => {
    return _adminCategoryApi.save6(data, { authScope: 'admin' });
};

// 更新分类
export const updateSort = async (data: CategorySaveReqDTO): Promise<any> => {
    if (!data.id) return Promise.reject(new Error('分类ID不能为空'));
    return _adminCategoryApi.update3(data.id, data, { authScope: 'admin' });
};

// 删除分类
export const deleteSort = async (params: { id: string }): Promise<any> => {
    return _adminCategoryApi.delete6(params.id, { authScope: 'admin' });
};

// ===== 标签（Label）管理 API =====

// 保存标签（新增）
export const saveLabel = async (data: TagSaveReqDTO): Promise<any> => {
    return _adminTagApi.save3(data, { authScope: 'admin' });
};

// 更新标签
export const updateLabel = async (data: TagSaveReqDTO): Promise<any> => {
    if (!data.id) return Promise.reject(new Error('标签ID不能为空'));
    return _adminTagApi.update1(data.id, data, { authScope: 'admin' });
};

// 删除标签
export const deleteLabel = async (params: { id: string }): Promise<any> => {
    return _adminTagApi.delete3(params.id, { authScope: 'admin' });
};

