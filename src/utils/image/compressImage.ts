/**
 * 上传前图片压缩
 *
 * 长边限制 + WebP 优先（支持透明通道），内核不支持时回退 JPEG；
 * 任何一步失败都返回原文件，上传链不受影响。
 */

export interface CompressOptions {
  /** 长边上限，默认 2560。 */
  maxEdge?: number;
  /** 编码质量 0.1–1，默认 0.85。 */
  quality?: number;
  /** 小于该体积直接跳过，默认 200KB。 */
  minBytes?: number;
  /** 指定输出 MIME，默认自动选择。 */
  type?: string;
}

export type CompressReason = 'skip-type' | 'skip-size' | 'unsupported' | 'failed' | 'no-gain';

export interface CompressedImage {
  /** 应上传的文件：压缩成功为新 File，否则就是原文件。 */
  file: File;
  compressed: boolean;
  reason?: CompressReason;
  originalSize: number;
  size: number;
  width?: number;
  height?: number;
}

const COMPRESSIBLE = /^image\/(jpeg|png|webp|bmp)$/i;
const COMPRESSIBLE_EXT = /\.(jpe?g|png|webp|bmp)$/i;
const ANIMATED = /^image\/(gif|svg\+xml)$/i;

const EXT_BY_TYPE: Record<string, string> = {
  'image/webp': 'webp',
  'image/jpeg': 'jpg',
  'image/png': 'png'
};

/** 默认输出 WebP：体积小且支持透明通道。 */
const targetType = (preferred?: string): string => preferred ?? 'image/webp';

const sourceTypeOf = (file: File): string => {
  if (file.type) return file.type;
  if (/\.png$/i.test(file.name)) return 'image/png';
  if (/\.webp$/i.test(file.name)) return 'image/webp';
  if (/\.bmp$/i.test(file.name)) return 'image/bmp';
  return 'image/jpeg';
};

const canvasAvailable = (): boolean =>
  typeof OffscreenCanvas !== 'undefined' || typeof document !== 'undefined';

const rename = (original: File, blob: Blob): File => {
  const ext = EXT_BY_TYPE[blob.type] ?? 'bin';
  const base = original.name.replace(/\.[^./\\]+$/, '');
  return new File([blob], `${base}.${ext}`, {
    type: blob.type || original.type,
    lastModified: original.lastModified
  });
};

/** 优先 OffscreenCanvas，旧内核回退 DOM canvas。 */
const draw = async (
  bitmap: ImageBitmap,
  width: number,
  height: number,
  quality: number,
  type: string
): Promise<Blob | null> => {
  if (typeof OffscreenCanvas !== 'undefined') {
    const canvas = new OffscreenCanvas(width, height);
    const context = canvas.getContext('2d');
    if (context) {
      context.imageSmoothingQuality = 'high';
      context.drawImage(bitmap, 0, 0, width, height);
      return canvas.convertToBlob({ type, quality });
    }
  }
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) return null;
  context.imageSmoothingQuality = 'high';
  context.drawImage(bitmap, 0, 0, width, height);
  return new Promise(resolve => canvas.toBlob(blob => resolve(blob), type, quality));
};

/**
 * 压缩图片；不可压缩或失败时原样返回，调用方无需 try/catch。
 */
export const compressImage = async (file: File, options: CompressOptions = {}): Promise<CompressedImage> => {
  const maxEdge = options.maxEdge ?? 2560;
  const quality = Math.min(1, Math.max(0.1, options.quality ?? 0.85));
  const minBytes = options.minBytes ?? 200 * 1024;
  const passthrough = (reason: CompressReason): CompressedImage => ({
    file,
    compressed: false,
    reason,
    originalSize: file.size,
    size: file.size
  });

  if (!file) return passthrough('skip-type');
  const sourceType = sourceTypeOf(file);
  if (ANIMATED.test(sourceType)) return passthrough('skip-type');
  if (!COMPRESSIBLE.test(sourceType) && !(!file.type && COMPRESSIBLE_EXT.test(file.name))) {
    return passthrough('skip-type');
  }
  if (file.size < minBytes) return passthrough('skip-size');
  if (typeof createImageBitmap !== 'function' || !canvasAvailable()) return passthrough('unsupported');

  let bitmap: ImageBitmap | undefined;
  try {
    // from-image 让内核按 EXIF 方向解码，避免压缩后照片倒置
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' } as ImageBitmapOptions);
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const preferred = targetType(options.type);
    let blob = await draw(bitmap, width, height, quality, preferred);
    if (blob && blob.type !== preferred) {
      // 内核不支持目标编码：PNG 保持无损，其余退回 JPEG
      blob = await draw(bitmap, width, height, quality, sourceType === 'image/png' ? 'image/png' : 'image/jpeg');
    }
    if (!blob || blob.size === 0) return { ...passthrough('failed'), width, height };
    if (blob.size >= file.size * 0.95) return { ...passthrough('no-gain'), width, height };
    return {
      file: rename(file, blob),
      compressed: true,
      originalSize: file.size,
      size: blob.size,
      width,
      height
    };
  } catch {
    return passthrough('failed');
  } finally {
    bitmap?.close?.();
  }
};

export default compressImage;
