import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ post: vi.fn(), get: vi.fn() }));

vi.mock('@/utils/request', () => ({ default: { post: mocks.post, get: mocks.get } }));

import * as fileApi from './file';
import { fileUrl, thumbUrl, deriveImage } from '@/utils/file/fileFormat';
import { APP_CONSTANTS } from '@/utils/constant';

describe('头像库文件访问地址', () => {
  it('历史七牛记录缺少 CDN 时补齐站点访问域名', () => {
    expect(fileUrl({ storagePath: 'qingsi/avatar/a.webp', thirdPartyName: 3 }))
      .toBe(`${APP_CONSTANTS.qiniuDownload.replace(/\/+$/, '')}/qingsi/avatar/a.webp`);
  });
  it('优先使用记录自身的 CDN 并统一斜杠', () => {
    expect(fileUrl({ storagePath: '/a.jpg', cdnDomain: 'https://cdn.example.com/', thirdPartyName: 3 }))
      .toBe('https://cdn.example.com/a.jpg');
  });
  it.each(['https://external.example.com/a.jpg', '//external.example.com/a.jpg'])(
    '完整地址 %s 不重复拼接域名', storagePath => {
      expect(fileUrl({ storagePath, cdnDomain: 'https://cdn.example.com', thirdPartyName: 3 })).toBe(storagePath);
    });
  it('本地或未知存储不套用七牛域名，保留根路径', () => {
    expect(fileUrl({ storagePath: '/uploads/a.jpg', thirdPartyName: 1 })).toBe('/uploads/a.jpg');
    expect(fileUrl({ storagePath: 'unknown/a.jpg' })).toBe('unknown/a.jpg');
    expect(fileUrl({ storagePath: '', thirdPartyName: 3 })).toBe('');
  });
  it('七牛缩略图使用完整地址，GIF保持原图', () => {
    const file = { id: '1', storagePath: 'avatar/a.webp', thirdPartyName: 3, mimeType: 'image/webp' };
    expect(thumbUrl(file, 112)).toBe(`${fileUrl(file)}?imageView2/2/w/112/q/75`);
    expect(thumbUrl({ ...file, mimeType: 'image/gif' })).toBe(fileUrl(file));
  });
  it('优先消费后端已下发的 variants（不再前端重派生）', () => {
    const file = { id: '1', storagePath: 'article-cover/202611/a.png',
      cdnDomain: 'https://img.soberup.top/file/', thirdPartyName: 7, mimeType: 'image/png',
      variants: { thumb: 'https://img.soberup.top/file/article-cover/202611/a.png?width=320&fallback=original' } };
    expect(thumbUrl(file, 999)).toBe(file.variants!.thumb);
  });
  it('cfbed 行缩略图无 variants 时兜底用 ?width&fallback，不残留七牛 imageView2', () => {
    const file = { id: '1', storagePath: 'avatar/202611/a.png',
      cdnDomain: 'https://img.soberup.top/file/', thirdPartyName: 7, mimeType: 'image/png' };
    const url = thumbUrl(file, 200);
    expect(url).toBe(`${fileUrl(file)}?width=200&fallback=original`);
    expect(url).not.toContain('imageView2');
    expect(url).not.toContain('fit=');
    expect(thumbUrl({ ...file, mimeType: 'image/gif' }, 200)).toBe(fileUrl(file));
  });
  it('登记原宽不大于请求宽时免派生回原图（cfbed 重编码只会膨胀）', () => {
    const file = { id: '1', storagePath: 'avatar/202611/a.png',
      cdnDomain: 'https://img.soberup.top/file/', thirdPartyName: 7, mimeType: 'image/png', width: 160 };
    expect(thumbUrl(file, 480)).toBe(fileUrl(file));
    expect(thumbUrl({ ...file, width: 480 }, 480)).toBe(fileUrl(file));
    expect(thumbUrl({ ...file, width: 1600 }, 480)).toBe(`${fileUrl(file)}?width=480&fallback=original`);
    const qiniu = { id: '2', storagePath: 'avatar/a.webp', thirdPartyName: 3, mimeType: 'image/webp', width: 100 };
    expect(thumbUrl(qiniu, 112)).toBe(fileUrl(qiniu));
  });
  it('deriveImage 对 /file/ 图床地址用 ?width&fallback，历史七牛地址仍用 imageView2', () => {
    const cfbedUrl = 'https://img.soberup.top/file/article-cover/202611/a.png';
    expect(deriveImage(cfbedUrl, 240)).toBe(`${cfbedUrl}?width=240&fallback=original`);
    const qiniuUrl = 'https://img.soberup.top/qingsi/avatar/a.png';
    expect(deriveImage(qiniuUrl, 240)).toContain('imageView2/2/w/240');
  });
});

