import axios from 'axios';
import type { AxiosRequestConfig, AxiosError } from 'axios';
import { installSessionPolicy } from '@/auth/requestPolicy';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const baseURL = (import.meta as any).env.VITE_BASE_URL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const webUrl = (import.meta as any).env.VITE_WEB_URL;

// 创建独立axios实例，避免循环依赖
const http = axios.create({
    baseURL,
    timeout: 10000,
    withCredentials: false
});

installSessionPolicy(http);

/**
 * 条件类型：从 R<T> 中提取 data 字段的实际类型。
 * 要求同时存在 code 和 data 才剥壳，防止误伤有 data 字段的业务类型。
 */
type UnwrapR<T> = T extends { code?: number; data?: infer U } ? NonNullable<U> : T

/**
 * Orval mutator
 * - 运行时：剥掉 R 信封，返回业务数据
 * - 类型上：UnwrapR<T> 把 R<T> 自动推导为 T
 */
export const handleResponse = <T>(config: AxiosRequestConfig, options?: AxiosRequestConfig): Promise<UnwrapR<T>> => {
    return http.request({ ...config, ...options, headers: { ...config.headers, ...options?.headers } }).then(({ data }) => {
        return (data as { code?: number; data?: UnwrapR<T> })?.data as UnwrapR<T>;
    });
};

/**
 * 错误类型导出
 * 供 orval 生成的代码使用
 */
export type ErrorType<Error> = AxiosError<Error>;

/**
 * 请求体类型导出
 * 供 orval 生成的代码使用
 */
export type BodyType<BodyData> = BodyData;

/**
 * API错误处理函数
 * 统一处理API错误，格式化错误信息
 * @param error - 错误对象
 */
export function handleError(error: unknown): never {
    if (error instanceof Error) {
        const axiosError = error as AxiosError;

        if (axiosError.response) {
            const { status, data, config } = axiosError.response;
            console.error(`[API Error] ${status}`, {
                url: config?.url,
                method: config?.method,
                data,
            });
        } else if (axiosError.request) {
            console.error('[API Error] 无响应', {
                url: axiosError.config?.url,
                method: axiosError.config?.method,
            });
        } else {
            console.error('[API Error] 请求配置错误:', axiosError.message);
        }
    } else {
        console.error('[API Error] 未知错误:', error);
    }

    throw error;
}
