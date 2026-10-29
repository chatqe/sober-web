/**
 * 文件展示工具：体积、时间、访问地址与场景标签
 *
 * @author Joy
 * @since 2026-10-26
 */
import type { FileItem } from '@/api/types';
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
 * 七牛图片复用后端的 imageView2 在线变换（零额外存储），其余场景直接回原图；
 * 调用方需对加载失败做降级，避免七牛未启用时裂图。
 */
export const thumbUrl = (item: FileItem, width = 480): string => {
  const base = fileUrl(item);
  if (!base || item.thirdPartyName !== 3 || !isImageFile(item) || item.mimeType === 'image/gif') {
    return base;
  }
  return `${base}${base.includes('?') ? '&' : '?'}imageView2/2/w/${width}/q/75`;
};

/** 1-本地 3-七牛云，其余按未知处理 */
export const storageLabel = (thirdPartyName?: number): string =>
  thirdPartyName === 3 ? '七牛云' : thirdPartyName === 1 ? '服务器' : '-';

/**
 * 原始图片 URL 的派生缩略图（七牛 imageView2 在线变换，零额外存储）。
 *
 * 仅对本站七牛域名下的图片生效；gif、外链、内联图与未知类型一律原样返回，
 * 供头像等按展示尺寸（建议 2x 物理像素）取对应小图，避免直连原图浪费带宽。
 */
export const deriveImage = (url: string | undefined, width: number): string => {
  if (!url) return url ?? '';
  const lower = url.toLowerCase();
  if (!lower.startsWith('http') || lower.includes('.gif')) return url;
  const cdnHost = (APP_CONSTANTS.qiniuDownload || '').replace(/^https?:\/\//, '');
  if (!cdnHost || !lower.replace(/^https?:\/\//, '').startsWith(cdnHost)) return url;
  if (!/\.(png|jpe?g|webp|bmp)(\?|#|$)/.test(lower)) return url;
  return `${url}${url.includes('?') ? '&' : '?'}imageView2/2/w/${width}/q/75`;
};

export const sceneLabel = (scene?: string): string =>
  FILE_SCENES.find(item => item.value === scene)?.label ?? (scene || '未知场景');
