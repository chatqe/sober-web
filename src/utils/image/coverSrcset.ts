/**
 * 封面 img 属性推导：variants srcset + 登记宽高防 CLS
 *
 * 输入原始 URL 与后端 /file/coverVariants 下发的条目，产出可直接绑定的
 * {src, srcset?, width?, height?}。未登记条目回退原图，不影响既有渲染。
 *
 * @author Joy
 * @since 2026-11-20
 */
import type { FileCoverVariant } from '@/api/types';

/** 派生档位宽：与后端 FileMediaServiceImpl 三档保持一致 */
export const COVER_TIER_WIDTH = { thumb: 320, card: 800, hero: 1600 } as const;

export type CoverTier = keyof typeof COVER_TIER_WIDTH;

export interface CoverImageAttrs {
  src: string;
  srcset?: string;
  width?: number;
  height?: number;
}

interface Candidate {
  url: string;
  width: number;
}

/**
 * 推导封面 img 属性。
 *
 * - 无条目（未登记/外链/未查询）：仅 {src}，行为与直载原图一致；
 * - 有条目：下发登记宽高防 CLS；描述符取 min(档位宽, 原宽) 不虚报分辨率，
 *   原宽已知时追加原图候选；同 URL 去重保留大描述符后升序，
 *   候选多于一个才产出 srcset；
 * - src 优先 prefer 档，缺失时向上取首个不小于该档宽的候选（不向下取小图），
 *   再回退最大候选，最后原图。
 */
export const coverImageAttrs = (
  url: string,
  entry?: FileCoverVariant | null,
  prefer: CoverTier = 'card'
): CoverImageAttrs => {
  const attrs: CoverImageAttrs = { src: url };
  if (!entry) return attrs;
  if (entry.width != null) attrs.width = entry.width;
  if (entry.height != null) attrs.height = entry.height;

  const byUrl = new Map<string, Candidate>();
  const push = (candidate: Candidate) => {
    const prev = byUrl.get(candidate.url);
    if (!prev || prev.width < candidate.width) byUrl.set(candidate.url, candidate);
  };
  for (const tier of Object.keys(COVER_TIER_WIDTH) as CoverTier[]) {
    const variant = entry.variants?.[tier];
    if (variant) {
      const tierWidth = COVER_TIER_WIDTH[tier];
      push({ url: variant, width: Math.min(tierWidth, entry.width ?? tierWidth) });
    }
  }
  if (entry.width != null && url) push({ url, width: entry.width });

  const candidates = Array.from(byUrl.values()).sort((a, b) => a.width - b.width);
  if (candidates.length > 1) {
    attrs.srcset = candidates.map(c => `${c.url} ${c.width}w`).join(', ');
  }

  const preferWidth = COVER_TIER_WIDTH[prefer];
  attrs.src = entry.variants?.[prefer]
    ?? candidates.find(c => c.width >= preferWidth)?.url
    ?? candidates[candidates.length - 1]?.url
    ?? url;
  return attrs;
};