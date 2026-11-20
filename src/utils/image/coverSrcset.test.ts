import { describe, it, expect } from 'vitest';
import { coverImageAttrs } from './coverSrcset';
import type { FileCoverVariant } from '@/api/types';

const URL = 'https://img.soberup.top/file/article-cover/202611/a.png';
const thumb = `${URL}?width=320&fallback=original`;
const card = `${URL}?width=800&fallback=original`;
const hero = `${URL}?width=1600&fallback=original`;

const entry = (width: number, height: number, variants?: FileCoverVariant['variants']): FileCoverVariant => ({
  width, height, variantMode: variants ? 'transform' : 'none', variants
});

describe('coverImageAttrs', () => {
  it('无登记条目时回退原图，不产出 srcset', () => {
    expect(coverImageAttrs(URL, undefined)).toEqual({ src: URL });
    expect(coverImageAttrs(URL, null)).toEqual({ src: URL });
  });

  it('mode=none 小图仍下发登记宽高防 CLS，但不产出 srcset', () => {
    const attrs = coverImageAttrs(URL, entry(300, 200));
    expect(attrs.src).toBe(URL);
    expect(attrs.srcset).toBeUndefined();
    expect(attrs.width).toBe(300);
    expect(attrs.height).toBe(200);
  });

  it('三档齐全时 srcset 按档位宽升序，src 取 prefer 档', () => {
    const attrs = coverImageAttrs(URL, entry(2000, 1000, { thumb, card, hero }));
    expect(attrs.src).toBe(card);
    expect(attrs.srcset).toBe(`${thumb} 320w, ${card} 800w, ${hero} 1600w, ${URL} 2000w`);
    expect(attrs.width).toBe(2000);
    expect(attrs.height).toBe(1000);
  });

  it('prefer=hero 时 src 取 hero 档', () => {
    const attrs = coverImageAttrs(URL, entry(2000, 1000, { thumb, card, hero }), 'hero');
    expect(attrs.src).toBe(hero);
  });

  it('按原宽裁剪后缺失的 prefer 档向上回退到原图，不向下取小档', () => {
    // 原宽 1000：后端只下发 thumb/card，hero 无收益被裁剪
    const attrs = coverImageAttrs(URL, entry(1000, 500, { thumb, card }), 'hero');
    expect(attrs.src).toBe(URL);
    expect(attrs.srcset).toBe(`${thumb} 320w, ${card} 800w, ${URL} 1000w`);
  });

  it(' descriptor 取 min(档位宽, 原宽)，不虚报分辨率', () => {
    // 原宽 500：只有 thumb 档；原图候选描述符应为 500 而非档位宽
    const attrs = coverImageAttrs(URL, entry(500, 250, { thumb }));
    expect(attrs.srcset).toBe(`${thumb} 320w, ${URL} 500w`);
    expect(attrs.src).toBe(URL);
  });

  it('原宽未知（历史行）时档位描述符用档位宽，不追加原图候选', () => {
    const attrs = coverImageAttrs(URL, { variantMode: 'transform', variants: { thumb, card, hero } });
    expect(attrs.srcset).toBe(`${thumb} 320w, ${card} 800w, ${hero} 1600w`);
    expect(attrs.width).toBeUndefined();
  });

  it('空 URL 原样返回空 src，不抛错', () => {
    expect(coverImageAttrs('', undefined).src).toBe('');
  });
});