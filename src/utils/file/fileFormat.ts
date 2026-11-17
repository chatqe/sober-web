/**
 * 文件展示工具：体积、时间、访问地址与场景标签
 *
 * @author Joy
 * @since 2026-10-26
 */
import type { FileItem, FileVariants } from '@/api/types';
import { FILE_SCENES } from '@/api/types';
import { formatDateTime } from '@/utils/time/timeFormat';
import { APP_CONSTANTS } from '@/utils/constant';

/** 字节数转可读体积 */
export const formatBytes = (bytes?: number): string => {
  if (!bytes || bytes < 0) return '-';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
};

/** 后端 LocalDateTime 转 yyyy-MM-dd HH:mm:ss（统一复用公共实现） */
export const formatTime = (value?: string): string => formatDateTime(value);

export const isImageFile = (item: Pick<FileItem, 'mimeType'>): boolean =>
  !!item.mimeType && item.mimeType.startsWith('image/');

/** 存储类型：1-本地 3-七牛云 7-cfbed 图床 */
const QINIU = 3;
const CFBED = 7;
/** cfbed 尺寸处理降级参数：格式不支持/超限时回原图 */
const CFBED_FALLBACK = 'fallback=original';

/** 优先使用完整地址或记录的 CDN；历史七牛记录缺少 CDN 时使用站点七牛访问域名。 */
export const fileUrl = (item: Pick<FileItem, 'cdnDomain' | 'storagePath' | 'thirdPartyName'>): string => {
  const rawPath = (item.storagePath || '').trim();
  if (!rawPath || /^https?:\/\//i.test(rawPath) || rawPath.startsWith('//')) return rawPath;
  const path = rawPath.replace(/^\/+/, '');
  const base = (item.cdnDomain?.trim() || (item.thirdPartyName === 3 ? APP_CONSTANTS.qiniuDownload : '') || '')
    .replace(/\/+$/, '');
  return base ? `${base}/${path}` : rawPath;
};

/**
 * 卡片缩略图
 *
 * 优先直接消费后端详情已按存储类型下发的 {@code variants.thumb}（零重派）；
 * 列表项无 variants 时前端兜底派生：七牛走 {@code imageView2}，cfbed 走 {@code ?width=&fit=}；
 * 非图片与 gif 直接回原图。调用方需对加载失败做降级。
 */
export const thumbUrl = (item: FileItem & { variants?: FileVariants }, width = 480): string => {
  // 后端已给出正确变体地址时以其为准，避免前端重复按存储类型判断产生漂移
  if (item.variants?.thumb) return item.variants.thumb;
  const base = fileUrl(item);
  if (!base || !isImageFile(item) || item.mimeType === 'image/gif') {
    return base;
  }
  // 登记原宽不大于请求宽时免派生：cfbed 不放大但会重编码，无缩小收益只会膨胀
  if (item.width != null && item.width <= width) {
    return base;
  }
  const separator = base.includes('?') ? '&' : '?';
  if (item.thirdPartyName === CFBED) {
    return `${base}${separator}width=${width}&${CFBED_FALLBACK}`;
  }
  if (item.thirdPartyName === QINIU) {
    return `${base}${separator}imageView2/2/w/${width}/q/75`;
  }
  return base;
};

/** 1-本地 3-七牛云 7-cfbed 图床，其余按未知处理 */
export const storageLabel = (thirdPartyName?: number): string =>
  thirdPartyName === 3 ? '七牛云' : thirdPartyName === 7 ? 'cfbed 图床' : thirdPartyName === 1 ? '服务器' : '-';

/**
 * 原始图片 URL 的派生缩略图（在线变换，零额外存储）。
 *
 * 仅对本站访问域名下的图片生效；gif、外链、内联图与未知类型一律原样返回。
 * cfbed 读端点统一挂在 {@code /file/} 下，用参数式 {@code ?width=&fit=}；
 * 历史七牛直链无 {@code /file/}，仍用后缀式 {@code imageView2}。
 */
export const deriveImage = (url: string | undefined, width: number): string => {
  if (!url) return url ?? '';
  const lower = url.toLowerCase();
  if (!lower.startsWith('http') || lower.includes('.gif')) return url;
  const cdnHost = (APP_CONSTANTS.qiniuDownload || '').replace(/^https?:\/\//, '');
  if (!cdnHost || !lower.replace(/^https?:\/\//, '').startsWith(cdnHost)) return url;
  if (!/\.(png|jpe?g|webp|bmp)(\?|#|$)/.test(lower)) return url;
  const separator = url.includes('?') ? '&' : '?';
  if (lower.includes('/file/')) {
    return `${url}${separator}width=${width}&${CFBED_FALLBACK}`;
  }
  return `${url}${separator}imageView2/2/w/${width}/q/75`;
};

export const sceneLabel = (scene?: string): string =>
  FILE_SCENES.find(item => item.value === scene)?.label ?? (scene || '未知场景');

/** 业务类型：与后端 BizTypeEnum 对齐（1文章 2说说 3评论 4相册 5视频 6音乐 7分类 8标签 9留言） */
const BIZ_TYPE_LABELS: Record<number, string> = {
  1: '文章',
  2: '说说',
  3: '评论',
  4: '相册',
  5: '视频',
  6: '音乐',
  7: '分类',
  8: '标签',
  9: '留言'
};

/** 引用记录业务类型中文标签；未知类型回退为「类型N」，缺失为 '-' */
export const bizTypeLabel = (bizType?: number): string =>
  bizType == null ? '-' : (BIZ_TYPE_LABELS[bizType] ?? `类型${bizType}`);

/** 封面引用回填动作中文标签；未知动作原样返回，缺失为 '-' */
const COVER_BACKFILL_ACTION_LABELS: Record<string, string> = {
  'bound': '已绑定',
  'would-bind': '待绑定',
  'already-bound': '已存在',
  'unresolved': '未登记'
};

export const coverBackfillActionLabel = (action?: string): string =>
  action == null ? '-' : (COVER_BACKFILL_ACTION_LABELS[action] ?? action);
