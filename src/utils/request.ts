import axios from 'axios'
import type { AxiosRequestConfig } from 'axios'
import qs from 'qs'
import { TIMEOUT } from '@/constant/index.js'
import { installSessionPolicy } from '@/auth/requestPolicy'

export interface ApiResponse<T = any> {
  code: number
  msg: string
  data: T
  [key: string]: any
}
export interface RequestOptions extends AxiosRequestConfig {}
export interface UploadOptions { onProgress?: (progressEvent: any) => void }

const request = axios.create({
  baseURL: import.meta.env.VITE_BASE_URL,
  timeout: TIMEOUT.DEFAULT,
  withCredentials: false,
})
installSessionPolicy(request)

// 第三方上传不使用博客的认证拦截器，也不按 R 信封解包。
const externalUpload = axios.create({ timeout: 60000, withCredentials: false })

/** 默认匿名；业务包装必须显式指定 authScope，不按 URL 或当前页面推断身份。 */
export default {
  async image(url: string, options: RequestOptions): Promise<Blob> {
    const res = await request.get<Blob>(url, { ...options, responseType: 'blob' })
    return res.data
  },
  async post<T = any>(url: string, params: Record<string, any> = {},
    options: RequestOptions = {}, json = true): Promise<ApiResponse<T>> {
    const config = { ...options, headers: { ...options.headers } }
    if (!json) config.headers['Content-Type'] = 'application/x-www-form-urlencoded;charset=UTF-8'
    const res = await request.post<ApiResponse<T>>(url, json ? params : qs.stringify(params), config)
    return res.data
  },
  async get<T = any>(url: string, params: Record<string, any> = {},
    options: RequestOptions = {}): Promise<ApiResponse<T>> {
    const res = await request.get<ApiResponse<T>>(url, { ...options, params })
    return res.data
  },
  async put<T = any>(url: string, params: Record<string, any> = {},
    options: RequestOptions = {}): Promise<ApiResponse<T>> {
    const res = await request.put<ApiResponse<T>>(url, params, { ...options })
    return res.data
  },
  async delete<T = any>(url: string, params: Record<string, any> = {},
    options: RequestOptions = {}): Promise<ApiResponse<T>> {
    const res = await request.delete<ApiResponse<T>>(url, { ...options, params })
    return res.data
  },
  async upload<T = any>(url: string, data: FormData,
    options: RequestOptions = {}, upload: UploadOptions = {}): Promise<ApiResponse<T>> {
    const res = await request.post<ApiResponse<T>>(url, data, {
      timeout: 60000,
      ...options,
      onUploadProgress: event => {
        if (event.total) (event as any).percent = event.loaded / event.total * 100
        upload.onProgress?.(event)
      },
    })
    return res.data
  },
  async uploadQiniu<T = any>(url: string, data: FormData): Promise<T> {
    const res = await externalUpload.post<T>(url, data, { headers: { Authorization: undefined } })
    return res.data
  },
}
