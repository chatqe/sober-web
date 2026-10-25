import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { compressImage } from './compressImage'

/** 可控的 OffscreenCanvas 替身：记录尺寸并返回指定体积/类型的 Blob。 */
class FakeOffscreenCanvas {
  static outputSize = 120 * 1024
  /** 内核不支持的编码：命中时按 PNG 返回，模拟 convertToBlob 回退。 */
  static unsupported: string[] = []
  static calls: Array<{ type: string; width: number; height: number }> = []

  width: number
  height: number

  constructor(width: number, height: number) {
    this.width = width
    this.height = height
  }

  getContext() {
    return { imageSmoothingQuality: 'high', drawImage: vi.fn() }
  }

  async convertToBlob({ type }: { type: string }) {
    FakeOffscreenCanvas.calls.push({ type, width: this.width, height: this.height })
    const actual = FakeOffscreenCanvas.unsupported.includes(type) ? 'image/png' : type
    return new Blob([new Uint8Array(FakeOffscreenCanvas.outputSize)], { type: actual })
  }
}

const bigFile = (name = 'big.jpg', type = 'image/jpeg', bytes = 400 * 1024) =>
  new File([new Uint8Array(bytes)], name, { type })

const stubBitmap = (width: number, height: number) => {
  const bitmap = { width, height, close: vi.fn() }
  vi.stubGlobal('createImageBitmap', vi.fn(async () => bitmap))
  return bitmap
}

describe('compressImage', () => {
  beforeEach(() => {
    FakeOffscreenCanvas.outputSize = 120 * 1024
    FakeOffscreenCanvas.unsupported = []
    FakeOffscreenCanvas.calls = []
    vi.stubGlobal('OffscreenCanvas', FakeOffscreenCanvas)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('长边超过上限时等比缩放并转 WebP', async () => {
    stubBitmap(4000, 2000)
    const file = bigFile()

    const result = await compressImage(file)

    expect(result.compressed).toBe(true)
    expect(result.width).toBe(2560)
    expect(result.height).toBe(1280)
    expect(result.file.type).toBe('image/webp')
    expect(result.file.name).toBe('big.webp')
    expect(result.size).toBe(120 * 1024)
    expect(result.originalSize).toBe(file.size)
    expect(FakeOffscreenCanvas.calls[0]).toMatchObject({ type: 'image/webp', width: 2560, height: 1280 })
  })

  it('小于阈值直接跳过', async () => {
    stubBitmap(4000, 2000)
    const file = bigFile('small.jpg', 'image/jpeg', 100 * 1024)

    const result = await compressImage(file)

    expect(result.compressed).toBe(false)
    expect(result.reason).toBe('skip-size')
    expect(result.file).toBe(file)
  })

  it('动图与非图片不压缩', async () => {
    stubBitmap(4000, 2000)

    expect((await compressImage(bigFile('a.gif', 'image/gif'))).reason).toBe('skip-type')
    expect((await compressImage(bigFile('a.pdf', 'application/pdf'))).reason).toBe('skip-type')
    expect((await compressImage(bigFile('a.svg', 'image/svg+xml'))).reason).toBe('skip-type')
  })

  it('内核不支持 WebP 时 JPEG 回退 JPEG', async () => {
    stubBitmap(3000, 1000)
    FakeOffscreenCanvas.unsupported = ['image/webp']
    const file = bigFile()

    const result = await compressImage(file)

    expect(FakeOffscreenCanvas.calls.map(call => call.type)).toEqual(['image/webp', 'image/jpeg'])
    expect(result.file.type).toBe('image/jpeg')
    expect(result.file.name).toBe('big.jpg')
  })

  it('PNG 源在无 WebP 支持时保持 PNG', async () => {
    stubBitmap(3000, 1000)
    FakeOffscreenCanvas.unsupported = ['image/webp']
    const file = bigFile('shot.png', 'image/png')

    const result = await compressImage(file)

    expect(result.file.type).toBe('image/png')
    expect(result.file.name).toBe('shot.png')
  })

  it('压缩后体积未下降则保留原文件', async () => {
    stubBitmap(3000, 1000)
    FakeOffscreenCanvas.outputSize = 400 * 1024
    const file = bigFile()

    const result = await compressImage(file)

    expect(result.compressed).toBe(false)
    expect(result.reason).toBe('no-gain')
    expect(result.file).toBe(file)
    expect(result.width).toBe(2560)
  })

  it('解码失败时降级原图', async () => {
    vi.stubGlobal('createImageBitmap', vi.fn(async () => {
      throw new Error('decode failed')
    }))
    const file = bigFile()

    const result = await compressImage(file)

    expect(result.compressed).toBe(false)
    expect(result.reason).toBe('failed')
    expect(result.file).toBe(file)
  })

  it('内核缺少 createImageBitmap 时跳过', async () => {
    const file = bigFile()

    const result = await compressImage(file)

    expect(result.compressed).toBe(false)
    expect(result.reason).toBe('unsupported')
  })

  it('缺少 MIME 时按扩展名识别图片', async () => {
    stubBitmap(4000, 3000)
    const file = new File([new Uint8Array(400 * 1024)], 'photo.JPG', { type: '' })

    const result = await compressImage(file)

    expect(result.compressed).toBe(true)
    expect(result.file.name).toBe('photo.webp')
  })
})
