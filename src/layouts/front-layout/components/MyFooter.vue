<template>
  <footer v-show="visible" class="app-footer">
    <div v-if="webInfo.footer" class="footer-box footer-title">{{ webInfo.footer }}</div>
    <div class="footer-box icp">Powered By<a href="https://soberup.top" target="_blank" rel="noopener noreferrer"> SoberUP </a></div>
    <div class="footer-box">© {{ currentYear }} {{ webInfo.webName }}</div>
  </footer>
</template>

<script setup lang="ts">
import {computed} from 'vue';
import {useWebInfoStore} from '@/stores';

withDefaults(defineProps<{
  gradDir?: string
  visible?: boolean
}>(), {
  gradDir: 'to bottom',
  visible: true
})

// 版权行动态年份，避免写死年份过期
const currentYear = new Date().getFullYear();

// 从Pinia获取站点信息（footer 文案、站点名）
const webInfoStore = useWebInfoStore();
const webInfo = computed(() => webInfoStore.webInfo);

</script>

<style scoped>
.app-footer {
  --grad-dir: v-bind(gradDir);
  min-height: 190px;
  position: relative; /* 让伪元素以它做定位基准 */
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  /* 顶部 padding 吸收原 .footer-box translateY(25px) 的下移量，保持视觉位置不变 */
  padding: 41px 24px 16px;
  color: var(--fontColor); /* 语义文字色，明暗主题自适应 */
  overflow: hidden; /* 防止渐变溢出 */
  isolation: isolate; /* 圈定堆叠上下文，子元素 z-index 不外溢、也不被外层伪元素遮住 */
}

/* 页面背景色→透明 遮罩层（压住上方内容延伸，浅色/深色各用各的 --background） */
.app-footer::before {
  content: '';
  position: absolute;
  inset: 0;
  background-image: linear-gradient(var(--grad-dir), var(--background) 5%, transparent 100%);
  z-index: 1; /* 盖住背景层，但低于文字 */
  pointer-events: none;
}

.footer-box {
  position: relative; /* 提升层级，确保在遮罩之上 */
  z-index: 2;
  margin: 4px 0;
  font-size: 14px;
}

.footer-title {
  padding-top: 10px;
  font-size: 16px;
}

.icp, .icp a {
  color: var(--maxGreyFont);
  font-size: 13px;
}

.icp {
  padding-top: 10px;
  padding-bottom: 10px;
}

.icp a {
  text-decoration: none;
  transition: color 0.3s;
}

.icp a:hover {
  color: var(--themeBackground); /* 悬停强调色，替代原先变背景色的“隐形”反馈 */
}

/* 动效无障碍降级 */
@media (prefers-reduced-motion: reduce) {
  .icp a {
    transition: none;
  }
}
</style>
