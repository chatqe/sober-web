/**
 * 表情名 → 图片地址 的共享注册表
 *
 * 表情包清单由 useEmojiStore 加载后写入这里；$common.faceReg 渲染评论正文时
 * 优先按注册表把 `[表情名]` 还原为 <img>，未命中再回退到旧的 emojiList→qN.gif 映射，
 * 保证后端接口尚未就绪 / 历史数据仍能正常显示。
 */

/** name → imageUrl（IMAGE 包），供 faceReg 反查 */
let nameToUrl: Record<string, string> = {};

/** 覆盖写入 IMAGE 包的 name→url 映射 */
export function setEmojiImageMap(map: Record<string, string>): void {
  nameToUrl = map || {};
}

/** 读取指定表情名对应的图片地址（未命中返回空串） */
export function resolveEmojiImageUrl(name: string): string {
  return nameToUrl[name] || '';
}

/** 当前注册表是否已就绪（至少加载到一个 IMAGE 包） */
export function hasEmojiImageMap(): boolean {
  return Object.keys(nameToUrl).length > 0;
}
