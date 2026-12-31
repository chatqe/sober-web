/**
 * 引用溯源跳转注册表：bizType → 前台公开页路由（单一事实源）。
 * 文章/分类/标签有真深链（?id=/?c=/?t=），动态/留言落前台列表页；
 * 评论无独立公开页，按后端聚合的宿主（文章/树洞/表白墙/动态）落宿主前台页；
 * 相册/视频无公开页返回 null，调用方降级不展示跳转。
 */
export interface RefTarget {
  path: string;
  query?: Record<string, string>;
  label: string;
}

export interface RefLike {
  bizType?: number;
  bizId?: string;
  /** 评论宿主类型（CommentTypeEnum：1文章 2树洞 3表白墙 4动态），后端聚合 */
  hostBizType?: number;
  hostBizId?: string;
}

const TARGETS: Record<number, (id: string) => RefTarget> = {
  1: id => ({ path: '/article', query: { id }, label: '文章详情' }),
  2: () => ({ path: '/moment', label: '动态列表' }),
  6: () => ({ path: '/favorite/music', label: '音乐与歌单' }),
  7: id => ({ path: '/category', query: { c: id }, label: '分类集合' }),
  8: id => ({ path: '/tags', query: { t: id }, label: '标签集合' }),
  9: () => ({ path: '/message', label: '留言板' })
};

// 评论宿主 → 前台页：文章宿主深链详情，树洞/表白墙落列表页
const COMMENT_HOSTS: Record<number, (id: string) => RefTarget> = {
  1: id => ({ path: '/article', query: { id }, label: '文章详情' }),
  2: () => ({ path: '/message', label: '树洞留言' }),
  3: () => ({ path: '/love', label: '表白墙' }),
  4: () => ({ path: '/moment', label: '动态列表' })
};

export const refTarget = (item: RefLike): RefTarget | null => {
  if (item.bizType == null || item.bizId == null) return null;
  if (item.bizType === 3) {
    if (item.hostBizType == null || item.hostBizId == null) return null;
    return COMMENT_HOSTS[item.hostBizType]?.(item.hostBizId) ?? null;
  }
  return TARGETS[item.bizType]?.(item.bizId) ?? null;
};