/**
 * 家庭信息（表白墙）模块
 *
 * 后端已在 Family 模块重构中移除 /family/* 系列端点，改为：
 * - 公开端：FamilyWebController  /api/families/list、/api/families/{id}
 * - 登录端：AdminFamilyController /admin/families/*（前台本人申请，后台审核）
 *
 * @author sjq
 * @since 2025-10-29 19:30
 */
import { handleResponse } from '../client/responseHandler';
import { getFamily as getFamilyGenerated } from '../generated/family';
import { getAdminFamily as getAdminFamilyGenerated } from '../generated/admin-family';
import { useAuthStore } from '@/stores/modules/auth';
import type { FamilySaveReqDTO } from '@/types/modules/familySaveReqDTO';
import type { SessionScope } from '@/auth/types';
import type { RPageResultFamilyListVO } from '@/types/modules/rPageResultFamilyListVO';
import type { FamilyBase, FamilyDeleteParams } from '../types';

const publicFamilyApi = getFamilyGenerated();
const adminFamilyApi = getAdminFamilyGenerated();

/**
 * 公开列表：只返回启用中的卡片
 * @param {number} size - 返回条数
 */
export async function listRandomFamily(size: number = 11): Promise<FamilyBase[]> {
  const list = await publicFamilyApi.list9({size}, { authScope: 'anonymous' });
  if (!Array.isArray(list)) throw new Error('表白墙数据不完整');
  return list;
}

/**
 * 公开详情：仅启用中的卡片，字段较管理端详情少（无头像、倒计时）
 * @param {string} id - 卡片 ID
 */
export async function getPublicFamily(id: string): Promise<FamilyBase> {
  return publicFamilyApi.getDetail1(id, { authScope: 'anonymous' });
}

/**
 * 本人申请或管理端分页查询（按会话范围返回）
 * Orval 生成的 PageList2Params 把参数包成了 { query: {...} }，后端按扁平参数绑定，故此处手写传参
 * @param params.pageNum 页码
 * @param params.pageSize 每页条数
 * @param params.status 启用状态：1-启用 0-禁用，不传为全部
 */
export async function listFamily(
  params: {pageNum?: number; pageSize?: number; status?: number | null},
    scope: SessionScope
) {
  const query: Record<string, number> = {
    pageNum: params.pageNum ?? 1,
    pageSize: params.pageSize ?? 10
  };
  if (params.status !== null && params.status !== undefined) {
    query.status = params.status;
  }
  const data = await handleResponse<RPageResultFamilyListVO>({
    url: '/admin/families/page',
    method: 'GET',
    params: query,
    authScope: scope
  });
  if (!Array.isArray(data?.list) || typeof data.total !== 'number') throw new Error('申请列表数据不完整');
  return data;
}

/**
 * 管理端详情：返回封面、倒计时等完整字段
 * @param {string} id - 卡片 ID
 */
export async function getFamilyDetail(id: string, scope: SessionScope): Promise<FamilyBase> {
  return adminFamilyApi.getDetail3(id, { authScope: scope });
}

/** WEB 的列表只包含本人记录。即使旧服务返回全站列表，也不拿其他人的资料回填。 */
export async function getMyFamily(): Promise<FamilyBase | null> {
  const auth = useAuthStore();
  const applicant = auth.web.status === 'verified' ? auth.web.session?.user.id : undefined;
  if (!applicant) throw new Error('请先登录');
  const page = await listFamily({ pageNum: 1, pageSize: 1 }, 'web');
  const mine = page.list?.[0];
  if (mine && mine.userId !== applicant) throw new Error('未读取到本人的申请');
  return mine ?? null;
}

/** 未发布时保留空状态，不从随机访客卡片里选择站长。 */
export async function getAdminFamily(): Promise<FamilyBase | null> {
  const rows = await publicFamilyApi.list9({ size: 1, ownerOnly: true }, { authScope: 'anonymous' });
  if (!Array.isArray(rows)) throw new Error('站长卡片数据不完整');
  return rows[0] ?? null;
}

/**
 * 保存家庭信息：后端按当前登录用户 upsert，传 id 时为更新
 * @param {FamilySaveReqDTO} family - 家庭信息对象
 */
export async function saveFamily(family: FamilySaveReqDTO, scope: SessionScope): Promise<any> {
  return adminFamilyApi.save5(family, { authScope: scope });
}

/**
 * 删除家庭信息
 * @param {FamilyDeleteParams} param - 包含 id 的删除参数
 */
export async function deleteFamily(param: FamilyDeleteParams, scope: SessionScope): Promise<any> {
  return adminFamilyApi.delete5(param.id, { authScope: scope });
}

/**
 * 切换启用状态：后端是 toggle 语义，入参中的 flag 仅用于兼容旧调用
 * @param params.id 卡片 ID
 */
export async function changeLoveStatus(params: {id: string, flag?: boolean}, scope: SessionScope): Promise<any> {
  return adminFamilyApi.toggleStatus(params.id, { authScope: scope });
}
