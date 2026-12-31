import { createPinia, setActivePinia } from 'pinia'
import { expect, it } from 'vitest'
import { useWebInfoStore } from './webInfo'

it('兼容公告和封面字符串及数组，单项格式错误不阻塞其他配置', () => {
  setActivePinia(createPinia())
  const site = useWebInfoStore()
  const base = { webName: '测试站', webTitle: '青肆🌱', footer: '', backgroundImage: '', avatar: '' }
  site.loadWebInfo({ ...base, notices: [], randomCover: '["a","b"]' })
  expect(site.webInfo.notices).toEqual([])
  expect(site.webInfo.randomCover).toEqual(['a', 'b'])
  expect(site.webInfo.webTitle).toEqual(['青', '肆', '🌱'])
  site.loadWebInfo({ ...base, notices: '["公告",null]', randomCover: '[' })
  expect(site.webInfo.notices).toEqual(['公告'])
  expect(site.webInfo.randomCover).toEqual([])
  expect(site.webInfo.webName).toBe('测试站')
})
