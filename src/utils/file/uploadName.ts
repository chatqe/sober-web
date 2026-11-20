/**
 * 上传命名决策：自定义名只作为展示元数据（original_name），且仅对单文件上传生效。
 *
 * 物理对象键仍由服务端/图床机器生成（cfbed uploadNameType=index），用户命名不进对象键，
 * 以规避重名覆盖、路径/unicode 注入、CDN 不可变缓存与隐私泄露等问题。
 * 批量上传若整批套同一名字会造成媒体库同名难辨，故多文件保留各自原名。
 */
export function resolveUploadName(
  fileName: string | undefined | null,
  fileCount: number
): string | undefined {
  const name = (fileName ?? '').trim();
  if (!name) return undefined;
  return fileCount === 1 ? name : undefined;
}
