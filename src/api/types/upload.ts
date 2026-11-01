/**
 * 文件上传模块类型定义
 *
 * @author Joy
 * @since 2026-01-03 17:07
 */

// 七牛云上传token请求参数
export interface QiniuTokenParams {
  key: string;
  [key: string]: any;
}

// 七牛云上传token响应数据
export type QiniuTokenResponse = string;

// 上传前压缩结果
interface CompressionInfo {
  originalSize: number;
  size: number;
}

// 上传选项接口
export interface UploadOptions {
  onProgress?: (progressEvent: any) => void;
  /** 上传前压缩成功后的回调，用于展示压缩前后体积。 */
  onCompressed?: (info: CompressionInfo) => void;
  /** 自定义落库文件名（不含路径）；留空则用原始文件名。扩展名缺省时由上传链补回。 */
  fileName?: string;
  [key: string]: any;
}

// 资源上传响应
export type UploadResponse = string;
