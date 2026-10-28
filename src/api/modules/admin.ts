/**
 * 后台管理 API 模块（分类、标签）
 *
 * @author Joy
 * @since 2026-09-10
 */

import { getAdminCategory } from '../generated/admin-category';
import { getAdminTag } from '../generated/admin-tag';
import type { CategorySaveReqDTO } from '../../types/modules/categorySaveReqDTO';
import type { TagSaveReqDTO } from '../../types/modules/tagSaveReqDTO';

const adminCategory = getAdminCategory();
const adminTag = getAdminTag();

export const adminApi = {
  // 分类 CRUD（ID 全链路字符串：入参一律 string，禁止调用方做 Number() 归一）
  getCategoryPage: (params?: { keyword?: string; type?: number; status?: number; pageNum?: number; pageSize?: number }) =>
    adminCategory.pageList3(params, { authScope: 'admin' }),
  getCategoryDetail: (id: string) => adminCategory.getDetail4(id, { authScope: 'admin' }),
  saveCategory: (dto: CategorySaveReqDTO) => adminCategory.save6(dto, { authScope: 'admin' }),
  updateCategory: (id: string, dto: CategorySaveReqDTO) => adminCategory.update3(id, dto, { authScope: 'admin' }),
  deleteCategory: (id: string) => adminCategory.delete6(id, { authScope: 'admin' }),

  // 标签 CRUD
  getTagPage: (params?: { categoryId?: string; keyword?: string; pageNum?: number; pageSize?: number }) =>
    adminTag.pageList1(params, { authScope: 'admin' }),
  getTagDetail: (id: string) => adminTag.getDetail2(id, { authScope: 'admin' }),
  saveTag: (dto: TagSaveReqDTO) => adminTag.save3(dto, { authScope: 'admin' }),
  updateTag: (id: string, dto: TagSaveReqDTO) => adminTag.update1(id, dto, { authScope: 'admin' }),
  deleteTag: (id: string) => adminTag.delete3(id, { authScope: 'admin' }),
};
