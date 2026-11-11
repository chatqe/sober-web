<template>
  <div class="page-container learning-sync">
    <section class="learning-sync-card">
      <header class="learning-sync-heading">
        <div>
          <p class="learning-sync-eyebrow">MAIMEMO · MANUAL SYNC</p>
          <h1>词表同步</h1>
          <p>先打开墨墨 App 完成学习并开启自动同步，再在这里手动获取今日词表。本页不会定时轮询，只在同步后本地倒计时 60 秒冷却。</p>
        </div>
        <router-link to="/admin/learning/accounts">切换墨墨账号 →</router-link>
      </header>

      <el-alert v-if="error" :title="error" :type="syncFailed ? 'warning' : 'error'" :closable="false" show-icon class="learning-sync-alert" />
      <div v-if="loading && !account" class="learning-sync-empty" role="status">正在读取当前学习账号…</div>
      <div v-else-if="!account && !error" class="learning-sync-empty">
        <h2>还没有选择墨墨账号</h2>
        <p>新增账号后，需在账号管理中明确设为当前账号。</p>
        <router-link to="/admin/learning/accounts">前往账号管理</router-link>
      </div>

      <template v-if="account">
        <div class="learning-sync-account">
          <div>
            <span class="learning-sync-label">当前账号</span>
            <h2>{{ account.name }}</h2>
            <p>最近同步：{{ formatBeijingTime(account.lastSyncAt) }}（北京时间） · {{ syncStatusLabel(account.lastSyncStatus) }}</p>
          </div>
          <div class="learning-sync-actions">
            <el-button :disabled="loading" @click="load">刷新状态</el-button>
            <el-button type="primary" :loading="loading && operation === 'sync'" :disabled="loading || syncBlocked || !account.id || !account.credentialConfigured" @click="sync">
              {{ loading && operation === 'sync' ? '正在同步…' : syncCooldownSeconds > 0 ? `请等待 ${syncCooldownSeconds} 秒` : '同步今日词表' }}
            </el-button>
          </div>
        </div>
        <p v-if="syncCooldownSeconds > 0" class="learning-sync-cooldown" role="status" aria-live="polite">
          冷却中，{{ syncCooldownSeconds }} 秒后可再次同步；倒计时结束前本页不会向后端发起同步请求。
        </p>
        <p v-if="account.lastSyncStatus === 'FAILED' && !syncFailed" class="learning-sync-warning" role="status">
          最近一次同步失败：{{ account.lastSyncMessage || '请检查墨墨 App 与账号凭据后重试。' }}
        </p>
        <p v-if="syncFailed" class="learning-sync-warning" role="status">本次同步未成功。下方如有词表，仍保留上次成功获取的快照。</p>
        <p class="learning-sync-hint">每个账号同步后需等待 60 秒才能再次请求；失败不会删除已有快照。</p>

        <template v-if="snapshot">
          <div class="learning-sync-snapshot-heading">
            <div><h2>{{ snapshot.studyDate }} 词表快照</h2><p>获取于 {{ formatBeijingTime(snapshot.syncedAt) }}（北京时间）</p></div>
            <el-tag>{{ snapshot.wordCount ?? 0 }} 词</el-tag>
          </div>
          <el-alert v-if="snapshot.limited" title="词表可能不完整：以下仅代表本次获取的单词，不代表今日全量。" type="warning" :closable="false" show-icon class="learning-sync-alert" />
          <dl class="learning-sync-stats">
            <div><dt>今日已完成 / 计划</dt><dd>{{ snapshot.finished ?? 0 }} / {{ snapshot.total ?? 0 }}</dd></div>
            <div><dt>学习时长</dt><dd>{{ formatStudyTime(snapshot.studyTimeMs) }}</dd></div>
            <div><dt>本次获取词数</dt><dd>{{ snapshot.wordCount ?? 0 }}</dd></div>
          </dl>
          <ul v-if="snapshot.words?.length" class="learning-sync-words">
            <li v-for="word in snapshot.words" :key="word.vocId">
              <strong>{{ word.spelling }}</strong>
              <span>{{ word.isNew ? '新词' : '复习' }} · {{ word.isFinished ? '已完成' : '待完成' }}</span>
            </li>
          </ul>
          <div v-else class="learning-sync-empty learning-sync-empty--compact">这份快照没有可展示的词项。</div>
        </template>
        <div v-else-if="!loading" class="learning-sync-empty">
          <h2>今天还没有有效词表</h2>
          <p>请先在墨墨 App 初始化今日学习并开启自动同步，再点击“同步今日词表”。没有快照不代表今日学习量为零。</p>
        </div>
      </template>
    </section>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { learningAdminApi } from '@/api/modules/learning'
