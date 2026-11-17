import { describe, expect, it } from 'vitest';
import { refTarget } from './fileRefTarget';

describe('refTarget 引用溯源跳转注册表', () => {
  it('文章深链携带字符串 id 直达编辑页', () => {
    expect(refTarget(1, '24')).toEqual({ path: '/admin/article/edit', query: { id: '24' }, label: '文章编辑' });
  });

  it('分类落地管理列表（无深链参数）', () => {
    expect(refTarget(7, '15')).toEqual({ path: '/admin/category/list', label: '分类管理' });
  });

  it('标签/动态/评论/留言落地各自管理列表', () => {
    expect(refTarget(8, '1')?.path).toBe('/admin/tag/list');
    expect(refTarget(2, '1')?.path).toBe('/admin/moment/list');
    expect(refTarget(3, '1')?.path).toBe('/admin/comment/list');
    expect(refTarget(9, '1')?.path).toBe('/admin/message/list');
  });

  it('无管理主体的类型返回 null 供前端降级', () => {
    expect(refTarget(4, '1')).toBeNull();
    expect(refTarget(5, '1')).toBeNull();
    expect(refTarget(6, '1')).toBeNull();
    expect(refTarget(99, '1')).toBeNull();
  });

  it('缺类型或缺 id 返回 null', () => {
    expect(refTarget(undefined, '1')).toBeNull();
    expect(refTarget(1, undefined)).toBeNull();
  });
});