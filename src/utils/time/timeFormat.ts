/**
 * 时间展示工具：后端 LocalDateTime 字符串转可读格式
 *
 * 后台列表/详情统一走这里，避免把 `2026-09-04T23:54:14` 这类原始 ISO 串直出到表格单元格。
 *
 * @author Joy
 * @since 2026-10-28
 */

/** 后端 LocalDateTime（ISO-8601）转 yyyy-MM-dd HH:mm:ss，空值占位 '-' */
export const formatDateTime = (value?: string): string =>
  value ? value.replace('T', ' ').slice(0, 19) : '-';

/** 只要日期部分 yyyy-MM-dd */
export const formatDate = (value?: string): string =>
  value ? value.replace('T', ' ').slice(0, 10) : '-';
