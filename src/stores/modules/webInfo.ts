import {defineStore} from 'pinia'
import {ref} from 'vue'

// 定义网站信息接口
interface WebInfo {
  webName: string;
  webTitle: string[];
  notices: string[];
  randomCover: string[];
  /** 后台"前台背景来源"：builtin|randomCover|single|gradient；老后端缺字段时由 resolveBackground 回退 builtin */
  backgroundSource?: string;
  footer: string;
  backgroundImage: string;
  avatar: string;
  [key: string]: any;
}

// 定义原始网站信息数据接口
interface WebInfoData {
  webName: string;
  webTitle?: string;
  notices?: string | string[];
  randomCover?: string | string[];
  backgroundSource?: string;
  footer: string;
  backgroundImage: string;
  avatar: string;
  [key: string]: any;
}

// 接口通常传 JSON 字符串，也兼容已解码数组。异常字段不影响站点其他配置。
function stringList(raw: unknown): string[] {
  if (typeof raw === 'string') {
    try { raw = JSON.parse(raw) } catch { return [] }
  }
  return Array.isArray(raw) ? raw.filter((item): item is string => typeof item === 'string' && !!item.trim()) : []
}

export const useWebInfoStore = defineStore('webInfo', () => {

        const webInfo = ref<WebInfo>({
            webName: "",
            webTitle: [],
            notices: [],
            randomCover: [],
            footer: "",
            backgroundImage: "",
            avatar: ""
        })

        const loadWebInfo = (webInfoData: WebInfoData): void => {
            const processedWebInfo: WebInfo = {
                ...webInfoData,
                webTitle: typeof webInfoData.webTitle === 'string' ? Array.from(webInfoData.webTitle) : [],
                notices: stringList(webInfoData.notices),
                randomCover: stringList(webInfoData.randomCover)
            }
            webInfo.value = processedWebInfo
        }

        return {
            webInfo,
            loadWebInfo
        }
})
