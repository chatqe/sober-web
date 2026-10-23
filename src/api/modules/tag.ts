/**
 * 标签管理 API 模块
 */

import { getAdminTag } from '../generated/admin-tag'
import { getTag } from '../generated/tag'
import type { TagSaveReqDTO } from '../../types/modules/tagSaveReqDTO'
import request from '@/utils/request'

const adminTag = getAdminTag()

/**
 * 公开标签列表（匿名可访问，GET /tag/list）
 * 注意：后端 TagWebVO 不返回文章数，articleCount 恒为空
 */
export const listPublicTag = (categoryId?: number) =>
  getTag().list4(categoryId === undefined || categoryId === null ? undefined : { categoryId }, { authScope: 'anonymous' })

/**
 * 标签云（匿名可访问，GET /tag/cloud）
 * 后端仅返回未删除标签的名称，按 sort、id 升序
 */
export const listTagCloud = async (): Promise<string[]> => {
  const res = await request.get<string[]>('/tag/cloud', {}, { authScope: 'anonymous' })
  return res.data ?? []
}

export const tagApi = {
  getPage: (params?: { categoryId?: number; keyword?: string; pageNum?: number; pageSize?: number }) =>
    adminTag.pageList1(params, { authScope: 'admin' }),
  save: (dto: TagSaveReqDTO) => adminTag.save3(dto, { authScope: 'admin' }),
  update: (id: number, dto: TagSaveReqDTO) => adminTag.update1(id, dto, { authScope: 'admin' }),
  delete: (id: number) => adminTag.delete3(id, { authScope: 'admin' }),
}
