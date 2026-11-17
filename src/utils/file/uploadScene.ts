import { FILE_SCENES } from '@/api/types';

/** 历史废弃场景：仅供旧数据标签回显与列表筛选，新上传不得再产生 */
const DEPRECATED_SCENES = ['system', 'moment', 'comment', 'unknown'];

/** 上传弹框可选场景：剔除废弃项，其余顺序与标签与 FILE_SCENES 一致 */
export const UPLOAD_SCENES: ReadonlyArray<{ label: string; value: string }> =
  FILE_SCENES.filter(item => !DEPRECATED_SCENES.includes(item.value));

/** 打开上传弹框时的默认场景：继承列表筛选值，但仅限仍可用的场景，否则留空待选 */
export function initialUploadScene(filterScene: string): string {
  return UPLOAD_SCENES.some(item => item.value === filterScene) ? filterScene : '';
}