import {getCategory} from '../generated/category'
import {getTag} from '../generated/tag'
import type {SortAndLabelResponse, CategoryInfo, TagInfo} from '../types'
import type {CategoryWebVO} from '@/types/modules/categoryWebVO'
import type {TagWebVO} from '@/types/modules/tagWebVO'
import request from '@/utils/request'

const _categoryApi = getCategory()
const _tagApi = getTag()

/**
 * 获取公开分类列表（启用且展示，含导航栏与普通分类）
 */
export const listCategories = async (): Promise<CategoryWebVO[]> => {
    const res = await request.get<CategoryWebVO[]>('/category/list', {}, { authScope: 'anonymous' })
    return res.data ?? []
}
// dict
export const dict = () => _categoryApi.dict1({ authScope: 'anonymous' })
// subscribe
export const subscribeCategory = (params: import('../../types/modules/subscribe1Params').Subscribe1Params) => _categoryApi.subscribe1(params, { authScope: 'web' })
// listNavBar
export const listNavBar = () => _categoryApi.listNavBar({ authScope: 'anonymous' })

/**
 * 获取分类和标签列表（供表单下拉与级联过滤使用）
 * 数据源必须用 /category/list 与 /tag/list：两者返回真实 id，标签还带 categoryId；
 * dict 端点的 value 存的是分类/标签的英文标识（cateDesc/tagDesc），TagDictVO.cateId 也为空，
 * 只能用于展示文案，拿它 Number(value) 当 id 会得到 NaN
 * @returns {Promise<SortAndLabelResponse>} 分类和标签列表
 */
export const getSortAndLabel = async (): Promise<SortAndLabelResponse> => {
    const [sortRes, labelRes] = await Promise.all([
        listCategories(),
        _tagApi.list4({}, { authScope: 'anonymous' })
    ]);
    const sorts: CategoryInfo[] = (sortRes || []).map((item: CategoryWebVO) => ({
        id: item.id as number,
        name: item.name as string
    }));
    const labels: TagInfo[] = ((labelRes as TagWebVO[]) || []).map((item: TagWebVO) => ({
        id: item.id as number,
        name: item.name as string,
        categoryId: item.categoryId
    }));
    return { sorts, labels };
}

export const categoryApi = {
    listCategories,
    dict,
    subscribe: subscribeCategory,
    listNavBar,
    getSortAndLabel,
}
