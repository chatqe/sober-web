import { describe, expect, it } from 'vitest';
import { bizTypeLabel, coverBackfillActionLabel } from './fileFormat';

describe('bizTypeLabel', () => {
  it('maps known biz types to Chinese labels', () => {
    expect(bizTypeLabel(1)).toBe('文章');
    expect(bizTypeLabel(2)).toBe('说说');
    expect(bizTypeLabel(3)).toBe('评论');
    expect(bizTypeLabel(7)).toBe('分类');
    expect(bizTypeLabel(8)).toBe('标签');
    expect(bizTypeLabel(9)).toBe('留言');
  });

  it('falls back for unknown or missing biz type', () => {
    expect(bizTypeLabel(99)).toBe('类型99');
    expect(bizTypeLabel(undefined)).toBe('-');
  });
});

describe('coverBackfillActionLabel', () => {
  it('maps backfill actions to Chinese labels', () => {
    expect(coverBackfillActionLabel('bound')).toBe('已绑定');
    expect(coverBackfillActionLabel('would-bind')).toBe('待绑定');
    expect(coverBackfillActionLabel('already-bound')).toBe('已存在');
    expect(coverBackfillActionLabel('unresolved')).toBe('未登记');
  });

  it('falls back to raw action for unknown or missing values', () => {
    expect(coverBackfillActionLabel('mystery')).toBe('mystery');
    expect(coverBackfillActionLabel(undefined)).toBe('-');
  });
});