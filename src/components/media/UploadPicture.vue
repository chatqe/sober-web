<template>
  <div>
    <el-upload
      class="upload-demo"
      ref="uploadRef"
      multiple
      drag
      :action="$constant.qiniuUrl"
      :on-change="handleChange"
      :before-upload="beforeUpload"
      :on-success="handleSuccess"
      :on-error="handleError"
      :on-remove="handleRemove"
      :http-request="customUpload"
      :list-type="listType"
      :accept="accept"
      :limit="maxNumber"
      :auto-upload="false">
      <div class="el-upload__text">
        <svg viewBox="0 0 1024 1024" width="40" height="40">
          <path
            d="M666.2656 629.4528l-113.7664-112.4864c-20.7872-20.5824-54.3232-20.5312-75.1104 0.1024l-113.3056 112.4864c-20.8896 20.736-21.0432 54.528-0.256 75.4688 20.736 20.8896 54.528 21.0432 75.4688 0.256l22.6304-22.4256v189.5936c0 29.44 23.9104 53.3504 53.3504 53.3504s53.3504-23.9104 53.3504-53.3504v-189.5424l22.6816 22.4256a53.1456 53.1456 0 0 0 37.5296 15.4112c13.7728 0 27.4944-5.2736 37.9392-15.8208 20.6336-20.9408 20.4288-54.7328-0.512-75.4688z"
            fill="#FFE37B"></path>
          <path
            d="M820.992 469.504h-5.376c-3.072-163.328-136.3456-294.8096-300.4416-294.8096S217.856 306.1248 214.784 469.504H209.408c-100.7104 0-182.3744 81.664-182.3744 182.3744s81.664 182.3744 182.3744 182.3744h209.7664V761.856c-30.208 5.5808-62.464-3.3792-85.6576-26.7264-37.3248-37.5808-37.0688-98.5088 0.512-135.7824l113.3056-112.4864c37.2224-36.9664 97.8432-37.0176 135.168-0.1536l113.7664 112.4864c18.2272 18.0224 28.3648 42.0864 28.5184 67.7376 0.1536 25.6512-9.728 49.8176-27.7504 68.0448a95.40096 95.40096 0 0 1-68.3008 28.5184c-5.9392 0-11.776-0.512-17.5104-1.5872v72.3456h209.7664c100.7104 0 182.3744-81.664 182.3744-182.3744S921.7024 469.504 820.992 469.504z"
            fill="#8C7BFD"></path>
        </svg>
        <div>拖拽上传 / 点击上传</div>
      </div>
      <template v-if="listType === 'picture'" #tip>
        <div class="el-upload__tip">
          一次最多上传{{maxNumber}}张图片，且每张图片不超过{{maxSize}}M！
        </div>
      </template>
      <template v-else #tip>
        <div class="el-upload__tip">
          一次最多上传{{maxNumber}}个文件，且每个文件不超过{{maxSize}}M！
        </div>
      </template>

    </el-upload>

    <div style="text-align: center;margin-top: 20px">
      <el-button type="success" style="font-size: 12px" @click="submitUpload">
        上传
      </el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, inject } from 'vue';
import { ElMessage } from 'element-plus';
import type { UploadRequestOptions } from 'element-plus';
import { isCancel } from 'axios';
import { uploadApi } from '@/api/index.js';
import { resolveUploadName } from '@/utils/file/uploadName';
import { useAuthStore } from '@/stores/modules/auth';
import type { SessionScope } from '@/auth/types';
import type { MediaUploadResult } from '@/api/modules/upload';

// 定义接口
interface AppConstants {
  qiniuUrl: string;
  qiniuDownload: string;
  [key: string]: any;
}

interface UploadFile {
  name: string;
  size: number;
  raw: File;
  type: string;
  [key: string]: any;
}

