import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createApp, nextTick, h, type App } from 'vue';
import SmartImage from './SmartImage.vue';
import { fetchCoverVariants } from '@/api/modules/file';
import type { FileCoverVariant } from '@/api/types';

vi.mock('@/api/modules/file', () => ({
  fetchCoverVariants: vi.fn()
}));

const mocked = vi.mocked(fetchCoverVariants);
/** 模块级缓存跨用例存活：每个用例用独立 URL，避免相互污染 */
const url = (name: string) => `https://img.soberup.top/file/article-cover/si-${name}.png`;

const apps: App[] = [];
/** 无 test-utils 依赖：原生 createApp 挂载到 jsdom，返回宿主节点 */
const mountImage = (props: InstanceType<typeof SmartImage>['$props'], slots?: Record<string, () => unknown>) => {
  const host = document.createElement('div');
  document.body.appendChild(host);
  const app = createApp({ render: () => h(SmartImage, props, slots) });
  app.mount(host);
  apps.push(app);
  return host;
};

describe('SmartImage', () => {
  beforeEach(() => {
    mocked.mockReset();
    mocked.mockResolvedValue({});
  });

  afterEach(() => {
    apps.splice(0).forEach(app => app.unmount());
  });

  it('未登记封面渲染原图，无 srcset/宽高', async () => {
    const src = url('plain');
    const host = mountImage({ src });
    await nextTick();

    const img = host.querySelector('img')!;
    expect(img.getAttribute('src')).toBe(src);
    expect(img.getAttribute('srcset')).toBeNull();
    expect(img.getAttribute('width')).toBeNull();
    expect(img.getAttribute('loading')).toBe('lazy');
    expect(img.getAttribute('decoding')).toBe('async');
  });

  it('反查命中后升级为 srcset + 登记宽高，src 取 prefer 档', async () => {
    const src = url('hit');
    const entry: FileCoverVariant = {
      width: 2000, height: 1000, variantMode: 'transform',
      variants: {
        thumb: `${src}?width=320&fallback=original`,
        card: `${src}?width=800&fallback=original`,
        hero: `${src}?width=1600&fallback=original`
      }
    };
    mocked.mockResolvedValue({ [src]: entry });
    const host = mountImage({ src });

    await vi.waitFor(() => {
      expect(host.querySelector('img')!.getAttribute('srcset')).toContain('2000w');
    });
    const img = host.querySelector('img')!;
    expect(img.getAttribute('src')).toBe(entry.variants!.card);
    expect(img.getAttribute('width')).toBe('2000');
    expect(img.getAttribute('height')).toBe('1000');
  });

  it('prefer=hero 时 src 取 hero 档', async () => {
    const src = url('hero');
    const hero = `${src}?width=1600&fallback=original`;
    mocked.mockResolvedValue({
      [src]: { width: 2000, height: 1000, variantMode: 'transform', variants: { hero } } as FileCoverVariant
    });
    const host = mountImage({ src, prefer: 'hero' });

    await vi.waitFor(() => {
      expect(host.querySelector('img')!.getAttribute('src')).toBe(hero);
    });
  });

  it('变体加载失败后先重试原图', async () => {
    const src = url('retry-original')
    mocked.mockResolvedValue({ [src]: { width: 1800, variants: { card: src + '?width=800' } } })
    const host = mountImage({ src })
    const img = host.querySelector('img')!
    await vi.waitFor(() => expect(img.getAttribute('srcset')).toContain('800w'))
    img.dispatchEvent(new Event('error'))
    await nextTick()
    expect(img.getAttribute('src')).toBe(src)
    expect(img.getAttribute('srcset')).toBeNull()
    expect(host.querySelector('img')).toBe(img)
  })

  it('加载失败渲染 error 插槽兜底', async () => {
    const host = mountImage({ src: url('broken') }, {
      error: () => h('div', { class: 'fallback' }, '加载失败')
    });
    await nextTick();

    host.querySelector('img')!.dispatchEvent(new Event('error'));
    await nextTick();
    expect(host.querySelector('img')).toBeNull();
    expect(host.querySelector('.fallback')!.textContent).toBe('加载失败');
  });
});