/**
 * 下拉选项类型（后端 io.charqe.qs.common.model.OptionVO）
 *
 * ID 全链路字符串：前端一律按字符串消费，禁止在数据层做 Number()/parseInt() 归一，
 * 详见 CLAUDE.md「ID 序列化与下拉选项契约（强约束）」。
 *
 * 字段定义的唯一事实来源是 orval 生成层 `@/types/modules/optionVO`（由后端 OpenAPI 直出，
 * id/categoryId 已是 string）；本文件不再手工重复描述结构，只把后端恒定返回的两个字段收紧为
 * 必填，避免模板里到处出现 `string | undefined`。曾经的手写镜像定义已退役，防止与生成层漂移。
 *
 * @author sjq
 * @since 2026-10-26
 */

import type { OptionVO } from '@/types/modules/optionVO';

/** 选项口径：all-全部（含停用/隐藏，仅后台端点支持）；public-启用且展示 */
export type OptionScope = 'all' | 'public';

/** 下拉选项基础结构：id 与 value 恒等且必返，其余字段以生成层 OptionVO 为准 */
export type OptionBase = OptionVO & { id: string; value: string };

/** 分类下拉选项 */
export type CategoryOption = OptionBase;

/** 标签下拉选项（categoryId 供与分类级联） */
export type TagOption = OptionBase;