interface UploadProps {
  scope: SessionScope;
  prefix: string;
  listType?: string;
  storeType?: string;
  accept?: string;
  maxSize?: number;
  maxNumber?: number;
  /** 按文件 MIME 将 scene 分流到 media-video/media-audio，其余回退 prefix（默认关） */
  sceneByType?: boolean;
  /** 上传命名（可选）：仅作展示名，且仅单文件上传生效；批量保留各自原名 */
  fileName?: string;
}

// 定义props
const props = withDefaults(defineProps<UploadProps>(), {
  prefix: "",
  listType: "picture",
  storeType: () => localStorage.getItem("defaultStoreType") || "",
  accept: "image/*",
  maxSize: 5,
  maxNumber: 5,
  sceneByType: false,
  fileName: ''
});

// 定义emits
const emit = defineEmits<{
  (e: 'addPicture', url: string): void;
}>();

// 获取实例和全局属性
const uploadRef = ref<any>(null);
const $constant = inject<AppConstants>('$constant')!

// 使用Pinia状态管理
const auth = useAuthStore();
let disposed = false;
onBeforeUnmount(() => { disposed = true; });

// 提交上传
function submitUpload(): void {
  uploadRef.value.submit();
}

// 依据文件 MIME 决定 scene：开启 sceneByType 时视频/音频分别归 media-video/media-audio，其余用 prefix
function sceneOf(file: File): string {
  if (!props.sceneByType) return props.prefix;
  const type = file.type || '';
  if (type.startsWith('video/')) return 'media-video';
  if (type.startsWith('audio/')) return 'media-audio';
  return props.prefix;
}

// 自定义上传
function customUpload(options: UploadRequestOptions): Promise<MediaUploadResult> {
  return uploadApi.uploadMedia(options.file, props.scope, sceneOf(options.file), props.storeType,
    $constant.qiniuUrl, $constant.qiniuDownload, {
      fileName: resolveUploadName(props.fileName, uploadRef.value?.uploadFiles?.length ?? 1),
      onProgress: options.onProgress,
      onCompressed: ({ originalSize, size }) => {
        if (disposed) return;
        ElMessage.info(`已压缩：${formatSize(originalSize)} → ${formatSize(size)}`);
      }
    });
}

// 体积展示：超过 1MB 用 MB，否则用 KB
function formatSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)}MB`;
  return `${Math.max(1, Math.round(bytes / 1024))}KB`;
}

// 文件上传成功时的钩子
function handleSuccess(response: MediaUploadResult): void {
  if (!disposed && auth.matches(response.snapshot)) emit('addPicture', response.url);
}

// 处理错误
function handleError(err: any, file: UploadFile, fileList: UploadFile[]): void {
  if (disposed || isCancel(err)) return;
  ElMessage({
    message: err?.message || '上传失败',
    type: "error"
  });
}

// el-upload 的 before-upload 接收原始 File，拖入文件时也应核对媒体类型。
function beforeUpload(file: File): boolean | void {
  const kind = props.accept === 'audio/*' ? 'audio' : props.accept === 'image/*' ? 'image' : '';
  if (kind && file.type && !file.type.startsWith(kind + '/')) {
    ElMessage({ message: kind === 'audio' ? '仅支持音频文件' : '仅支持图片文件', type: 'warning' });
    return false;
  }
  return;
}

// 文件列表移除文件时的钩子
function handleRemove(file: UploadFile, fileList: UploadFile[]): void {
  // 可以添加移除文件时的逻辑
}

// 添加文件、上传成功和上传失败时都会被调用
function handleChange(file: UploadFile, fileList: UploadFile[]): void {
  let flag = false;

  if (file.size > props.maxSize * 1024 * 1024) {
    ElMessage({
      message: "文件最大为" + props.maxSize + "M！",
      type: "warning"
    });
    flag = true;
  }

  if (flag && fileList.length > 0) {
    fileList.splice(fileList.length - 1, 1);
  }
}

// 生命周期钩子
onMounted((): void => {
  // 组件挂载后的逻辑
});
</script>

<style scoped>

</style>
