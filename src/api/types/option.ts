/**
 * 下拉选项类型（对应后端 io.charqe.qs.common.model.OptionVO）
 *
 * ID 全链路字符串：前端一律按字符串消费，禁止在数据层做 Number()/parseInt() 归一，
 * 详见 CLAUDE.md「ID 序列化与下拉选项契约（强约束）」。
 *
 * @author sjq
 * @since 2026-10-26
 */

/** 选项口径：all-全部（含停用/隐藏，仅后台端点支持）；public-启用且展示 */
export type OptionScope = 'all' | 'public';

/** 下拉选项基础结构 */
export interface OptionBase {
  /** 主键（字符串） */
  id: string;
  /** 显示文案 */
  label: string;
  /** 选择值，恒等于 id */
  value: string;
  /** 排序权重 */
  sort?: number;
}

/** 分类下拉选项 */
export interface CategoryOption extends OptionBase {
  /** 状态：0-停用 1-启用（仅后台口径返回） */
  status?: number;
  /** 是否展示：0-隐藏 1-展示（仅后台口径返回） */
  isShow?: number;
  /** 是否不可选（仅后台口径返回，由 status=0 派生） */
  disabled?: boolean;
}

/** 标签下拉选项 */
export interface TagOption extends OptionBase {
  /** 所属分类ID（字符串），供与分类级联 */
  categoryId?: string;
}
