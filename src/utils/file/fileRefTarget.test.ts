import { describe, expect, it } from 'vitest';
import { refTarget } from './fileRefTarget';

describe('refTarget 引用溯源跳转注册表（前台公开页）', () => {
  it('文章深链携带字符串 id 直达前台详情', () => {
    expect(refTarget({ bizType: 1, bizId: '24' })).toEqual({ path: '/article', query: { id: '24' }, label: '文章详情' });
  });

  it('分类封面落分类集合页 ?c=，标签落标签集合页 ?t=', () => {
    expect(refTarget({ bizType: 7, bizId: '15' })).toEqual({ path: '/category', query: { c: '15' }, label: '分类集合' });
    expect(refTarget({ bizType: 8, bizId: '3' })).toEqual({ path: '/tags', query: { t: '3' }, label: '标签集合' });
  });

  it('动态/留言落前台列表页', () => {
    expect(refTarget({ bizType: 2, bizId: '1' })).toEqual({ path: '/moment', label: '动态列表' });
    expect(refTarget({ bizType: 9, bizId: '1' })).toEqual({ path: '/message', label: '留言板' });
  });

  it('评论按宿主落前台页：文章宿主深链、树洞/表白墙落列表页', () => {
    expect(refTarget({ bizType: 3, bizId: '30', hostBizType: 1, hostBizId: '24' }))
      .toEqual({ path: '/article', query: { id: '24' }, label: '文章详情' });
    expect(refTarget({ bizType: 3, bizId: '31', hostBizType: 2, hostBizId: '7' }))
      .toEqual({ path: '/message', label: '树洞留言' });
    expect(refTarget({ bizType: 3, bizId: '33', hostBizType: 4, hostBizId: '1' }))
      .toEqual({ path: '/moment', label: '动态列表' });
    expect(refTarget({ bizType: 3, bizId: '32', hostBizType: 3, hostBizId: '5' }))
      .toEqual({ path: '/love', label: '表白墙' });
  });

  it('评论无宿主或未知宿主返回 null 供前端降级', () => {
    expect(refTarget({ bizType: 3, bizId: '30' })).toBeNull();
    expect(refTarget({ bizType: 3, bizId: '30', hostBizType: 9, hostBizId: '1' })).toBeNull();
  });

  it('无公开页的类型返回 null 供前端降级', () => {
    expect(refTarget({ bizType: 4, bizId: '1' })).toBeNull();
    expect(refTarget({ bizType: 5, bizId: '1' })).toBeNull();
    expect(refTarget({ bizType: 6, bizId: '1' })).toEqual({ path: '/favorite/music', label: '音乐与歌单' });
    expect(refTarget({ bizType: 99, bizId: '1' })).toBeNull();
  });

  it('缺类型或缺 id 返回 null', () => {
    expect(refTarget({ bizId: '1' })).toBeNull();
    expect(refTarget({ bizType: 1 })).toBeNull();
  });
});