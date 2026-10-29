/**
 * 文章模块类型定义
 *
 * @author sjq
 * @since 2025-10-29 19:30
 */

// 分类与标签的下拉选项类型定义在 option.ts（对应后端 OptionVO，ID 为字符串）
import type { CategoryOption, TagOption } from './option';

// 分类和标签列表响应（后台文章表单、筛选共用）
export interface SortAndLabelResponse {
  sorts: CategoryOption[];
  labels: TagOption[];
  [key: string]: any;
}

// 文章基础信息接口 (对应后端 ArticleVO)
// ID 全链路字符串：后端 ArticleVO 的 id/userId/categoryId/tagId 均为 Long，
// 由全局 JacksonConfig + LongIdSchemaConverter 同时下发为字符串与 string schema
export interface ArticleBase {
  id?: string;
  userId?: string;
  title: string;
  content: string;
  articleCover?: string;
  articleTitle?: string;
  viewCount?: number;
  likeCount?: number;
  commentStatus?: boolean;
  recommendStatus?: boolean;
  videoUrl?: string;
  password?: string;
  tips?: string;
  viewStatus?: boolean;
  hasVideo?: boolean;
  // 发布状态：0=草稿，1=已发布（后端 ArticleVO.publishStatus）
  publishStatus?: number;
  // 后端 ArticleVO 用 categoryId/tagId 接收分类与标签，旧字段名 sortId/labelId 会被 @NotNull 拦住；
  // ID 全链路字符串，直接与 options 返回的 id 严格相等匹配，不再做数字归一
  categoryId?: string;
  tagId?: string;
  commentCount?: number;
  username?: string;
  category?: Category;
  tag?: Tag;
  createTime?: string;
  updateTime?: string;
  [key: string]: any;
}

// 文章详情接口
export interface ArticleDetail extends ArticleBase {
  createTime: string;
  updateTime: string;
  viewCount: number;
  likeCount: number;
  commentCount: number;
  sortName?: string;
  labelName?: string;
  [key: string]: any;
}

// 分类对象
export interface Category {
  id: string;
  name: string;
  desc?: string;
  [key: string]: any;
}

// 标签对象
export interface Tag {
  id: string;
  name: string;
  [key: string]: any;
}

// 文章列表查询参数 (对应后端 ArticlePageDTO)
export interface ArticleListParams {
  pageNum?: number;
  pageSize?: number;
  desc?: boolean;
  searchKey?: string;
  sortId?: string;
  recommendStatus?: boolean;
  labelId?: string;
  articleSearch?: string;
  [key: string]: any;
}

// 文章列表响应
export interface ArticleListResponse {
  list: ArticleDetail[];
  total: number;
  [key: string]: any;
}

// 文章状态更新参数 (对应后端 GET /admin/article/changeArticleStatus)
export interface ArticleStatusParams {
  articleId?: string;
  id?: string;
  viewStatus?: boolean;
  commentStatus?: boolean;
  recommendStatus?: boolean;
  // 草稿箱发布：1=发布（草稿→已发布）；0=转为草稿。对应后端 changeArticleStatus 的 publishStatus 入参
  publishStatus?: number;
  [key: string]: any;
}

// 文章删除参数
export interface ArticleDeleteParams {
  id?: string;
  [key: string]: any;
}

// 文章点赞参数 (对应后端 ArticleDTO)
export interface ArticleLikeParams {
  articleId?: string;
  userId?: string;
  operation?: string;
  commentId?: string;
  [key: string]: any;
}

// 七牛云上传token响应
export interface QiniuTokenResponse {
  uptoken: string;
  [key: string]: any;
}

// 资源信息接口
export interface ResourceInfo {
  id?: string;
  name: string;
  url: string;
  type: string;
  size: number;
  [key: string]: any;
}

// 资源上传响应
export interface UploadResponse {
  url: string;
  [key: string]: any;
}
