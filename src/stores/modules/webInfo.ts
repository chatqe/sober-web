import {defineStore} from 'pinia'
import {ref} from 'vue'

// 定义网站信息接口
interface WebInfo {
  webName: string;
  webTitle: string[];
  notices: any[];
  randomCover: any[];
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
  notices?: string;
  randomCover?: string;
  backgroundSource?: string;
  footer: string;
  backgroundImage: string;
  avatar: string;
  [key: string]: any;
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
                webTitle: webInfoData.webTitle ? webInfoData.webTitle.split('') : [],
                notices: webInfoData.notices ? JSON.parse(webInfoData.notices) : [],
                randomCover: webInfoData.randomCover ? JSON.parse(webInfoData.randomCover) : []
            }
            webInfo.value = processedWebInfo
        }

        return {
            webInfo,
            loadWebInfo
        }
})
