import { describe, expect, it } from 'vitest';
import { UPLOAD_SCENES, initialUploadScene } from './uploadScene';
import { FILE_SCENES } from '@/api/types';

/**
 * 上传弹框的业务场景决策：
 * 1. 上传入口不再依赖列表筛选，弹框内独立下拉选择场景；
 * 2. 历史废弃场景仅供旧数据回显/筛选，新上传不得再产生；
 * 3. 打开弹框时继承列表筛选场景作为默认值，但仅限仍可用的场景。
 */
describe('UPLOAD_SCENES', () => {
  it('剔除历史废弃场景，新上传不再产生', () => {
    const values = UPLOAD_SCENES.map(item => item.value);
    expect(values).not.toContain('system');
    expect(values).not.toContain('moment');
    expect(values).not.toContain('comment');
    expect(values).not.toContain('unknown');
  });

  it('保留全部可用场景且顺序与标签不变', () => {
    const active = FILE_SCENES.filter(item =>
      !['system', 'moment', 'comment', 'unknown'].includes(item.value));
    expect(UPLOAD_SCENES).toEqual(active);
    expect(UPLOAD_SCENES.length).toBeGreaterThan(0);
  });
});

describe('initialUploadScene', () => {
  it('列表已筛选可用场景时继承为弹框默认值', () => {
    expect(initialUploadScene('article-cover')).toBe('article-cover');
    expect(initialUploadScene('avatar')).toBe('avatar');
  });

  it('未筛选时返回空串，交由用户在弹框内选择', () => {
    expect(initialUploadScene('')).toBe('');
  });

  it('筛选的是废弃场景时不继承，避免新上传落入废弃场景', () => {
    expect(initialUploadScene('system')).toBe('');
    expect(initialUploadScene('unknown')).toBe('');
  });

  it('未知取值不继承', () => {
    expect(initialUploadScene('not-a-scene')).toBe('');
  });
});