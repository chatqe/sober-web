import type { AdminDanmakuPageReqDTO } from '../../types/modules/adminDanmakuPageReqDTO';
import type { PageResultAdminDanmakuVO } from '../../types/modules/pageResultAdminDanmakuVO';

import {getDanmaku} from '../generated/danmaku'
import request from '@/utils/request'

const _danmakuApi = getDanmaku()

export const danmakuApi = {
    // 方法名取自 generated/danmaku.ts 实际导出（Orval 重新生成后数字后缀会漂移）
    list: () => _danmakuApi.list5({ authScope: 'anonymous' }),
    latest: () => _danmakuApi.latestDanmaku({ authScope: 'anonymous' }),
    save: (params: import('../../types/modules/danmaku').Danmaku) => _danmakuApi.save2(params, { authScope: 'web' }),
    // 弹幕主键在后端是 Long，经全局约定按字符串传递
    delete: (id: string) => _danmakuApi.del({id}, { authScope: 'admin' }),
    adminList: (params: AdminDanmakuPageReqDTO) =>
        request.post<PageResultAdminDanmakuVO>('/admin/danmaku/list', params, { authScope: 'admin' })
            .then(res => res.data),
}