const ADMIN = { authScope: 'admin' };

beforeEach(() => {
  mocks.post.mockReset();
  mocks.get.mockReset();
  mocks.post.mockResolvedValue({ code: 200, data: {} });
});

describe('file 模块 API', () => {
  it('媒体库列表走 /file/admin/list 并透传筛选条件', async () => {
    const page = { list: [{ id: '1', storagePath: 'a.jpg' }], total: 1, page: 1, pageSize: 10 };
    mocks.post.mockResolvedValue({ code: 200, data: page });

    const result = await fileApi.listFiles({ current: 2, size: 20, scene: 'avatar', keyword: 'a.jpg' });

    expect(mocks.post).toHaveBeenCalledWith('/file/admin/list',
      { current: 2, size: 20, scene: 'avatar', keyword: 'a.jpg' }, ADMIN);
    expect(result).toBe(page);
  });

  it('我的图片走 C 端 /file/my/list，使用 web 会话', async () => {
    const page = { list: [{ id: '7', storagePath: 'me/a.png' }], total: 1, page: 1, pageSize: 24 };
    mocks.post.mockResolvedValue({ code: 200, data: page });

    const result = await fileApi.listMyFiles({ current: 1, size: 24, scene: 'avatar' });

    expect(mocks.post).toHaveBeenLastCalledWith('/file/my/list',
      { current: 1, size: 24, scene: 'avatar' }, { authScope: 'web' });
    expect(result).toBe(page);
  });

  it('详情使用 GET /file/detail/{id}', async () => {
    const detail = { id: '9', storagePath: 'a.jpg', visitPath: 'http://cdn/a.jpg' };
    mocks.get.mockResolvedValue({ code: 200, data: detail });

    const result = await fileApi.getFileDetail('9');

    expect(mocks.get).toHaveBeenCalledWith('/file/detail/9', {}, ADMIN);
    expect(result).toBe(detail);
  });

  it('删除默认软删，force=true 时永久删除', async () => {
    await fileApi.deleteFile({ id: '3' });
    expect(mocks.post).toHaveBeenLastCalledWith('/file/admin/delete', { id: '3', force: false }, ADMIN);

    await fileApi.deleteFile({ id: '3', force: true });
    expect(mocks.post).toHaveBeenLastCalledWith('/file/admin/delete', { id: '3', force: true }, ADMIN);
  });

  it('编辑元信息透传文件名与场景', async () => {
    const item = { id: '3', originalName: 'b.png', scene: 'avatar' };
    mocks.post.mockResolvedValue({ code: 200, data: item });

    const result = await fileApi.updateFile({ id: '3', originalName: 'b.png', scene: 'avatar' });

    expect(mocks.post).toHaveBeenLastCalledWith('/file/admin/update',
      { id: '3', originalName: 'b.png', scene: 'avatar' }, ADMIN);
    expect(result).toBe(item);
  });

  it('回收站列表与恢复', async () => {
    await fileApi.listRecycleFiles({ current: 1, size: 10 });
    expect(mocks.post).toHaveBeenLastCalledWith('/file/recycle/list', { current: 1, size: 10 }, ADMIN);

    await fileApi.restoreFile('5');
    expect(mocks.post).toHaveBeenLastCalledWith('/file/recycle/restore', { id: '5' }, ADMIN);
  });

  it('孤儿扫描默认只读且前缀为空、上限 1000', async () => {
    await fileApi.scanFileOrphans();
    expect(mocks.post).toHaveBeenLastCalledWith('/file/orphan/scan',
      { prefix: '', limit: 1000, dryRun: true }, ADMIN);
  });

  it('孤儿扫描透传前缀与上限', async () => {
    await fileApi.scanFileOrphans({ prefix: 'avatar/', limit: 50 });
    expect(mocks.post).toHaveBeenLastCalledWith('/file/orphan/scan',
      { prefix: 'avatar/', limit: 50, dryRun: true }, ADMIN);
  });

  it('补登记默认预演，显式关闭后写入', async () => {
    await fileApi.backfillFileOrphans({ keys: ['a.jpg'] });
    expect(mocks.post).toHaveBeenLastCalledWith('/file/orphan/backfill',
      { keys: ['a.jpg'], dryRun: true }, ADMIN);

    await fileApi.backfillFileOrphans({ keys: ['a.jpg'], dryRun: false });
    expect(mocks.post).toHaveBeenLastCalledWith('/file/orphan/backfill',
      { keys: ['a.jpg'], dryRun: false }, ADMIN);
  });

  it('封面引用回填默认预演，显式关闭后写入', async () => {
    await fileApi.backfillArticleCovers();
    expect(mocks.post).toHaveBeenLastCalledWith('/file/backfill/article-cover',
      { dryRun: true }, ADMIN);

    await fileApi.backfillArticleCovers({ dryRun: false });
    expect(mocks.post).toHaveBeenLastCalledWith('/file/backfill/article-cover',
      { dryRun: false }, ADMIN);
  });

  it('未引用清单透传天数', async () => {
    await fileApi.listUnreferencedFiles({ current: 1, size: 10, days: 30, scene: 'moment' });
    expect(mocks.post).toHaveBeenLastCalledWith('/file/unreferenced/list',
      { current: 1, size: 10, days: 30, scene: 'moment' }, ADMIN);
  });

  it('批量清理默认预演、软删', async () => {
    mocks.post.mockResolvedValue({ code: 200, data: { dryRun: true, deleted: 0, skipped: 0 } });
    const result = await fileApi.batchFiles({ ids: ['1', '2'] });

    expect(mocks.post).toHaveBeenLastCalledWith('/file/batch',
      { ids: ['1', '2'], dryRun: true, force: false }, ADMIN);
    expect(result.deleted).toBe(0);
  });

  it('批量清理可切换为永久删除', async () => {
    await fileApi.batchFiles({ ids: ['1'], dryRun: false, force: true });
    expect(mocks.post).toHaveBeenLastCalledWith('/file/batch',
      { ids: ['1'], dryRun: false, force: true }, ADMIN);
  });

  it('引用查询与绑定解绑', async () => {
    await fileApi.listFileRefs({ fileId: '7', current: 1, size: 50 });
    expect(mocks.post).toHaveBeenLastCalledWith('/file/ref/list',
      { fileId: '7', current: 1, size: 50 }, ADMIN);

    await fileApi.bindFileRef({ fileId: '7', bizType: 2, bizId: '100', bizField: 'cover' });
    expect(mocks.post).toHaveBeenLastCalledWith('/file/ref/bind',
      { fileId: '7', bizType: 2, bizId: '100', bizField: 'cover' }, ADMIN);

    await fileApi.unbindFileRef({ fileId: '7', bizType: 2, bizId: '100' });
    expect(mocks.post).toHaveBeenLastCalledWith('/file/ref/unbind',
      { fileId: '7', bizType: 2, bizId: '100' }, ADMIN);
  });

  it('引用接口可选 scope 透传（后端 EITHER，C 端可传 web）', async () => {
    const WEB = { authScope: 'web' };
    await fileApi.listFileRefs({ fileId: '7', current: 1, size: 10 }, 'web');
    expect(mocks.post).toHaveBeenLastCalledWith('/file/ref/list',
      { fileId: '7', current: 1, size: 10 }, WEB);

    await fileApi.bindFileRef({ fileId: '7', bizType: 2, bizId: '100', bizField: 'cover' }, 'web');
    expect(mocks.post).toHaveBeenLastCalledWith('/file/ref/bind',
      { fileId: '7', bizType: 2, bizId: '100', bizField: 'cover' }, WEB);

    await fileApi.unbindFileRef({ fileId: '7', bizType: 2, bizId: '100' }, 'web');
    expect(mocks.post).toHaveBeenLastCalledWith('/file/ref/unbind',
      { fileId: '7', bizType: 2, bizId: '100' }, WEB);
  });

  it('请求失败向上抛出，交由调用方处理', async () => {
    mocks.get.mockRejectedValue(new Error('文件不存在'));
    await expect(fileApi.getFileDetail('404')).rejects.toThrow('文件不存在');
  });
});
