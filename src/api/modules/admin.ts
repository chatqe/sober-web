/**
 * 后台管理 API 模块（分类、标签）
 *
 * @author Joy
 * @since 2026-09-10
 */

import { getAdminCategory } from '../generated/admin-category';
import { getAdminTag } from '../generated/admin-tag';
import { getCategory } from '../generated/category';
import { getTag } from '../generated/tag';
import type { CategorySaveReqDTO } from '../../types/modules/categorySaveReqDTO';
import type { TagSaveReqDTO } from '../../types/modules/tagSaveReqDTO';

const adminCategory = getAdminCategory();
const adminTag = getAdminTag();
const webCategory = getCategory();
const webTag = getTag();

export const adminApi = {
  // 分类 CRUD
  getCategoryPage: (params?: { keyword?: string; type?: number; status?: number; pageNum?: number; pageSize?: number }) =>
    adminCategory.pageList3(params, { authScope: 'admin' }),
  getCategoryDetail: (id: number) => adminCategory.getDetail4(id, { authScope: 'admin' }),
  getCategoryDict: () => webCategory.dict1({ authScope: 'anonymous' }),
  saveCategory: (dto: CategorySaveReqDTO) => adminCategory.save6(dto, { authScope: 'admin' }),
  updateCategory: (id: number, dto: CategorySaveReqDTO) => adminCategory.update3(id, dto, { authScope: 'admin' }),
  deleteCategory: (id: number) => adminCategory.delete6(id, { authScope: 'admin' }),

  // 标签 CRUD
  getTagPage: (params?: { categoryId?: number; keyword?: string; pageNum?: number; pageSize?: number }) =>
    adminTag.pageList1(params, { authScope: 'admin' }),
  getTagDetail: (id: number) => adminTag.getDetail2(id, { authScope: 'admin' }),
  getTagDict: () => webTag.dict({ authScope: 'anonymous' }),
  saveTag: (dto: TagSaveReqDTO) => adminTag.save3(dto, { authScope: 'admin' }),
  updateTag: (id: number, dto: TagSaveReqDTO) => adminTag.update1(id, dto, { authScope: 'admin' }),
  deleteTag: (id: number) => adminTag.delete3(id, { authScope: 'admin' }),
};
