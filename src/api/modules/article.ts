/**
 * 文章API模块
 *
 * @author sjq
 * @since 2025-10-29 19:30
 */
import request from '@/utils/request';
import type {
  ArticleDetail,
  ArticleListParams,
  ArticleListResponse,
  ArticleBase,
  ArticleStatusParams,
  ArticleDeleteParams,
  QiniuTokenResponse,
  UploadResponse,
} from '../types';
import type { ArticleGroupVO } from '@/types/modules/articleGroupVO';
import type { GroupsGroup } from '@/types/modules/groupsGroup';
import { getArticle } from '../generated/article';
import * as uploadApi from './upload';
import type { FileCreateReqVO } from '@/types/modules/fileCreateReqVO';
import type { ListCategoryArticleResult } from '../generated/article';
import type { AdminArticlePageRespVO } from '../../types/modules/adminArticlePageRespVO';



/**
 * 根据ID获取文章详情
 * @param {string} id - 文章ID（ID 按字符串透传）
 */
export const getArticleById = (id: string, password?: string) => {
    const options = { authScope: 'anonymous', silent: true } as const;
    return password === undefined
        ? getArticle().getArticleById({ id }, options)
        : getArticle().unlock({ id, password }, options);
};

/**
 * 后台专用：按ID获取文章详情（不拦截草稿，供草稿箱“编辑”加载未发布文章）
 * @param {string} id - 文章ID（字符串透传）
 */
export const getAdminArticleById = async (id: string): Promise<ArticleDetail> => {
    const res = await request.get<ArticleDetail>('/admin/article/getArticleWithPwd', { id }, { authScope: 'admin' });
    return res.data;
};

export type ArticleGroup = ArticleGroupVO
export const getArticleGroups = (group: GroupsGroup) =>
    getArticle().groups({ group }, { authScope: 'anonymous' });

/**
 * 获取文章列表，查询字段与 ArticlePageDTO 保持一致
 * @param {ArticleListParams} params - 查询参数
 * @returns {Promise<ArticleListResponse>} 文章列表
 */
export const getArticleList = async (params: ArticleListParams): Promise<ArticleListResponse> => {
    const { total, ...payload } = params;
    const page = await getArticle().listPage(payload, { authScope: 'anonymous' });
    return { list: page.list ?? [], total: page.total ?? 0 };
};

/**
 * 管理后台文章分页列表（调用 /admin/article/pageList）
 * @param params - AdminArticlePageReqDTO（cateId/tagId 按字符串透传）
 * @returns {Promise<AdminArticlePageRespVO>}
 */
export const listAdminArticle = async (params: {
  pageNum?: number;
  pageSize?: number;
  titleKey?: string;
  // 后台筛选 ID 按字符串透传，后端 Long 形参可正常反序列化
  cateId?: string;
  tagId?: string;
  recommend?: boolean;
  // 文章发布状态：0=草稿，1=已发布，null/undefined=不筛选（草稿箱传 0）
  publishStatus?: number;
}): Promise<AdminArticlePageRespVO> => {
    // 后台筛选 ID 为字符串：后端 AdminArticlePageReqDTO 的 cateId/tagId 是 Long，
    // 在全局 Long→字符串约定下 schema 已是 string，与生成层一致，无需再绕开 orval
    const res = await request.post<AdminArticlePageRespVO>('/admin/article/pageList', params, { authScope: 'admin' });
    return res.data;
};

/**
 * 获取分类文章列表（按分类ID分组）
 * @returns {Promise<ListCategoryArticleResult>} 分类文章映射
 */
export const listCategoryArticle = async (): Promise<ListCategoryArticleResult> => {
    return getArticle().listCategoryArticle({ authScope: 'anonymous' });
};

/**
 * 获取文章列表带 sort
 * @param {ArticleListParams} params - 查询参数
 * @returns {Promise<ArticleListResponse>} 文章列表
 */
export const listSortArticle = async (params: ArticleListParams): Promise<ArticleListResponse> => {
    const res = await request.get<ArticleListResponse>('/article/listSortArticle', params, { authScope: 'anonymous' });
    return res.data;
};

/**
 * 保存新文章
 * @param {ArticleBase} article - 文章数据
 * @returns {Promise<ArticleDetail>} 保存后的文章详情
 */
export const saveArticle = async (article: ArticleBase): Promise<ArticleDetail> => {
    const res = await request.post<ArticleDetail>('/article/save', article, { authScope: 'admin' });
    return res.data;
};

/**
 * 更新文章
 * @param {ArticleBase} article - 文章数据
 * @returns {Promise<ArticleDetail>} 更新后的文章详情
 */
export const updateArticle = async (article: ArticleBase): Promise<ArticleDetail> => {
    const res = await request.post<ArticleDetail>('/article/update', article, { authScope: 'admin' });
    return res.data;
};

/**
 * 修改文章状态
 * @param {ArticleStatusParams} params - 状态参数 (id, desc, recommendStatus, viewStatus)
 * @returns {Promise<boolean>} 更新结果
 */
export const changeArticleStatus = async (params: ArticleStatusParams): Promise<boolean> => {
    const res = await request.get<boolean>('/admin/article/changeArticleStatus', params, { authScope: 'admin' });
    return res.data;
};

/**
 * 删除文章
 * @param {ArticleDeleteParams} params - 删除参数 {id: number}
 * @returns {Promise<boolean>} 删除结果
 */
export const deleteArticle = async (params: ArticleDeleteParams): Promise<boolean> => {
    const res = await request.get<boolean>('/article/del', params, { authScope: 'admin' });
    return res.data;
};

/**
 * 获取七牛云上传token
 * @param {string} key - 文件key
 * @returns {Promise<QiniuTokenResponse>} 七牛云上传token
 */
export const getUpToken = async (key: string): Promise<QiniuTokenResponse> => {
    const res = await request.get<QiniuTokenResponse>('/qiniu/getUpToken', {key}, { authScope: 'admin' });
    return res.data;
};

/**
 * 上传文件到本地存储
 * @param {FormData} formData - 表单数据
 * @returns {Promise<UploadResponse>} 上传结果
 */
export const uploadFile = async (formData: FormData): Promise<UploadResponse> => {
    return uploadApi.uploadFile(formData, 'admin');
};

/**
 * 登记文件元数据
 * @param {FileCreateReqVO} file - 文件信息
 * @returns {Promise<unknown>} 登记结果
 */
export const saveFile = async (file: FileCreateReqVO): Promise<unknown> => {
    return uploadApi.saveFile(file, 'admin');
};

/**
 * 添加文章点赞数
 * @param {ArticleDTO} params - 文章ID、用户ID、操作类型
 * @returns {Promise<any>}
 */
export const addArticleLikeCount = async (params: {articleId: string, userId: string | null, operation: number}): Promise<any> => {
    const res = await request.post('/article/addArticleLikeCount', params, { authScope: 'web' });
    return res.data;
};

/**
 * 检查是否已点赞
 * @param {CheckHasLikeParams} params - 包含文章ID
 * @returns {Promise<boolean>}
 */
export const checkHasLike = async (params: {articleId: string}): Promise<boolean> => {
    const res = await request.get<boolean>('/article/checkHasLike', params, { authScope: 'web' });
    return res.data;
};
