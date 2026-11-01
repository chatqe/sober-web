/**
 * 标签管理 API 模块
 */

import { getAdminTag } from '../generated/admin-tag'
import { getTag } from '../generated/tag'
import type { TagSaveReqDTO } from '../../types/modules/tagSaveReqDTO'
import type { OptionScope, TagOption } from '../types'
import request from '@/utils/request'

const adminTag = getAdminTag()

/**
 * 公开标签列表（匿名可访问，GET /tag/list）
 * 注意：后端 TagWebVO 不返回文章数，articleCount 恒为空
 */
export const listPublicTag = (categoryId?: string) =>
  getTag().list5(categoryId === undefined || categoryId === null ? undefined : { categoryId }, { authScope: 'anonymous' })

/**
 * 标签云项（GET /tag/cloud 返回，后端 TagCloudVO）
 * id 为全链路字符串，name 为标签名称
 */
export interface TagCloudItem {
  id: string
  name: string
}

/**
 * 标签云（匿名可访问，GET /tag/cloud）
 * 后端返回所有未删除标签的 id 与名称，按 sort、id 升序，供首页标签云展示与点击跳转
 */
export const listTagCloud = async (): Promise<TagCloudItem[]> => {
  const res = await request.get<TagCloudItem[]>('/tag/cloud', {}, { authScope: 'anonymous' })
  return res.data ?? []
}

/**
 * 前台标签下拉选项（GET /tag/options，公开口径）
 * ID 与 categoryId 为字符串，不再做数字归一
 */
export const listTagOptions = async (): Promise<TagOption[]> => {
  const res = await request.get<TagOption[]>('/tag/options', {}, { authScope: 'anonymous' })
  return res.data ?? []
}

/**
 * 后台标签下拉选项（GET /admin/tag/options）
 * 标签表无状态列，scope 仅与分类端点契约对称，默认 all
 */
export const listAdminTagOptions = async (scope: OptionScope = 'all'): Promise<TagOption[]> => {
  const res = await request.get<TagOption[]>('/admin/tag/options', { scope }, { authScope: 'admin' })
  return res.data ?? []
}

export const tagApi = {
  listOptions: listTagOptions,
  listAdminOptions: listAdminTagOptions,
  getPage: (params?: { categoryId?: string; keyword?: string; pageNum?: number; pageSize?: number }) =>
    adminTag.pageList1(params, { authScope: 'admin' }),
  save: (dto: TagSaveReqDTO) => adminTag.save3(dto, { authScope: 'admin' }),
  update: (id: string, dto: TagSaveReqDTO) => adminTag.update1(id, dto, { authScope: 'admin' }),
  delete: (id: string) => adminTag.delete3(id, { authScope: 'admin' }),
}
