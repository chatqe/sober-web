import { describe, expect, it } from 'vitest';
import { resolveUploadName } from './uploadName';

/**
 * 上传命名决策：自定义名只对“单文件上传”生效。
 * 批量上传若整批套同一个名字会造成媒体库同名难辨，故多文件保留各自原名。
 */
describe('resolveUploadName', () => {
  it('单文件上传时返回自定义名', () => {
    expect(resolveUploadName('我的封面', 1)).toBe('我的封面');
  });

  it('去掉首尾空白', () => {
    expect(resolveUploadName('  我的封面  ', 1)).toBe('我的封面');
  });

  it('空白或未填时返回 undefined（沿用原文件名）', () => {
    expect(resolveUploadName('   ', 1)).toBeUndefined();
    expect(resolveUploadName('', 1)).toBeUndefined();
    expect(resolveUploadName(undefined, 1)).toBeUndefined();
    expect(resolveUploadName(null, 1)).toBeUndefined();
  });

  it('多文件批量上传时忽略自定义名，避免整批同名', () => {
    expect(resolveUploadName('我的封面', 2)).toBeUndefined();
    expect(resolveUploadName('我的封面', 10)).toBeUndefined();
  });
});
