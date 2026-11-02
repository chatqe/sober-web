/**
 * 表情包（emoji）模块
 *
 * 复刻 ragnote「后端下发表情包清单 + CDN 存图 + 前端懒加载面板」的模式：
 * 公开接口返回启用中的表情包分组（IMAGE 包用 CDN 图片、EMOJI 包为 Unicode 字符），
 * 管理端可增删启停。前端对响应解包遵循 Path A 约定（request 已剥 axios 层，取 res.data 为业务负载）。
 *
 * @author sjq
 * @since 2026-11-02
 */
import request from '@/utils/request';

/** 表情条目：IMAGE 包用 imageUrl；EMOJI（Unicode）包用 value（直接可插入的字符） */
export interface EmojiItem {
  id: number;
  name: string;
  code: string;
  imageUrl?: string;
  value?: string;
}

/** 表情包：type 为 IMAGE（图片贴纸）或 EMOJI（Unicode 字符集） */
export interface EmojiPackage {
  id: number;
  name: string;
  type: 'IMAGE' | 'EMOJI';
  code: string;
  coverUrl?: string;
  items: EmojiItem[];
}

/** 后端 /emoji/public/enabled 负载 */
export interface EmojiEnabledData {
  version: string;
  packages: EmojiPackage[];
}

/**
 * 获取启用中的表情包清单（匿名可访问，前端带版本缓存）
 */
export const getEnabledEmoji = async (): Promise<EmojiEnabledData> => {
  const res = await request.get<EmojiEnabledData>('/emoji/public/enabled', {}, { authScope: 'anonymous' });
  return res.data;
};

/* ==================== 管理端（后台 CRUD，authScope=admin） ==================== */
// ID 全链路字符串：EmojiPackageVO/EmojiItemVO 的 id 在后端是 Long，经全局 JacksonConfig 下发为字符串；
// 请求方向 @RequestParam Long 可直接接收字符串，故此处一律以 string 建模，禁止 Number() 归一。

/** 管理端表情包（含 sort/status，items 仅在启用接口或条目接口中填充） */
export interface EmojiPackageAdminItem {
  id: string;
  name: string;
  type: 'IMAGE' | 'EMOJI';
  code?: string;
  coverUrl?: string;
  sort?: number;
  status?: boolean;
  items?: EmojiItemAdmin[];
}

/** 管理端表情条目 */
export interface EmojiItemAdmin {
  id?: string;
  name: string;
  code?: string;
  imageUrl?: string;
  value?: string;
  sort?: number;
  status?: boolean;
}

export interface EmojiPackagePage {
  list: EmojiPackageAdminItem[];
  total: number;
}

// 分页查询表情包（pageNum/pageSize 为后端 @RequestParam，走查询串）
export const pagePackage = async (pageNum: number, pageSize: number): Promise<EmojiPackagePage> => {
  const res = await request.post<EmojiPackagePage>(
    `/emoji/package/page?pageNum=${pageNum}&pageSize=${pageSize}`, {}, { authScope: 'admin' });
  return res.data;
};

// 新增/更新表情包
export const savePackage = async (vo: EmojiPackageAdminItem): Promise<void> => {
  await request.post<void>('/emoji/package/save', vo, { authScope: 'admin' });
};

// 删除表情包（连带删除条目）
export const deletePackage = async (id: string): Promise<void> => {
  await request.delete<void>('/emoji/package/delete', { id }, { authScope: 'admin' });
};

// 切换表情包启用状态
export const changePackageStatus = async (id: string, status: boolean): Promise<void> => {
  await request.get<void>('/emoji/package/changeStatus', { id, status }, { authScope: 'admin' });
};

// 查询某表情包下的条目
export const listItem = async (packageId: string): Promise<EmojiItemAdmin[]> => {
  const res = await request.get<EmojiItemAdmin[]>('/emoji/item/list', { packageId }, { authScope: 'admin' });
  return res.data || [];
};

// 新增/更新表情条目（packageId 走查询串，条目走 body）
export const saveItem = async (packageId: string, vo: EmojiItemAdmin): Promise<void> => {
  await request.post<void>(`/emoji/item/save?packageId=${packageId}`, vo, { authScope: 'admin' });
};

// 删除表情条目
export const deleteItem = async (id: string): Promise<void> => {
  await request.delete<void>('/emoji/item/delete', { id }, { authScope: 'admin' });
};
