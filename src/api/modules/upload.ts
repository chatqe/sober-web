/**
 * 文件上传模块
 *
 * @author Joy
 * @since 2026-01-03 17:07
 */

import request from '@/utils/request';
import type { SessionScope, SessionSnapshot } from '@/auth/types';
import { CanceledError } from 'axios';
import { useAuthStore } from '@/stores/modules/auth';
import { ElMessage } from 'element-plus';
import { compressImage } from '@/utils/image/compressImage';
import type { FileCreateReqVO } from '@/types/modules/fileCreateReqVO';
import type { FileRespVO } from '@/types/modules/fileRespVO';
import type { FileConfigVO } from '@/types/modules/fileConfigVO';
import type {
  QiniuTokenResponse,
  UploadOptions,
  UploadResponse
} from '../types';


/**
 * 上传模块API
 * 提供文件上传相关的功能
 */

/**
 * 获取七牛云上传token
 * @param {string} key - 文件key
 * @param {SessionScope} scope - 当前上传使用的会话域
 * @returns {Promise<QiniuTokenResponse>} - 返回上传token
 */
export const getUpToken = async (key: string, scope: SessionScope): Promise<QiniuTokenResponse> => {
    const res = await request.get<QiniuTokenResponse>('/qiniu/getUpToken', {key}, { authScope: scope });
    return res.data;
};

/** 服务端下发的上传凭证：存储 Key 只能来自这里 */
export interface UploadToken {
    storeType: string;
    token?: string | null;
    key: string;
    uploadUrl?: string;
    downloadUrl?: string;
    fsizeLimit?: number;
    mimeLimit?: string;
    insertOnly?: number;
    hashAlgo?: string;
    expiresAt?: number;
}

/**
 * 申请上传凭证：场景校验、Key 生成与大小/类型限制都由服务端把关
 * @param {object} payload - 文件元数据
 * @param {SessionScope} scope - 当前上传使用的会话域
 */
export const getUploadToken = async (
    payload: { scene: string; originalName: string; mimeType: string; fileSize: number },
    scope: SessionScope
): Promise<UploadToken> => {
    const res = await request.post<UploadToken>('/file/uploadToken', payload, { authScope: scope });
    return res.data;
};

/** 统一读取字节：旧浏览器/测试环境没有 Blob.arrayBuffer 时回退 FileReader */
const readBytes = (file: Blob): Promise<ArrayBuffer> => {
    if (typeof file.arrayBuffer === 'function') return file.arrayBuffer();
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as ArrayBuffer);
        reader.onerror = () => reject(reader.error);
        reader.readAsArrayBuffer(file);
    });
};

/** 浏览器内计算 SHA-256；非安全上下文没有 crypto.subtle 时返回 undefined，由服务端容忍 */
export const sha256Hex = async (file: File): Promise<string | undefined> => {
    const subtle = globalThis.crypto?.subtle;
    if (!subtle) return undefined;
    const digest = await subtle.digest('SHA-256', await readBytes(file));
    return Array.from(new Uint8Array(digest)).map(byte => byte.toString(16).padStart(2, '0')).join('');
};

/**
 * 上传文件到本地存储
 * @param {FormData} formData - 表单数据
 * @param {SessionScope} scope - 当前上传使用的会话域
 * @param {UploadOptions} options - 上传选项
 * @returns {Promise<UploadResponse>} - 返回上传结果
 */
export const uploadFile = async (formData: FormData, scope: SessionScope, options: UploadOptions = {}): Promise<UploadResponse> => {
    const auth = useAuthStore();
    auth.readStorage(scope);
    if (scope !== 'admin' || !auth.adminIsOwner) throw new Error('本地上传仅支持已验证的站长后台会话');
    const res = await request.upload<UploadResponse>('/file/admin/upload', formData, { authScope: scope }, options);
    return res.data;
};

