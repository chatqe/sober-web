import {createApp} from 'vue'
import pinia from './stores/index'
// import './style.css1'
import './assets/css/color.css'
import './assets/css/animation.css'
import './assets/css/index.css'
import 'element-plus/dist/index.css'
// Element Plus 暗色变量：必须排在基础样式之后，html.dark 时生效（载体由 uiStore.applyTheme 同步）
import 'element-plus/theme-chalk/dark/css-vars.css'
import '@/style/el-custom.scss'
import '@/style/pro-form.scss'
import App from './App.vue'
import router from "./router/index"
import {commonUtils} from './utils/common'
import {APP_CONSTANTS} from './utils/constant'
import { useAuthStore } from './stores/modules/auth'
import { installSessionLifecycle } from './auth/lifecycle'

const app = createApp(App)

// 注入全局属性 $common 和 $constant，供组件模板和 inject 使用
app.config.globalProperties.$common = commonUtils
app.config.globalProperties.$constant = APP_CONSTANTS
app.provide('$common', commonUtils)
app.provide('$constant', APP_CONSTANTS)

app.use(pinia)
useAuthStore(pinia).initialize()
const disposeSessionLifecycle = installSessionLifecycle(router)
if (import.meta.hot) import.meta.hot.dispose(disposeSessionLifecycle)
app.use(router).mount('#app')
