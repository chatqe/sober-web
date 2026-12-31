import { describe, expect, it } from 'vitest'
import { parseMusicSource } from './musicSource'

describe('音乐来源', () => {
  it.each([
    ['netease', '9007199254740993123', 'https://music.163.com/playlist?id=9007199254740993123'],
    ['qq', '123456789', 'https://y.qq.com/n/ryqq/playlist/123456789'],
    ['spotify', '0123456789abcdefghijAB', 'https://open.spotify.com/playlist/0123456789abcdefghijAB'],
  ] as const)('从 %s 歌单 ID 生成可回显的公开网址', (platform, id, url) => {
    const source = parseMusicSource('  ' + id + ' ', platform)
    expect(source).toMatchObject({ url, playlistId: id, platform })
    expect(parseMusicSource(url)).toEqual(source)
    if (platform === 'qq') expect(source?.embed).toBeUndefined()
    else expect(source?.embed).toContain(id)
  })

  it('兼容分享链接，去掉分享者信息和多余参数', () => {
    const playlist = parseMusicSource('https://music.163.com/#/playlist?id=987&userid=12')
    expect(playlist?.embed).toBe('https://music.163.com/outchain/player?type=0&id=987&auto=0&height=430')
    expect(parseMusicSource('https://y.qq.com/n/yqq/playlist/567.html?x=1')?.playlistId).toBe('567')
    expect(parseMusicSource('https://i.y.qq.com/n2/m/share/taoge.html?id=567&foo=1')?.playlistId).toBe('567')
    expect(parseMusicSource('https://open.spotify.com/intl-zh/playlist/0123456789abcdefghijAB?si=12')?.url)
      .toBe('https://open.spotify.com/playlist/0123456789abcdefghijAB')
  })

  it('拒绝错配平台、无效编号、网页代码和非音频平台链接', () => {
    for (const value of ['0', 'abc', '-1', '1&auto=1', 'https://music.163.com/song?id=4',
      'https://music.163.com/#//%', 'https://music.163.com/#//example.invalid/playlist?id=123',
      'https://y.qq.com/n/ryqq/playlist/4', 'https://music.163.com.example.invalid/playlist?id=4']) {
      expect(parseMusicSource(value, 'netease')).toBeNull()
    }
    expect(parseMusicSource('abc', 'spotify')).toBeNull()
    expect(parseMusicSource('https://open.spotify.com/track/a', 'audio')).toBeNull()
    for (const value of ['', 'javascript:void(0)', '//example.invalid/x', 'data:a', '<iframe>', 'https://x@y.invalid/music']) {
      expect(parseMusicSource(value)).toBeNull()
    }
  })

  it('自管音频保留站内路径、绝对地址和文件参数', () => {
    for (const url of ['/uploads/demo.ogg', 'https://example.invalid/music?demo=1']) {
      expect(parseMusicSource(url, 'audio')).toEqual({ platform: 'audio', url })
    }
  })
})
