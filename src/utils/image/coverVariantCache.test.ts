import { describe, it, expect, vi, beforeEach } from 'vitest';
import { prefetchCoverVariants, coverVariantOf } from './coverVariantCache';
import { fetchCoverVariants } from '@/api/modules/file';
import type { FileCoverVariant } from '@/api/types';

vi.mock('@/api/modules/file', () => ({
  fetchCoverVariants: vi.fn()
}));

const mocked = vi.mocked(fetchCoverVariants);
const entry: FileCoverVariant = { width: 1000, height: 500, variantMode: 'none' };
/** 模块级缓存跨用例存活：每个用例用独立 URL，避免相互污染 */
const url = (name: string) => `https://img.soberup.top/file/article-cover/${name}.png`;

describe('coverVariantCache', () => {
  beforeEach(() => {
    mocked.mockReset();
  });

  it('批量反查结果入缓存，未返回的 URL 记 null 避免反复查询', async () => {
    const a = url('t1a');
    const b = url('t1b');
    mocked.mockResolvedValue({ [a]: entry });

    await prefetchCoverVariants([a, b]);

    expect(mocked).toHaveBeenCalledTimes(1);
    expect(mocked).toHaveBeenCalledWith([a, b]);
    expect(coverVariantOf(a)).toEqual(entry);
    expect(coverVariantOf(b)).toBeNull();
  });

  it('已缓存与空值/非 http 地址不再发起请求', async () => {
    const a = url('t2a');
    mocked.mockResolvedValue({ [a]: entry });
    await prefetchCoverVariants([a]);
    mocked.mockClear();

    await prefetchCoverVariants([a, '', undefined, '/relative/path.png', 'data:image/png;base64,xx']);

    expect(mocked).not.toHaveBeenCalled();
  });

  it('重复 URL 去重后只查一次', async () => {
    const a = url('t3a');
    const b = url('t3b');
    mocked.mockResolvedValue({});

    await prefetchCoverVariants([a, a, b]);

    expect(mocked).toHaveBeenCalledWith([a, b]);
  });

  it('超过 50 条按批拆分', async () => {
    mocked.mockResolvedValue({});
    const urls = Array.from({ length: 120 }, (_, i) => url(`t4-${i}`));

    await prefetchCoverVariants(urls);

    expect(mocked).toHaveBeenCalledTimes(3);
    expect(mocked.mock.calls[0][0]).toHaveLength(50);
    expect(mocked.mock.calls[1][0]).toHaveLength(50);
    expect(mocked.mock.calls[2][0]).toHaveLength(20);
  });

  it('请求失败整批记 null 回退原图，不阻断也不反复重试', async () => {
    const a = url('t5a');
    mocked.mockRejectedValue(new Error('network'));

    await prefetchCoverVariants([a]);

    expect(coverVariantOf(a)).toBeNull();
    mocked.mockClear();
    await prefetchCoverVariants([a]);
    expect(mocked).not.toHaveBeenCalled();
  });
});