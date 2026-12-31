/**
 * 文件模块类型定义（媒体库 / 回收站 / 治理 / 引用）
 *
 * 字段与后端 file_info、file_biz_ref 及其 VO 对齐；
 * id 由后端以字符串下发（Long 防精度丢失），前端一律按 string 处理。
 *
 * @author Joy
 * @since 2026-10-26
 */

/** 文件登记记录（file_info） */
export interface FileItem {
  id: string;
  originalName?: string;
  storedName?: string;
  fileHash?: string;
  storagePath: string;
  cdnDomain?: string;
  fileSize?: number;
  fileCategory?: string;
  scene?: string;
  mimeType?: string;
  fileExt?: string;
  width?: number;
  height?: number;
  duration?: number;
  thirdPartyName?: number;
  bucket?: string;
  region?: string;
  ownerId?: number | null;
  ownerType?: string;
  status?: number;
  refCount?: number;
  createTime?: string;
  updateTime?: string;
  /** 进入回收站时间，存活对象为空 */
  deletedAt?: string;
}

/** 派生图地址：三档宽度，均为 CDN 变换 URL */
export interface FileVariants {
  thumb?: string;
  card?: string;
  hero?: string;
}

/** 媒体库详情 */
export interface FileDetail extends FileItem {
  visitPath?: string;
  /** 内容摘要（SHA256），无 file_hash 时为空 */
  etag?: string;
  /** transform-按需变换 / none-仅原图 */
  variantMode?: string;
  variants?: FileVariants;
}

/** 前台封面变体条目：登记宽高防 CLS + 派生图三档；未登记/外链 URL 后端不下发 */
export interface FileCoverVariant {
  width?: number;
  height?: number;
  /** transform-按需变换 / none-仅原图 */
  variantMode?: string;
  variants?: FileVariants;
}

/** 分页响应：{list,total,page,pageSize} */
export interface FilePage<T> {
  list: T[];
  total: number;
  page: number;
  pageSize: number;
}

/** 列表查询：同时兼容 current/size 与 pageNum/pageSize */
export interface FileListParams {
  current?: number;
  size?: number;
  pageNum?: number;
  pageSize?: number;
  scene?: string;
  keyword?: string;
}

/** 删除入参：force=true 为永久删除 */
export interface FileDeleteParams {
  id: string;
  force?: boolean;
}

/** 编辑入参：仅文件名与业务场景，未传字段保持原值 */
export interface FileUpdateParams {
  id: string;
  originalName?: string;
  scene?: string;
}

/** 引用记录（file_biz_ref） */
export interface FileRefItem {
  id: string;
  fileId: string;
  bizType: number;
  bizId: string;
  bizField?: string;
  sort?: number;
  status?: number;
  createTime?: string;
  /** 主体名称（后端聚合）；无管理主体或主体不存在时缺省 */
  bizTitle?: string;
  /** 主体可用态：逻辑删除/不存在为 false；无管理主体类型缺省 */
  bizAvailable?: boolean;
  /** 评论宿主类型（CommentTypeEnum：1文章 2树洞 3表白墙），后端聚合 */
  hostBizType?: number;
  /** 评论宿主ID，后端聚合 */
  hostBizId?: string;
}

/** 引用查询：fileId 维度或 bizType+bizId 维度 */
export interface FileRefListParams {
  fileId?: string;
  bizType?: number;
  bizId?: string;
  bizField?: string;
  current?: number;
  size?: number;
}

export interface FileRefBindParams {
  fileId: string;
  bizType: number;
  bizId: string;
  bizField?: string;
  sort?: number;
  status?: number;
}

/** 批量清理：默认 dryRun 只预演 */
export interface FileBatchParams {
  ids: string[];
  dryRun?: boolean;
  force?: boolean;
}

export interface FileBatchItem {
  id: string;
  ok: boolean;
  skipped: boolean;
  reason?: string;
  /** soft-delete 或 purge */
  action?: string;
}

export interface FileBatchResult {
  dryRun: boolean;
  force: boolean;
  total: number;
  deleted: number;
  skipped: number;
  list: FileBatchItem[];
}

/** 孤儿扫描：按 key 前缀比对对象存储与登记表 */
export interface FileOrphanScanParams {
  prefix?: string;
  limit?: number;
  dryRun?: boolean;
}

export interface FileOrphanScanItem {
  key: string;
  size?: number;
  mimeType?: string;
  putTime?: string;
}

export interface FileOrphanScanResult {
  dryRun: boolean;
  /** 当前存储是否支持孤儿扫描；cfbed/本地为 false（明确降级） */
  supported?: boolean;
  unsupportedReason?: string;
  storeType: string;
  prefix: string;
  scanned: number;
  registered: number;
  orphanCount: number;
  truncated: boolean;
  list: FileOrphanScanItem[];
}

/** 补登记：默认 dryRun 只报告将要登记的结果 */
export interface FileOrphanBackfillParams {
  keys: string[];
  dryRun?: boolean;
}

export interface FileOrphanBackfillItem {
  key: string;
  ok: boolean;
  skipped: boolean;
  reason?: string;
  fileId?: string;
  scene?: string;
}

export interface FileOrphanBackfillResult {
  dryRun: boolean;
  /** 当前存储是否支持补登记；cfbed/本地为 false（明确降级） */
  supported?: boolean;
  unsupportedReason?: string;
  total: number;
  registered: number;
  skipped: number;
  list: FileOrphanBackfillItem[];
}

/** 存量文章封面引用回填：默认 dryRun 只报告 */
export interface FileCoverBackfillParams {
  dryRun?: boolean;
}

export interface FileCoverBackfillItem {
  articleId: string;
  cover: string;
  /** 反查到的登记文件 ID；unresolved 时缺失 */
  fileId?: string;
  /** bound / would-bind / already-bound / unresolved */
  action: string;
}

export interface FileCoverBackfillResult {
  dryRun: boolean;
  scanned: number;
  bound: number;
  alreadyBound: number;
  unresolved: number;
  list: FileCoverBackfillItem[];
}

/** 未引用清单：ref_count=0 且创建超过 days 天 */
export interface FileUnreferencedParams extends FileListParams {
  days?: number;
}

export interface FileUnreferencedResult extends FilePage<FileItem> {
  days: number;
}

/** 业务场景选项：与后端 FileSceneEnum 取值一致（写入用规范 kebab code，末尾保留历史项供旧数据回显/筛选） */
export const FILE_SCENES: ReadonlyArray<{ label: string; value: string }> = [
  { label: '用户头像', value: 'avatar' },
  { label: '动态图片', value: 'moment-image' },
  { label: '评论图片', value: 'comment-image' },
  { label: '评论涂鸦', value: 'comment-graffiti' },
  { label: '恋爱相册', value: 'love-album' },
  { label: '文章封面', value: 'article-cover' },
  { label: '文章正文', value: 'article-content' },
  { label: '站点 Logo', value: 'site-logo' },
  { label: '站点背景', value: 'site-background' },
  { label: '随机封面', value: 'random-cover' },
  { label: '随机头像', value: 'random-avatar' },
  { label: '表情贴图', value: 'emoji' },
  { label: '视频素材', value: 'media-video' },
  { label: '音频素材', value: 'media-audio' },
  { label: '资源路径', value: 'resource-cover' },
  // ↓ 历史废弃项：仅用于旧数据的标签回显与筛选，新上传不再产生
  { label: '站点素材(旧)', value: 'system' },
  { label: '动态图片(旧)', value: 'moment' },
  { label: '评论图片(旧)', value: 'comment' },
  { label: '未知场景', value: 'unknown' },
]
