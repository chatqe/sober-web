/**
 * 用户模块
 *
 * @author Joy
 * @since 2026-01-03 17:08
 */

import request from '@/utils/request';
import { registerSession } from '@/auth/sessionActions';
import { useAuthStore } from '@/stores/modules/auth';
import type { SessionScope } from '@/auth/types';
import type { AdminUserCreateParams, AdminUserUpdateParams } from '@/api/types/user';
import type {
  RegisterParams,
  UserListParams,
  UserListResponse,
  UserDetail,
  UserBase,
  ResetPasswordParams
} from '../types';
import type { BaseReqVO } from '@/types/modules/baseReqVO';
import type { ChangeUserTypeParams } from '@/types/modules/changeUserTypeParams';
import type { ChangeUserStatus1Params } from '@/types/modules/changeUserStatus1Params';
import type { ChangeUserAdmireParams } from '@/types/modules/changeUserAdmireParams';

// 安全事件只清理发起前已知属于目标用户的会话，不能清掉期间的新登录。
// userId 是用户主键（后端 Long → 全链路 string），与 session.user.id 直接等值比较，不得转数字
async function withUserRevocation<T>(userId: string | undefined, send: () => Promise<T>,
    shouldRevoke: (result: T) => boolean = () => true): Promise<T> {
    const store = useAuthStore();
    const snapshots = (['web', 'admin'] as SessionScope[]).map(scope => store.snapshot(scope))
        .filter(snapshot => userId && store.state(snapshot.scope).session?.user.id === userId);
    const result = await send();
    if (shouldRevoke(result)) {
        for (const snapshot of snapshots) store.clear(snapshot.scope, snapshot);
    }
    return result;
}

// 注册用户
export const register = (params: RegisterParams) => registerSession(params);

// 获取用户列表（管理后台）
export const getUserList = async (params: UserListParams = {}): Promise<UserListResponse> => {
    const res = await request.post<UserListResponse>('/admin/user/list', params, { authScope: 'admin' });
    return res.data;
};

// 获取用户详情（按用户名）
export const getUserDetail = async (username: string): Promise<UserDetail> => {
    const res = await request.get<UserDetail>('/user/getUserByUsername', {username}, { authScope: 'web' });
    return res.data;
};

// 根据邮箱重置密码
export const resetPwdForFgtPwd = async (userData: ResetPasswordParams): Promise<void> => {
    await request.post('/user/resetPwdForFgtPwd', userData, { authScope: 'anonymous' }, false);
};

// 更新用户信息
export const updateUser = async (userData: UserBase): Promise<UserDetail> => {
    const res = await request.post<UserDetail>('/user/updateUserInfo', userData, { authScope: 'web' });
    return res.data;
};

// 管理后台：分页查询用户列表
export const listUsers = async (params: BaseReqVO): Promise<any> => {
    const res = await request.post<any>('/admin/user/page', params, { authScope: 'admin' });
    return res.data;
};

// 管理后台：新增用户（Boss 可新增全部类型，Admin 不可新增 Boss，后端双重校验）。返回新用户 ID。
export const addAdminUser = async (params: AdminUserCreateParams): Promise<string> => {
    const res = await request.post<string>('/admin/user/add', params, { authScope: 'admin' });
    return res.data;
};

// 管理后台：统一编辑，是否吊销会话以后端返回的真实变更结果为准。
export const updateAdminUser = async (params: AdminUserUpdateParams): Promise<boolean> => {
    const store = useAuthStore();
    const snapshots = (['web', 'admin'] as SessionScope[]).map(scope => store.snapshot(scope));
    const res = await withUserRevocation(params.id, () =>
        request.post<boolean>('/admin/user/update', params, { authScope: 'admin' }), result => result.data === true);
    if (!res.data) {
        for (const snapshot of snapshots) {
            if (store.matches(snapshot)) store.updateProfile(snapshot.scope, params);
        }
    }
    return res.data;
};

// 管理后台：逻辑删除用户，清理本地属于该用户的会话。
export const deleteAdminUser = async (userId: string): Promise<void> => {
    await withUserRevocation(userId, () =>
        request.delete(`/admin/user/${encodeURIComponent(userId)}`, {}, { authScope: 'admin' }));
};

// 管理后台：修改用户类型
export const changeUserType = async (params: ChangeUserTypeParams): Promise<any> => {
    const res = await withUserRevocation(params.userId, () =>
        request.get<any>('/admin/user/changeUserType', params, { authScope: 'admin' }));
    return res.data;
};

// 管理后台：修改用户状态
export const changeUserStatus = async (params: ChangeUserStatus1Params): Promise<any> => {
    const res = await withUserRevocation(params.userId, () =>
        request.get<any>('/admin/user/changeUserStatus', params, { authScope: 'admin' }));
    return res.data;
};

// 管理后台：修改用户赞赏信息
export const changeUserAdmire = async (params: ChangeUserAdmireParams): Promise<any> => {
    const res = await request.get<any>('/admin/user/changeUserAdmire', params, { authScope: 'admin' });
    return res.data;
};

// 订阅/取消订阅专栏
// 注意：后端 UserService.subscribe(labelId) 已无任何调用方（死代码），本函数实际打到
// /behavior/subscribe，而后该端点接受的是 BehDTO{bizId,bizType}，与这里的 {labelId,flag} 不匹配；
// 全站无调用点，属存量不一致，保留仅为历史 API 兼容，新代码请用 behaviorApi.subscribe
export const subscribe = async (params: { labelId: string; flag: boolean }): Promise<any> => {
    const res = await request.post<any>('/behavior/subscribe', params, { authScope: 'web' });
    return res.data;
};

// 更新用户信息
export const updateUserInfo = async (userData: UserBase): Promise<UserDetail> => {
    const res = await request.post<UserDetail>('/user/updateUserInfo', userData, { authScope: 'web' });
    return res.data;
};

// 更新安全信息（手机号/邮箱/密码）
export const updateSecretInfo = async (params: any, _flag?: boolean, _code?: boolean): Promise<any> => {
    const store = useAuthStore();
    store.readStorage('web');
    const userId = Number(params.flag) === 3 ? store.web.session?.user.id : undefined;
    const res = await withUserRevocation(userId, () =>
        request.post('/user/updateSecretInfo', params, { authScope: 'web' }, false));
    return res.data;
};

// 忘记密码重置密码
export const updateForForgetPassword = async (params: any, _flag?: boolean, _code?: boolean): Promise<any> => {
    const res = await request.post('/user/updateForForgetPassword', params, { authScope: 'anonymous' }, false);
    return res.data;
};

// 获取验证码
export const getCode = async (url: string, params: any): Promise<void> => {
    await request.get(url, params, { authScope: 'web' });
};