/**
 * 登记文件元数据
 * @param {FileRegisterPayload} file - 使用实体同名字段的文件信息
 * @param {SessionScope} scope - 当前上传使用的会话域
 * @returns {Promise<FileRespVO>} - 返回登记结果
 */
export const saveFile = async (file: FileRegisterPayload, scope: SessionScope): Promise<FileRespVO> => {
    const auth = useAuthStore();
    auth.readStorage(scope);
    if (scope === 'admin') {
        // 元数据登记放开到后台可管理身份（BOSS/ADMIN），与后端 @LoginCheck(value = 1) 对齐；
        // 若仍限定站长，管理员上传的封面字节虽已落七牛，却会被前端拦下不登记 → 列表里看不到。
        if (!auth.adminCanManage) throw new Error('文件登记仅支持已验证的后台会话');
        const res = await request.post<FileRespVO>('/file/admin/save', file, { authScope: 'admin' });
        return res.data;
    }
    // C 端走统一登记端点，拥有者由后端按会话强制写入。
    const res = await request.post<FileRespVO>('/file/register', file, { authScope: scope });
    return res.data;
};

/**
 * cfbed 后端代理上传：只把文件与场景元数据发到 /file/proxyUpload。
 *
 * 认证码（authCode）/ API Token 与 file_info 登记全部在服务端完成，
 * 前端不请求七牛 uptoken、绝不直连图床主机。返回体为已登记的 FileRespVO，
 * 访问地址由服务端回传的 cdnDomain + storagePath 拼成。
 */
export const proxyUpload = async (
    data: FormData, scope: SessionScope, options: UploadOptions = {}
): Promise<{ url: string; fileId?: string }> => {
    const auth = useAuthStore();
    auth.readStorage(scope);
    const res = await request.upload<FileRespVO>('/file/proxyUpload', data, { authScope: scope }, options);
    const file = res.data;
    const cdn = (file.cdnDomain || '').replace(/\/+$/, '');
    const path = (file.storagePath || '').replace(/^\/+/, '');
    const url = cdn ? `${cdn}/${path}` : (file.storagePath || '');
    return { url, fileId: file.id };
};

/**
 * 文件登记入参：直接使用生成层 FileCreateReqVO。
 *
 * 后端 /file/register 已存在（后台与 C 端共用，拥有者取自会话），
 * 且 FileBaseVO 已含 scene/fileHash/width/height，无需再额外扩展字段。
 * 保留别名只为语义清晰：登记与上传凭证入参是两回事。
 */
export type FileRegisterPayload = FileCreateReqVO;

/** 业务场景(scene)由调用方直接给定，与后端 FileSceneEnum 取值一致；不再做前缀→场景映射，避免失配落 unknown。 */

export interface MediaUploadResult { url: string; fileId?: string; snapshot: SessionSnapshot; registered: boolean }

export async function getUploadConfig(): Promise<FileConfigVO> {
    return (await request.get<FileConfigVO>('/file/config', {}, { authScope: 'anonymous' })).data;
}

