import {getCategory} from '../generated/category'
import {getAdminCategory} from '../generated/admin-category'
import type {SortAndLabelResponse, CategoryOption, TagOption, OptionScope} from '../types'
import type {CategoryWebVO} from '@/types/modules/categoryWebVO'
import type {CategorySaveReqDTO} from '@/types/modules/categorySaveReqDTO'
import request from '@/utils/request'
import {listAdminTagOptions} from './tag'

const _categoryApi = getCategory()
const _adminCategoryApi = getAdminCategory()

/**
 * 后台新建分类（POST /admin/category，名称需唯一）
 * 供文章编辑页「新建分类专栏」就地补录分类后自动回填使用
 */
export const saveAdminCategory = (dto: CategorySaveReqDTO) =>
    _adminCategoryApi.save6(dto, { authScope: 'admin' })

/**
 * 获取公开分类列表（启用且展示，含导航栏与普通分类）
 */
export const listCategories = async (): Promise<CategoryWebVO[]> => {
    const res = await request.get<CategoryWebVO[]>('/category/list', {}, { authScope: 'anonymous' })
    return res.data ?? []
}
// subscribe
export const subscribeCategory = (params: import('../../types/modules/subscribe1Params').Subscribe1Params) => _categoryApi.subscribe1(params, { authScope: 'web' })
// listNavBar
export const listNavBar = () => _categoryApi.listNavBar({ authScope: 'anonymous' })

/**
 * 前台分类下拉选项（GET /category/options，公开口径）
 * ID 为字符串，不再做数字归一
 */
export const listCategoryOptions = async (): Promise<CategoryOption[]> => {
    const res = await request.get<CategoryOption[]>('/category/options', {}, { authScope: 'anonymous' })
    return res.data ?? []
}

/**
 * 后台分类下拉选项（GET /admin/category/options）
 * 默认 scope=all：含停用/隐藏分类并返回 status/isShow/disabled，供管理员归档存量文章
 */
export const listAdminCategoryOptions = async (scope: OptionScope = 'all'): Promise<CategoryOption[]> => {
    const res = await request.get<CategoryOption[]>('/admin/category/options', {scope}, { authScope: 'admin' })
    return res.data ?? []
}

/**
 * 获取后台表单与筛选所需的分类、标签选项
 * 数据源固定用 admin options 端点：后台不得依赖前台匿名接口（权限倒挂 + 口径泄漏），
 * 也不得再用 dict 端点（其 value 是 cateDesc/tagDesc 文本，拿它当 id 会得到 NaN）
 * @returns {Promise<SortAndLabelResponse>} 分类选项与标签选项（id 均为字符串）
 */
export const getSortAndLabel = async (): Promise<SortAndLabelResponse> => {
    const [sorts, labels] = await Promise.all([
        listAdminCategoryOptions(),
        listAdminTagOptions()
    ]);
    return { sorts, labels };
}

export const categoryApi = {
    listCategories,
    subscribe: subscribeCategory,
    listNavBar,
    listCategoryOptions,
    listAdminCategoryOptions,
    saveAdminCategory,
    getSortAndLabel,
}
