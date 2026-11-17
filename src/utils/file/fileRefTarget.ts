/**
 * 引用溯源跳转注册表：bizType → 管理台主体路由（单一事实源）。
 * 文章有编辑页真深链；其余主体落地对应管理列表；
 * 相册/视频/音乐无管理主体返回 null，调用方降级不展示跳转。
 */
export interface RefTarget {
  path: string;
  query?: Record<string, string>;
  label: string;
}

const TARGETS: Record<number, (id: string) => RefTarget> = {
  1: id => ({ path: '/admin/article/edit', query: { id }, label: '文章编辑' }),
  2: () => ({ path: '/admin/moment/list', label: '动态管理' }),
  3: () => ({ path: '/admin/comment/list', label: '评论管理' }),
  7: () => ({ path: '/admin/category/list', label: '分类管理' }),
  8: () => ({ path: '/admin/tag/list', label: '标签管理' }),
  9: () => ({ path: '/admin/message/list', label: '留言管理' })
};

export const refTarget = (bizType?: number, bizId?: string): RefTarget | null => {
  if (bizType == null || bizId == null) return null;
  return TARGETS[bizType]?.(bizId) ?? null;
};