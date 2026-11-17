import { describe, expect, it } from 'vitest';
import { bizTypeLabel } from './fileFormat';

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