/** 上传链始终绑定发起时的身份，异步步骤之间不允许切换账号。 */
export async function uploadMedia(file: File, scope: SessionScope, scene: string,
    storeType: string, qiniuUrl: string, qiniuDownload: string,
    options: UploadOptions = {}): Promise<MediaUploadResult> {
    const auth = useAuthStore();
    const snapshot = auth.snapshot(scope);
    const session = auth.state(scope);
    if (session.status !== 'verified') throw new Error('请先登录并验证当前身份');
    const check = () => {
        if (!auth.matches(snapshot)) throw new CanceledError('上传期间会话已变更');
    };
    // 本地存储只开放给已验证的站长后台会话，必须在申请凭证前拦截。
    if (storeType === 'local' && (scope !== 'admin' || !auth.adminIsOwner)) {
        throw new Error('本地上传仅支持已验证的站长后台会话');
    }

    // 上传前压缩：只对图片生效，失败/无收益时保留原文件
    const compressed = await compressImage(file);
    check();
    if (compressed.compressed) {
        options.onCompressed?.({ originalSize: compressed.originalSize, size: compressed.size });
    }
    const payload = compressed.file;

    const mimeType = payload.type || 'application/octet-stream';
    // 允许调用方自定义落库文件名（用于列表展示与搜索）；未给后缀时补回原扩展名，避免生成无扩展对象
    const customName = options.fileName?.trim();
    let displayName = payload.name;
    if (customName) {
        const originalExt = payload.name.includes('.') ? payload.name.split('.').pop() : '';
        displayName = originalExt && !customName.includes('.') ? `${customName}.${originalExt}` : customName;
    }
    // cfbed：后端代理上传，不发七牛 uptoken、不直连图床；scene 白名单/大小/摘要与 file_info 登记都由服务端把关
    if (storeType === 'cfbed') {
        const data = new FormData();
        data.append('file', payload);
        data.append('scene', scene);
        data.append('originalName', displayName);
        data.append('mimeType', mimeType);
        data.append('fileSize', String(payload.size));
        const { url, fileId } = await proxyUpload(data, scope, options);
        check();
        return { url, fileId, snapshot, registered: true };
    }
    const credential = await getUploadToken({
        scene,
        originalName: displayName,
        mimeType,
        fileSize: payload.size
    }, scope);
    check();
    const key = credential.key;
    if (!key) throw new Error('上传凭证未返回存储路径');
    // 摘要必须针对实际上传的字节，否则与对象内容不一致
    const fileHash = await sha256Hex(payload);
    check();

    let url: string;
    let fileId: string | undefined;
    // 是否已成功登记到媒体库：本地存储不落 file_info，七牛登记失败时保持 false，供调用方如实反馈
    let registered = false;
    if (storeType === 'local') {
        const data = new FormData();
        // 服务端 Key 已含文件名，这里拆成目录与文件名，保证落盘路径与凭证一致。
        const nameAt = key.lastIndexOf('/') + 1;
        data.append('file', payload);
        data.append('key', key);
        data.append('originalName', key.slice(nameAt));
        data.append('relativePath', key.slice(0, nameAt));
        data.append('type', scene);
        data.append('storeType', storeType);
        url = await uploadFile(data, scope, options);
    } else if (storeType === 'qiniu') {
        if (!credential.token) throw new Error('上传凭证未返回 token');
        // 上传域名跟着 bucket 所在区域变，写死会触发“incorrect region”；以凭证下发的为准，前端常量只兜底
        const uploadHost = (credential.uploadUrl || qiniuUrl || '').replace(/\/+$/, '');
        if (!uploadHost) throw new Error('上传凭证未返回上传地址');
        const data = new FormData();
        data.append('file', payload);
        data.append('key', key);
        data.append('token', credential.token);
        const result = await request.uploadQiniu<{ key: string }>(uploadHost, data);
        check();
        const storedKey = result?.key || key;
        const cdnDomain = (qiniuDownload || credential.downloadUrl || '').replace(/\/+$/, '');
        url = cdnDomain ? `${cdnDomain}/${storedKey.replace(/^\/+/, '')}` : storedKey;
        // 每次成功上传都登记元数据：后台直接写 admin，C 端走 /file/register。
        try {
            const saved = await saveFile({ originalName: displayName, storagePath: storedKey,
                fileSize: payload.size, mimeType, thirdPartyName: 3,
                cdnDomain: cdnDomain ? `${cdnDomain}/` : '', scene,
                ...(fileHash ? { fileHash } : {}) }, scope);
            fileId = saved?.id;
            registered = true;
        } catch (error) {
            check();
            ElMessage.warning('文件已上传，但资源登记失败');
        }
    } else {
        throw new Error('未配置可用的上传方式');
    }
    check();
    return { url, fileId, snapshot, registered };
}

export default {
    uploadMedia,
    getUpToken,
    getUploadToken,
    uploadFile,
    saveFile,
    proxyUpload
};