import { formatBeijingTime, formatStudyTime, syncStatusLabel, useLearningContext } from '@/composables/useLearningContext'

const { account, snapshot, loading, error, operation, syncFailed, syncBlocked, syncCooldownSeconds, load, sync } = useLearningContext(learningAdminApi.context, learningAdminApi.syncAccount)
onMounted(load)
</script>

<style scoped>
.page-container { color: var(--admin-text); padding-bottom: 24px; }
.learning-sync-card { padding: 24px; border: 1px solid var(--admin-border); border-radius: 12px; background: var(--admin-card); box-shadow: 0 1px 4px rgba(0, 0, 0, .06); }
.learning-sync-heading { display: flex; justify-content: space-between; align-items: flex-start; gap: 20px; padding-bottom: 24px; border-bottom: 1px solid var(--admin-border); }
.learning-sync-heading h1 { margin: 0 0 8px; font-size: 22px; line-height: 1.4; }
.learning-sync-heading p, .learning-sync-account p, .learning-sync-snapshot-heading p { margin: 0; color: var(--admin-text-secondary); font-size: 13px; line-height: 1.7; }
.learning-sync-heading .learning-sync-eyebrow { margin-bottom: 8px; color: var(--admin-accent); font-size: 11px; font-weight: 600; letter-spacing: .14em; }
.learning-sync a { color: var(--admin-accent); font-size: 13px; text-decoration: none; white-space: nowrap; }
.learning-sync a:hover { text-decoration: underline; text-underline-offset: 4px; }
.learning-sync-alert { margin-top: 18px; }
.learning-sync-account { display: flex; justify-content: space-between; align-items: center; gap: 20px; padding: 24px 0 16px; }
.learning-sync-account h2 { margin: 5px 0 7px; font-size: 20px; }
.learning-sync-label { color: var(--admin-text-muted); font-size: 12px; }
.learning-sync-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 10px; }
.learning-sync-actions :deep(.el-button + .el-button) { margin-left: 0; }
.learning-sync-warning { margin: 0 0 12px; padding: 12px 14px; border-left: 3px solid #e6a23c; background: var(--admin-subtle); color: var(--admin-text-regular); font-size: 13px; line-height: 1.7; }
.learning-sync-hint { margin: 0 0 24px; color: var(--admin-text-muted); font-size: 12px; line-height: 1.7; }
.learning-sync-cooldown { margin: 0 0 12px; padding: 10px 14px; border: 1px solid var(--admin-border); border-radius: 8px; background: var(--admin-subtle); color: var(--admin-text-regular); font-size: 13px; line-height: 1.7; font-variant-numeric: tabular-nums; }
.learning-sync-snapshot-heading { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding-top: 22px; border-top: 1px solid var(--admin-border); }
.learning-sync-snapshot-heading h2 { margin: 0 0 5px; font-size: 17px; }
.learning-sync-stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; margin: 22px 0; }
.learning-sync-stats div { padding: 16px; border: 1px solid var(--admin-border); border-radius: 10px; background: var(--admin-subtle); }
.learning-sync-stats dt { margin-bottom: 9px; color: var(--admin-text-secondary); font-size: 12px; }
.learning-sync-stats dd { margin: 0; font-size: 21px; font-variant-numeric: tabular-nums; }
.learning-sync-words { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 10px; margin: 0; padding: 0; list-style: none; }
.learning-sync-words li { display: flex; flex-direction: column; gap: 7px; min-width: 0; padding: 14px; border: 1px solid var(--admin-border); border-radius: 9px; overflow-wrap: anywhere; }
.learning-sync-words strong { font-size: 15px; }
.learning-sync-words span { color: var(--admin-text-secondary); font-size: 12px; }
.learning-sync-empty { padding: 44px 20px; text-align: center; color: var(--admin-text-secondary); }
.learning-sync-empty h2 { margin: 0 0 10px; color: var(--admin-text); font-size: 18px; }
.learning-sync-empty p { max-width: 640px; margin: 0 auto 16px; font-size: 13px; line-height: 1.8; }
.learning-sync-empty--compact { padding: 28px 16px; border: 1px dashed var(--admin-border); border-radius: 10px; }
@media (max-width: 768px) {
  .learning-sync-card { padding: 18px; }
  .learning-sync-heading, .learning-sync-account { flex-direction: column; align-items: stretch; }
  .learning-sync-actions { justify-content: flex-start; }
  .learning-sync-stats { grid-template-columns: 1fr; }
  .learning-sync-stats div { display: flex; align-items: baseline; justify-content: space-between; gap: 16px; }
  .learning-sync-stats dt { margin: 0; }
}
</style>