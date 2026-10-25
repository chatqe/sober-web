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
import type { FileCreateReqVO } from '@/types/modules/fileCreateReqVO';
import type { FileRespVO } from '@/types/modules/fileRespVO';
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
 * 保存资源信息
 * @param {FileCreateReqVO} resource - 使用实体同名字段的资源信息
 * @param {SessionScope} scope - 当前上传使用的会话域
 * @returns {Promise<FileRespVO>} - 返回保存结果
 */
export const saveResource = async (resource: FileCreateReqVO, scope: SessionScope): Promise<FileRespVO> => {
    const auth = useAuthStore();
    auth.readStorage(scope);
    if (scope === 'admin') {
        if (!auth.adminIsOwner) throw new Error('资源登记仅支持已验证的站长后台会话');
        const res = await request.post<FileRespVO>('/file/admin/save', resource, { authScope: 'admin' });
        return res.data;
    }
    // C 端走统一登记端点，拥有者由后端按会话强制写入。
    const res = await request.post<FileRespVO>('/file/register', resource, { authScope: scope });
    return res.data;
};

/** 前端上传前缀 → 后端业务场景，避免把 articlePicture/graffiti 直接当 scene 落库。 */
const SCENE_BY_PREFIX: Record<string, string> = {
    avatar: 'avatar',
    graffiti: 'comment',
    comment: 'comment',
    moment: 'moment',
    cover: 'article-cover',
    articlePicture: 'article-content'
};

const sceneOf = (prefix: string): string => SCENE_BY_PREFIX[prefix] ?? 'unknown';

export interface MediaUploadResult { url: string; snapshot: SessionSnapshot }

/** 上传链始终绑定发起时的身份，异步步骤之间不允许切换账号。 */
export async function uploadMedia(file: File, scope: SessionScope, prefix: string,
    storeType: string, qiniuUrl: string, qiniuDownload: string,
    options: UploadOptions = {}): Promise<MediaUploadResult> {
    const auth = useAuthStore();
    const snapshot = auth.snapshot(scope);
    const session = auth.state(scope);
    if (session.status !== 'verified') throw new Error('请先登录并验证当前身份');
    const user = session.session!.user;
    const check = () => {
        if (!auth.matches(snapshot)) throw new CanceledError('上传期间会话已变更');
    };
    const suffix = file.name.includes('.') ? file.name.slice(file.name.lastIndexOf('.')) : '';
    const key = `${prefix}/${user.username.replace(/[^a-zA-Z]/g, '')}${user.id}${Date.now()}${Math.floor(Math.random() * 1000)}${suffix}`;
    const data = new FormData();
    data.append('file', file);
    data.append('key', key);
    let url: string;
    if (storeType === 'local') {
        data.append('originalName', file.name);
        data.append('relativePath', key);
        data.append('type', prefix);
        data.append('storeType', storeType);
        url = await uploadFile(data, scope, options);
    } else if (storeType === 'qiniu') {
        const token = await getUpToken(key, scope);
        check();
        data.append('token', token);
        const result = await request.uploadQiniu<{ key: string }>(qiniuUrl, data);
        check();
        if (!result?.key) throw new Error('上传服务未返回文件路径');
        const cdnDomain = qiniuDownload ? qiniuDownload.replace(/\/+$/, '') + '/' : '';
        url = cdnDomain + result.key.replace(/^\/+/, '');
        // 每次成功上传都登记元数据：后台直接写 admin，C 端走 /file/register。
        try {
            await saveResource({ originalName: file.name, storagePath: result.key,
                fileSize: file.size, mimeType: file.type || 'application/octet-stream',
                thirdPartyName: 3, cdnDomain, scene: sceneOf(prefix) }, scope);
        } catch (error) {
            check();
            ElMessage.warning('文件已上传，但资源登记失败');
        }
    } else {
        throw new Error('未配置可用的上传方式');
    }
    check();
    return { url, snapshot };
}

export default {
    uploadMedia,
    getUpToken,
    uploadFile,
    saveResource
};
