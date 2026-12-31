/**
 * 文件模块 API（媒体库 / 回收站 / 治理 / 引用）
 *
 * 管理端为主，含 C 端选图与公开封面变体端点；接口返回 {list,total,page,pageSize} 或逐条结果对象。
 *
 * @author Joy
 * @since 2026-10-26
 */
import request from '@/utils/request';
import { getFileController } from '../generated/file-controller';
import type { SessionScope } from '@/auth/types';
import type {
  FileBatchParams,
  FileBatchResult,
  FileCoverBackfillParams,
  FileCoverBackfillResult,
  FileCoverVariant,
  FileDeleteParams,
  FileDetail,
  FileItem,
  FileListParams,
  FileOrphanBackfillParams,
  FileOrphanBackfillResult,
  FileOrphanScanParams,
  FileOrphanScanResult,
  FilePage,
  FileRefBindParams,
  FileRefItem,
  FileRefListParams,
  FileUnreferencedParams,
  FileUnreferencedResult,
  FileUpdateParams
} from '../types';

const ADMIN = { authScope: 'admin' } as const;

/** 媒体库分页 */
export const listFiles = async (params: FileListParams = {}): Promise<FilePage<FileItem>> => {
    const res = await request.post<FilePage<FileItem>>('/file/admin/list', params, ADMIN);
    return res.data;
};

/** 媒体库详情：访问地址、ETag、引用数与派生图 */
export const getFileDetail = async (id: string): Promise<FileDetail> => {
    const res = await request.get<FileDetail>(`/file/detail/${id}`, {}, ADMIN);
    return res.data;
};

/** 删除文件：force=false 移入回收站，true 永久删除（被引用时后端返回 409） */
export const deleteFile = async (params: FileDeleteParams): Promise<void> => {
    await request.post('/file/admin/delete', { id: params.id, force: params.force === true }, ADMIN);
};

/** 编辑元信息：仅文件名与业务场景，未传字段保持原值 */
export const updateFile = async (params: FileUpdateParams): Promise<FileItem> => {
    const res = await request.post<FileItem>('/file/admin/update', params, ADMIN);
    return res.data;
};

/** 我的图片分页：C 端选图容器使用，拥有者由后端按会话强制过滤 */
export const listMyFiles = async (params: FileListParams = {}): Promise<FilePage<FileItem>> => {
    const res = await request.post<FilePage<FileItem>>('/file/my/list', params, { authScope: 'web' });
    return res.data;
};

/** 批量反查前台封面变体：公开端点，未登记/外链/回收站 URL 不返回（前端回退原图） */
export const fetchCoverVariants = async (urls: string[]): Promise<Record<string, FileCoverVariant>> => {
    return getFileController().coverVariants({ urls }, { authScope: 'anonymous', silent: true });
};

/** 回收站分页 */
export const listRecycleFiles = async (params: FileListParams = {}): Promise<FilePage<FileItem>> => {
    const res = await request.post<FilePage<FileItem>>('/file/recycle/list', params, ADMIN);
    return res.data;
};

/** 从回收站恢复 */
export const restoreFile = async (id: string): Promise<void> => {
    await request.post('/file/recycle/restore', { id }, ADMIN);
};

/** 孤儿扫描：按前缀列举对象存储并与登记表比对，只读 */
export const scanFileOrphans = async (params: FileOrphanScanParams = {}): Promise<FileOrphanScanResult> => {
    const res = await request.post<FileOrphanScanResult>('/file/orphan/scan',
        { prefix: params.prefix ?? '', limit: params.limit ?? 1000, dryRun: params.dryRun !== false }, ADMIN);
    return res.data;
};

/** 补登记：把存储中存在但未登记的对象补录为 system 资源 */
export const backfillFileOrphans = async (params: FileOrphanBackfillParams): Promise<FileOrphanBackfillResult> => {
    const res = await request.post<FileOrphanBackfillResult>('/file/orphan/backfill',
        { keys: params.keys, dryRun: params.dryRun !== false }, ADMIN);
    return res.data;
};

/** 存量文章封面引用回填：只补缺失引用，默认 dryRun 只预演 */
export const backfillArticleCovers = async (params: FileCoverBackfillParams = {}): Promise<FileCoverBackfillResult> => {
    const res = await request.post<FileCoverBackfillResult>('/file/backfill/article-cover',
        { dryRun: params.dryRun !== false }, ADMIN);
    return res.data;
};

/** 未引用清单 */
export const listUnreferencedFiles = async (params: FileUnreferencedParams = {}): Promise<FileUnreferencedResult> => {
    const res = await request.post<FileUnreferencedResult>('/file/unreferenced/list', params, ADMIN);
    return res.data;
};

/** 批量清理：默认 dryRun 只预演 */
export const batchFiles = async (params: FileBatchParams): Promise<FileBatchResult> => {
    const res = await request.post<FileBatchResult>('/file/batch',
        { ids: params.ids, dryRun: params.dryRun !== false, force: params.force === true }, ADMIN);
    return res.data;
};

/** 查询文件引用（后端 byFileId 为 EITHER，默认 admin，C 端可传 web） */
export const listFileRefs = async (params: FileRefListParams, scope: SessionScope = 'admin'): Promise<FilePage<FileRefItem>> => {
    const res = await request.post<FilePage<FileRefItem>>('/file/ref/list', params, { authScope: scope });
    return res.data;
};

/** 绑定引用（幂等；后端 EITHER，默认 admin，C 端可传 web） */
export const bindFileRef = async (params: FileRefBindParams, scope: SessionScope = 'admin'): Promise<FileRefItem> => {
    const res = await request.post<FileRefItem>('/file/ref/bind', params, { authScope: scope });
    return res.data;
};

/** 解绑引用（幂等；后端 EITHER，默认 admin，C 端可传 web） */
export const unbindFileRef = async (params: Omit<FileRefBindParams, 'sort' | 'status'>, scope: SessionScope = 'admin'): Promise<boolean> => {
    const res = await request.post<boolean>('/file/ref/unbind', params, { authScope: scope });
    return res.data;
};
