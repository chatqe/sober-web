/**
 * 封面变体批量反查缓存
 *
 * 页面数据加载后 prefetch 一次，渲染层用 coverVariantOf 同步读取；
 * reactive 缓存保证后到的反查结果能触发已渲染封面升级为 srcset。
 * 未返回/失败的 URL 记 null（回退原图），避免反复查询；不引入重试。
 *
 * @author Joy
 * @since 2026-11-20
 */
import { reactive } from 'vue';
import { fetchCoverVariants } from '@/api/modules/file';
import type { FileCoverVariant } from '@/api/types';

/** 与后端 FileCoverVariantReqVO.MAX_URLS 对齐 */
const BATCH = 50;

/** undefined=未查询；null=已查无登记或失败 */
const cache = reactive<Record<string, FileCoverVariant | null>>({});
const inflight = new Set<string>();

/** 同步读取缓存条目；未查询过返回 undefined */
export const coverVariantOf = (url: string): FileCoverVariant | null | undefined => cache[url];

/** 批量预取封面变体：去空去重、仅 http(s)、跳过已缓存/在途，按 50 条拆批 */
export const prefetchCoverVariants = async (urls: Array<string | undefined | null>): Promise<void> => {
  const pending = Array.from(new Set(
    urls.filter((u): u is string => !!u && /^https?:\/\//i.test(u))
  )).filter(u => !(u in cache) && !inflight.has(u));
  if (!pending.length) return;
  pending.forEach(u => inflight.add(u));
  for (let i = 0; i < pending.length; i += BATCH) {
    const batch = pending.slice(i, i + BATCH);
    try {
      const result = await fetchCoverVariants(batch);
      for (const u of batch) cache[u] = result[u] ?? null;
    } catch {
      // 失败整批记 null 回退原图，不阻断页面渲染
      for (const u of batch) cache[u] = null;
    } finally {
      batch.forEach(u => inflight.delete(u));
    }
  }
};