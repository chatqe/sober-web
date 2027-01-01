<template>
  <div class="page-container">
    <div class="settings-shell">
      <main class="settings-content">
        <Transition :name="viewTransition" mode="out-in">
          <!-- 视图一：基础信息 -->
          <div v-if="view === 'basic'" key="basic" class="setting-section">
            <div class="section-header">
              <span class="section-icon"><el-icon size="16"><Setting /></el-icon></span>
              <div class="section-title-wrap">
                <span class="section-title">基础信息</span>
                <span class="section-desc">站点名称、页脚与前台外观来源</span>
              </div>
            </div>
            <div class="section-body">
              <el-form
                ref="ruleFormRef"
                :model="webInfo"
                :rules="rules"
                label-width="108px"
                class="settings-form pro-form"
              >
                <div class="form-grid">
                  <el-form-item label="网站名称" prop="webName" class="form-col">
                    <el-input v-model="webInfo.webName" placeholder="请输入网站名称" maxlength="10" show-word-limit />
                  </el-form-item>
                  <el-form-item label="网站标题" prop="webTitle" class="form-col">
                    <el-input v-model="webInfo.webTitle" placeholder="请输入网站标题" />
                  </el-form-item>
                  <el-form-item label="页脚" prop="footer" class="form-col">
                    <el-input v-model="webInfo.footer" placeholder="请输入页脚信息" maxlength="100" />
                  </el-form-item>
                  <el-form-item label="网站状态" prop="status" class="form-col">
                    <div class="switch-wrapper">
                      <el-switch v-model="webInfo.status" @change="() => changeWebStatus(webInfo)" />
                      <span class="status-pill" :class="webInfo.status ? 'is-on' : 'is-off'">
                        <i class="status-dot" />{{ webInfo.status ? '在线' : '离线' }}
                      </span>
                    </div>
                  </el-form-item>
                  <el-form-item label="背景图片" prop="backgroundImage" class="form-col">
                    <div class="media-field">
                      <div class="media-thumb media-thumb--wide">
                        <el-image
                          v-if="webInfo.backgroundImage"
                          :src="webInfo.backgroundImage"
                          fit="cover"
                          :preview-src-list="[webInfo.backgroundImage]"
                          preview-teleported
                        >
                          <template #error>
                            <span class="media-empty" title="图片加载失败"><el-icon size="18"><Picture /></el-icon></span>
                          </template>
                        </el-image>
                        <span v-else class="media-empty"><el-icon size="18"><Picture /></el-icon></span>
                      </div>
                      <div class="media-side">
                        <el-input v-model="webInfo.backgroundImage" placeholder="图片 URL，可直接粘贴" />
                        <el-button class="media-pick" @click="openPicker('backgroundImage')">
                          <el-icon class="btn-icon"><FolderOpened /></el-icon>选择图片
                        </el-button>
                      </div>
                    </div>
                  </el-form-item>
                  <el-form-item label="站点头像" prop="avatar" class="form-col">
                    <div class="media-field">
                      <div class="media-thumb media-thumb--round">
                        <el-image
                          v-if="webInfo.avatar"
                          :src="webInfo.avatar"
                          fit="cover"
                          :preview-src-list="[webInfo.avatar]"
                          preview-teleported
                        >
                          <template #error>
                            <span class="media-empty" title="图片加载失败"><el-icon size="18"><Avatar /></el-icon></span>
                          </template>
                        </el-image>
                        <span v-else class="media-empty"><el-icon size="18"><Avatar /></el-icon></span>
                      </div>
                      <div class="media-side">
                        <el-input v-model="webInfo.avatar" placeholder="头像 URL，可直接粘贴" />
                        <el-button class="media-pick" @click="openPicker('avatar')">
                          <el-icon class="btn-icon"><FolderOpened /></el-icon>选择图片
                        </el-button>
                      </div>
                    </div>
                  </el-form-item>
                </div>
                <el-form-item label="前台背景来源" class="form-full">
                  <div class="source-field">
                    <!-- 单层背景架构：仅纯色（solid）壁纸模式下生效；壁纸模式优先于后台来源 -->
                    <el-segmented
                      v-model="webInfo.backgroundSource"
                      :options="bgSourceOptions"
                      @change="saveBackgroundSource"
                    />
                    <span class="pro-form-tip source-tip">仅纯色壁纸模式下生效；前台壁纸模式优先于该来源</span>
                  </div>
                </el-form-item>
                <el-form-item label="欢迎语配置" prop="waifuJson" class="form-full">
                  <div class="code-panel" :class="{ 'is-editing': !disabled }">
                    <div class="code-bar">
                      <span class="code-dots" aria-hidden="true"><i /><i /><i /></span>
                      <span class="code-title">waifu.json</span>
                      <span class="code-meta">{{ waifuChars }} 字符</span>
                      <el-button
                        size="small"
                        :type="disabled ? 'primary' : 'warning'"
                        plain
                        @click="disabled = !disabled"
                      >
                        <el-icon class="btn-icon"><component :is="disabled ? EditPen : Lock" /></el-icon>
                        {{ disabled ? '编辑' : '锁定' }}
                      </el-button>
                    </div>
                    <el-input
                      v-model="webInfo.waifuJson"
                      :disabled="disabled"
                      :rows="10"
                      type="textarea"
                      class="code-area"
                      placeholder="请粘贴JSON格式的欢迎语配置"
                    />
                  </div>
                </el-form-item>
              </el-form>
              <!-- 互动素材库钻取入口：四个素材池合并管理，页内切换 -->
              <button type="button" class="mat-entry" @click="goMaterials()">
                <span class="mat-entry-icon"><el-icon size="18"><Files /></el-icon></span>
                <span class="mat-entry-text">
                  <span class="mat-entry-title">互动素材库</span>
                  <span class="mat-entry-desc">公告与随机昵称 / 头像 / 封面池，合并统一管理</span>
                </span>
                <span class="mat-entry-stats">
                  <span v-for="s in matStats" :key="s.key" class="mat-stat">
                    <el-icon size="13"><component :is="s.icon" /></el-icon>
                    {{ s.label }}<b>{{ s.count }}</b>
                  </span>
                </span>
                <span class="mat-entry-cta">管理素材<el-icon size="14"><ArrowRight /></el-icon></span>
              </button>
              <div class="pro-form-actions section-actions">
                <span class="action-hint">名称 / 页脚 / 图片 / 欢迎语修改后需保存生效</span>
                <el-button type="danger" plain @click="resetForm">重置所有修改</el-button>
                <el-button type="primary" plain @click="submitForm">保存基础信息</el-button>
              </div>
            </div>
          </div>

          <!-- 视图二：互动素材库（公告/名称/头像/封面四池合一，页签切换） -->
          <div v-else key="materials" class="setting-section">
            <div class="section-header mat-header">
              <el-button link class="mat-back" @click="goBasic">
                <el-icon size="14"><ArrowLeft /></el-icon>基础信息
              </el-button>
              <span class="mat-header-divider" aria-hidden="true" />
              <span class="section-icon"><el-icon size="16"><Files /></el-icon></span>
              <div class="section-title-wrap">
                <span class="section-title">互动素材库</span>
                <span class="section-desc">各库独立保存，互不影响</span>
              </div>
              <span class="section-count">共 {{ matTotal }} 条</span>
            </div>
            <div class="section-body mat-body">
              <el-tabs v-model="matTab" class="mat-tabs">
                <el-tab-pane v-for="t in matTabs" :key="t.key" :name="t.key" lazy>
                  <template #label>
                    <span class="mat-tab-label">
                      <el-icon size="14"><component :is="t.icon" /></el-icon>
                      {{ t.label }}
                      <span class="mat-tab-count">{{ navCounts[t.key] }}</span>
                    </span>
                  </template>
                  <p class="pane-desc">{{ t.desc }}</p>
                  <!-- 公告池 -->
                  <template v-if="t.key === 'notice'">
              <div class="tag-cloud">
                <el-tag
                  v-for="(notice, i) in notices"
                  :key="i"
                  round
                  closable
                  :disable-transitions="false"
                  class="cloud-tag"
                  @close="handleClose(notices, notice)"
                >
                  {{ notice }}
                </el-tag>
                <el-input
                  v-if="inputNoticeVisible"
                  v-model="inputNoticeValue"
                  ref="saveNoticeInput"
                  size="small"
                  class="tag-input"
                  placeholder="回车确认"
                  @keyup.enter="handleInputNoticeConfirm"
                  @blur="handleInputNoticeConfirm"
                />
                <button v-else type="button" class="add-pill" @click="showNoticeInput()">
                  <el-icon size="12"><Plus /></el-icon>添加公告
                </button>
              </div>
              <p v-if="!notices.length && !inputNoticeVisible" class="empty-tip">暂无公告，点击「添加公告」写入第一条</p>
              <div class="pro-form-actions section-actions">
                <span class="action-hint">增删条目后需保存生效</span>
                <el-button type="primary" plain @click="saveNotice()">保存公告</el-button>
              </div>
                  </template>
                  <!-- 名称池 -->
                  <template v-else-if="t.key === 'name'">
              <div class="tag-cloud">
                <el-tag
                  v-for="(name, i) in randomName"
                  :key="i"
                  round
                  :type="types[i % types.length]"
                  closable
                  :disable-transitions="false"
                  class="cloud-tag"
                  @close="handleClose(randomName, name)"
                >
                  {{ name }}
                </el-tag>
                <el-input
                  v-if="inputRandomNameVisible"
                  v-model="inputRandomNameValue"
                  ref="saveRandomNameInput"
                  size="small"
                  class="tag-input"
                  placeholder="回车确认"
                  @keyup.enter="handleInputRandomNameConfirm"
                  @blur="handleInputRandomNameConfirm"
                />
                <button v-else type="button" class="add-pill" @click="showRandomNameInput">
                  <el-icon size="12"><Plus /></el-icon>添加名称
                </button>
              </div>
              <p v-if="!randomName.length && !inputRandomNameVisible" class="empty-tip">暂无名称，点击「添加名称」补充词库</p>
              <div class="pro-form-actions section-actions">
                <span class="action-hint">增删条目后需保存生效</span>
                <el-button type="primary" plain @click="saveRandomName()">保存名称库</el-button>
              </div>
                  </template>
                  <!-- 头像池 -->
                  <template v-else-if="t.key === 'avatar'">
              <div class="lib-grid lib-grid--avatar">
                <div v-for="(avatar, i) in randomAvatar" :key="i" class="lib-card">
                  <el-image
                    lazy
                    class="lib-thumb"
                    :src="avatar"
                    fit="cover"
                    :preview-src-list="randomAvatar"
                    :index="i"
                    preview-teleported
                  >
                    <template #error>
                      <div class="lib-error"><el-icon size="18"><Picture /></el-icon><span>图片失效</span></div>
                    </template>
                  </el-image>
                  <button type="button" class="lib-del" title="移除该头像" @click="handleClose(randomAvatar, avatar)">
                    <el-icon size="12"><Close /></el-icon>
                  </button>
                </div>
                <button
                  v-if="!inputRandomAvatarVisible"
                  type="button"
                  class="lib-add"
                  @click="showRandomAvatarInput"
                >
                  <el-icon size="16"><Plus /></el-icon>
                  <span>添加 URL</span>
                </button>
              </div>
              <div class="lib-toolbar">
                <el-input
                  v-if="inputRandomAvatarVisible"
                  v-model="inputRandomAvatarValue"
                  ref="saveRandomAvatarInput"
                  size="small"
                  class="tag-input"
                  placeholder="粘贴头像 URL，回车确认"
                  @keyup.enter="handleInputRandomAvatarConfirm"
                  @blur="handleInputRandomAvatarConfirm"
                />
                <el-button size="small" plain @click="openPicker('randomAvatar')">
                  <el-icon class="btn-icon"><Upload /></el-icon>本地上传
                </el-button>
                <span class="lib-tip">可批量上传，选中图片后加入随机头像</span>
              </div>
              <div class="pro-form-actions section-actions">
                <span class="action-hint">增删图片后需保存生效</span>
                <el-button type="primary" plain @click="saveRandomAvatar()">保存头像库</el-button>
              </div>
                  </template>
                  <!-- 封面池 -->
                  <template v-else-if="t.key === 'cover'">
              <div class="lib-grid lib-grid--cover">
                <div v-for="(cover, i) in randomCover" :key="i" class="lib-card">
                  <el-image
                    lazy
                    class="lib-thumb"
                    :src="cover"
                    fit="cover"
                    :preview-src-list="randomCover"
                    :index="i"
                    preview-teleported
                  >
                    <template #error>
                      <div class="lib-error"><el-icon size="18"><Picture /></el-icon><span>图片失效</span></div>
                    </template>
                  </el-image>
                  <button type="button" class="lib-del" title="移除该封面" @click="handleClose(randomCover, cover)">
                    <el-icon size="12"><Close /></el-icon>
                  </button>
                </div>
                <button
                  v-if="!inputRandomCoverVisible"
                  type="button"
                  class="lib-add"
                  @click="showRandomCoverInput"
                >
                  <el-icon size="16"><Plus /></el-icon>
                  <span>添加 URL</span>
                </button>
              </div>
              <div class="lib-toolbar">
                <el-input
                  v-if="inputRandomCoverVisible"
                  v-model="inputRandomCoverValue"
                  ref="saveRandomCoverInput"
                  size="small"
                  class="tag-input"
                  placeholder="粘贴封面 URL，回车确认"
                  @keyup.enter="handleInputRandomCoverConfirm"
                  @blur="handleInputRandomCoverConfirm"
                />
                <el-button size="small" plain @click="openPicker('randomCover')">
                  <el-icon class="btn-icon"><Upload /></el-icon>本地上传
                </el-button>
                <span class="lib-tip">可批量上传，选中图片后加入随机封面</span>
              </div>
              <div class="pro-form-actions section-actions">
                <span class="action-hint">增删图片后需保存生效</span>
                <el-button type="primary" plain @click="saveRandomCover()">保存封面库</el-button>
              </div>
                  </template>
                </el-tab-pane>
              </el-tabs>
            </div>
          </div>
        </Transition>
      </main>

      <!-- 站点素材选图容器：没有合适素材时可在弹窗内直接上传 -->
      <ImagePickerDialog
        v-model="picker.visible"
        :title="picker.title"
        scope="admin"
        source="library"
        :scene="picker.prefix"
        :upload-prefix="picker.prefix"
        @confirm="applyPick" />
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, nextTick, inject, watch } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import {
  Setting, Bell, User, Avatar, Picture, Plus, Close, Upload, EditPen, Lock, FolderOpened, Files, ArrowLeft, ArrowRight
} from '@element-plus/icons-vue';
import { webInfoApi } from '@/api/index.js';
import ImagePickerDialog from '../../../components/media/ImagePickerDialog.vue';

const $constant = inject('$constant');
const $common = inject('$common');

// 视图状态：基础信息 ⇄ 互动素材库（页内钻取，不新增路由）
const view = ref('basic');
const viewTransition = ref('view-forward');
const matTab = ref('notice');
const matTabs = [
  { key: 'notice', label: '站点公告', icon: Bell, desc: '前台滚动展示的公告条目' },
  { key: 'name', label: '随机名称', icon: User, desc: '匿名互动时随机分配的昵称' },
  { key: 'avatar', label: '随机头像', icon: Avatar, desc: '匿名互动时随机分配的头像，点击可预览' },
  { key: 'cover', label: '随机封面', icon: Picture, desc: '无封面文章的兜底配图，点击可预览' },
];

// 响应式数据
const disabled = ref(true);
const types = ['', 'success', 'info', 'danger', 'warning'];
const inputNoticeVisible = ref(false);
const inputNoticeValue = ref('');
const inputRandomNameVisible = ref(false);
const inputRandomNameValue = ref('');
const inputRandomAvatarVisible = ref(false);
const inputRandomAvatarValue = ref('');
const inputRandomCoverVisible = ref(false);
const inputRandomCoverValue = ref('');
const webInfo = reactive({
  id: null,
  webName: '',
  webTitle: '',
  footer: '',
  backgroundImage: '',
  backgroundSource: 'builtin',
  avatar: '',
  waifuJson: '',
  status: false,
});
const notices = ref([]);
const randomAvatar = ref([]);
const randomName = ref([]);
const randomCover = ref([]);
const rules = {
  webName: [
    { required: true, message: '请输入网站名称', trigger: 'blur' },
    { min: 1, max: 10, message: '长度在 1 到 10 个字符', trigger: 'change' },
  ],
  webTitle: [{ required: true, message: '请输入网站标题', trigger: 'blur' }],
  footer: [{ required: true, message: '请输入页脚', trigger: 'blur' }],
  backgroundImage: [{ required: true, message: '请输入背景', trigger: 'change' }],
  status: [{ required: true, message: '请设置网站状态', trigger: 'change' }],
  avatar: [{ required: true, message: '请上传头像', trigger: 'change' }],
};
const ruleFormRef = ref(null);
const saveNoticeInput = ref(null);
const saveRandomNameInput = ref(null);
const saveRandomAvatarInput = ref(null);
const saveRandomCoverInput = ref(null);

// 素材池计数：入口胶囊与页签角标共用
const navCounts = computed(() => ({
  notice: notices.value.length,
  name: randomName.value.length,
  avatar: randomAvatar.value.length,
  cover: randomCover.value.length,
}));
const matStats = computed(() => matTabs.map((t) => ({ ...t, count: navCounts.value[t.key] })));
const matTotal = computed(() => Object.values(navCounts.value).reduce((sum, n) => sum + n, 0));

// URL 携带视图状态（刷新/收藏可还原）；replaceState 不触发路由 fullPath 变化，避免布局层 viewKey 重建页面
// sessionStorage 兜底：页签/路由以 router fullPath 还原时 query 可能丢失，会话内仍恢复子视图
const VIEW_STORE_KEY = 'webedit:view#state';
const syncViewUrl = () => {
  const url = new URL(window.location.href);
  if (view.value === 'materials') {
    url.searchParams.set('view', 'materials');
    url.searchParams.set('tab', matTab.value);
  } else {
    url.searchParams.delete('view');
    url.searchParams.delete('tab');
  }
  window.history.replaceState(null, '', url);
  sessionStorage.setItem(VIEW_STORE_KEY, JSON.stringify({ view: view.value, tab: matTab.value }));
};
const goMaterials = (tab) => {
  if (tab) matTab.value = tab;
  viewTransition.value = 'view-forward';
  view.value = 'materials';
  syncViewUrl();
};
const goBasic = () => {
  viewTransition.value = 'view-back';
  view.value = 'basic';
  syncViewUrl();
};
watch(matTab, () => {
  if (view.value === 'materials') syncViewUrl();
});
const waifuChars = computed(() => (webInfo.waifuJson || '').length);
const bgSourceOptions = [
  { label: '内置壁纸集', value: 'builtin' },
  { label: '图床随机封面', value: 'randomCover' },
  { label: '站点单图', value: 'single' },
  { label: '高级灰渐变', value: 'gradient' },
];

onMounted(() => {
  const q = new URLSearchParams(window.location.search);
  let saved = null;
  try {
    saved = JSON.parse(sessionStorage.getItem(VIEW_STORE_KEY) || 'null');
  } catch {
    saved = null;
  }
  const wantMaterials = q.get('view') === 'materials' || (q.get('view') === null && saved?.view === 'materials');
  if (wantMaterials) {
    view.value = 'materials';
    const tab = q.get('view') === 'materials' ? q.get('tab') : saved?.tab;
    if (matTabs.some((t) => t.key === tab)) matTab.value = tab;
  }
  getWebInfo();
});

// 背景来源单选即存（与网站状态开关同模式），避免漏点提交按钮导致观感不生效
const saveBackgroundSource = () => {
  updateWebInfo({ id: webInfo.id, backgroundSource: webInfo.backgroundSource });
};

// 选图容器：记录当前回填目标，上传前缀与字段保持一致
const picker = reactive({ visible: false, target: '', title: '', prefix: '' });
const PICKER_CONF = {
  backgroundImage: { title: '选择背景图片', prefix: 'site-background' },
  avatar: { title: '选择站点头像', prefix: 'site-logo' },
  randomAvatar: { title: '上传随机头像', prefix: 'random-avatar' },
  randomCover: { title: '上传随机封面', prefix: 'random-cover' },
};
const openPicker = (target) => {
  const conf = PICKER_CONF[target];
  if (!conf) return;
  picker.target = target;
  picker.title = conf.title;
  picker.prefix = conf.prefix;
  picker.visible = true;
};
// 素材库目标为追加，站点字段目标为替换
const applyPick = (file, url) => {
  if (picker.target === 'randomAvatar') {
    randomAvatar.value.push(url);
  } else if (picker.target === 'randomCover') {
    randomCover.value.push(url);
  } else {
    webInfo[picker.target] = url;
  }
};

const changeWebStatus = async (info) => {
  try {
    await webInfoApi.updateWebInfo({ id: info.id, status: info.status });
    await getWebInfo();
    ElMessage.success('保存成功！');
  } catch {
    // 错误提示由请求拦截器统一发出（见 README 错误提示唯一来源契约）
  }
};

const getWebInfo = async () => {
  try {
    const res = await webInfoApi.getAdminWebInfo();
    if (!res) return;
    webInfo.id = res.id;
    webInfo.webName = res.webName;
    webInfo.webTitle = res.webTitle;
    webInfo.footer = res.footer;
    webInfo.backgroundImage = res.backgroundImage;
    webInfo.backgroundSource = res.backgroundSource || 'builtin';
    webInfo.avatar = res.avatar;
    webInfo.waifuJson = res.waifuJson;
    webInfo.status = res.status;
    notices.value = JSON.parse(res.notices || '[]');
    randomAvatar.value = JSON.parse(res.randomAvatar || '[]');
    randomName.value = JSON.parse(res.randomName || '[]');
    randomCover.value = JSON.parse(res.randomCover || '[]');
  } catch {
    // 错误提示由请求拦截器统一发出
  }
};

const submitForm = async () => {
  try {
    await ruleFormRef.value.validate();
  } catch {
    return; // 表单校验失败由字段红字提示，不弹错
  }
  try {
    await updateWebInfo(webInfo);
  } catch {
    // updateWebInfo 内部已消化异常，此处仅防未处理拒绝
  }
};

const resetForm = () => {
  if (ruleFormRef.value) {
    ruleFormRef.value.resetFields();
  }
  getWebInfo();
};

const handleClose = (array, item) => {
  const index = array.indexOf(item);
  if (index !== -1) {
    array.splice(index, 1);
  }
};

const handleInputNoticeConfirm = () => {
  if (inputNoticeValue.value) {
    notices.value.push(inputNoticeValue.value);
  }
  inputNoticeVisible.value = false;
  inputNoticeValue.value = '';
};
const showNoticeInput = () => {
  inputNoticeVisible.value = true;
  nextTick(() => {
    if (saveNoticeInput.value?.input) {
      saveNoticeInput.value.input.focus();
    }
  });
};
const saveNotice = () => {
  updateWebInfo({ id: webInfo.id, notices: JSON.stringify(notices.value) });
};

const handleInputRandomNameConfirm = () => {
  if (inputRandomNameValue.value) {
    randomName.value.push(inputRandomNameValue.value);
  }
  inputRandomNameVisible.value = false;
  inputRandomNameValue.value = '';
};
const showRandomNameInput = () => {
  inputRandomNameVisible.value = true;
  nextTick(() => {
    if (saveRandomNameInput.value?.input) {
      saveRandomNameInput.value.input.focus();
    }
  });
};
const saveRandomName = () => {
  updateWebInfo({ id: webInfo.id, randomName: JSON.stringify(randomName.value) });
};

const handleInputRandomAvatarConfirm = () => {
  if (inputRandomAvatarValue.value) {
    randomAvatar.value.push(inputRandomAvatarValue.value);
  }
  inputRandomAvatarVisible.value = false;
  inputRandomAvatarValue.value = '';
};
const showRandomAvatarInput = () => {
  inputRandomAvatarVisible.value = true;
  nextTick(() => {
    if (saveRandomAvatarInput.value?.input) {
      saveRandomAvatarInput.value.input.focus();
    }
  });
};
const saveRandomAvatar = () => {
  updateWebInfo({ id: webInfo.id, randomAvatar: JSON.stringify(randomAvatar.value) });
};

const handleInputRandomCoverConfirm = () => {
  if (inputRandomCoverValue.value) {
    randomCover.value.push(inputRandomCoverValue.value);
  }
  inputRandomCoverVisible.value = false;
  inputRandomCoverValue.value = '';
};
const showRandomCoverInput = () => {
  inputRandomCoverVisible.value = true;
  nextTick(() => {
    if (saveRandomCoverInput.value?.input) {
      saveRandomCoverInput.value.input.focus();
    }
  });
};
const saveRandomCover = () => {
  updateWebInfo({ id: webInfo.id, randomCover: JSON.stringify(randomCover.value) });
};

const updateWebInfo = async (value) => {
  try {
    await ElMessageBox.confirm('确认保存？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'success',
      center: true,
    });
    await webInfoApi.updateWebInfo(value);
    await getWebInfo();
    ElMessage.success('保存成功！');
  } catch (error) {
    if (error === 'cancel') {
      ElMessage.success('已取消保存!');
      return;
    }
    // API 错误提示由请求拦截器统一发出（见 README 错误提示唯一来源契约）
  }
};
</script>

<style scoped>
.page-container {
  display: flex;
  flex-direction: column;
  gap: 16px;
  height: 100%;
}

/* 单栏外壳：视图钻取在页内完成 */
.settings-shell {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
}

/* 右侧内容区 */
.settings-content {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

/* 视图钻取动效：前进左滑、返回右滑 */
.view-forward-enter-active,
.view-back-enter-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}
.view-forward-leave-active,
.view-back-leave-active {
  transition: opacity 0.12s ease;
}
.view-forward-enter-from {
  opacity: 0;
  transform: translateX(18px);
}
.view-back-enter-from {
  opacity: 0;
  transform: translateX(-18px);
}
.view-forward-leave-to,
.view-back-leave-to {
  opacity: 0;
}

.setting-section {
  background: var(--admin-card);
  border-radius: 14px;
  border: 1px solid var(--admin-border);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
  overflow: hidden;
}
.section-header {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 20px;
  border-bottom: 1px solid var(--admin-border);
  background: var(--admin-subtle);
}
.section-icon {
  width: 30px;
  height: 30px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 9px;
  color: var(--admin-accent);
  background: color-mix(in srgb, var(--admin-accent) 12%, var(--admin-card));
}
.section-title-wrap {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.section-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--admin-text);
}
.section-desc {
  font-size: 12px;
  color: var(--admin-text-muted);
}
.section-count {
  margin-left: auto;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 12px;
  color: var(--admin-text-secondary);
  background: var(--admin-active-bg);
  border: 1px solid var(--admin-border);
}
.section-body {
  padding: 20px;
}

/* 素材库钻取入口：整卡可点，计数胶囊前置可见 */
.mat-entry {
  display: flex;
  align-items: center;
  gap: 14px;
  width: 100%;
  margin-top: 18px;
  padding: 14px 16px;
  border: 1px solid color-mix(in srgb, var(--admin-accent) 26%, var(--admin-border));
  border-radius: 12px;
  background: linear-gradient(
    120deg,
    color-mix(in srgb, var(--admin-accent) 9%, var(--admin-card)),
    color-mix(in srgb, var(--admin-accent) 3%, var(--admin-card)) 55%,
    var(--admin-card)
  );
  cursor: pointer;
  text-align: left;
  transition: border-color 0.15s ease, box-shadow 0.15s ease, transform 0.15s ease;
}
.mat-entry:hover {
  border-color: color-mix(in srgb, var(--admin-accent) 55%, var(--admin-border));
  box-shadow: 0 4px 14px color-mix(in srgb, var(--admin-accent) 14%, transparent);
  transform: translateY(-1px);
}
.mat-entry-icon {
  width: 38px;
  height: 38px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 10px;
  color: var(--admin-accent);
  background: color-mix(in srgb, var(--admin-accent) 14%, var(--admin-card));
}
.mat-entry-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.mat-entry-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--admin-text);
}
.mat-entry-desc {
  font-size: 12px;
  color: var(--admin-text-muted);
}
.mat-entry-stats {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-left: auto;
}
.mat-stat {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 9px;
  border-radius: 999px;
  border: 1px solid var(--admin-border);
  background: var(--admin-subtle);
  font-size: 11.5px;
  color: var(--admin-text-secondary);
}
.mat-stat b {
  font-weight: 600;
  color: var(--admin-accent);
}
.mat-entry-cta {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
  font-size: 13px;
  font-weight: 600;
  color: var(--admin-accent);
}
.mat-entry-cta .el-icon {
  transition: transform 0.15s ease;
}
.mat-entry:hover .mat-entry-cta .el-icon {
  transform: translateX(2px);
}

/* 素材库视图头：返回钻取 + 总量 */
.mat-header {
  gap: 10px;
}
.mat-back {
  padding: 4px 6px;
  font-size: 13px;
  color: var(--admin-text-secondary);
}
.mat-back:hover {
  color: var(--admin-accent);
}
.mat-header-divider {
  width: 1px;
  height: 18px;
  background: var(--admin-border);
}
.mat-body {
  padding: 12px 20px 20px;
}
.mat-tabs :deep(.el-tabs__header) {
  margin-bottom: 14px;
}
.mat-tabs :deep(.el-tabs__nav-wrap::after) {
  height: 1px;
  background-color: var(--admin-border);
}
.mat-tabs :deep(.el-tabs__item) {
  height: 40px;
  font-size: 13.5px;
  color: var(--admin-text-secondary);
}
.mat-tabs :deep(.el-tabs__item:hover) {
  color: var(--admin-text);
}
.mat-tabs :deep(.el-tabs__item.is-active) {
  color: var(--admin-accent);
  font-weight: 600;
}
.mat-tabs :deep(.el-tabs__active-bar) {
  background-color: var(--admin-accent);
}
.mat-tab-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.mat-tab-count {
  min-width: 18px;
  height: 16px;
  padding: 0 5px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 500;
  color: var(--admin-text-secondary);
  background: var(--admin-active-bg);
}
.mat-tabs :deep(.el-tabs__item.is-active) .mat-tab-count {
  color: var(--admin-accent);
  background: color-mix(in srgb, var(--admin-accent) 14%, var(--admin-card));
}
.pane-desc {
  margin: 0 0 12px;
  font-size: 12px;
  color: var(--admin-text-muted);
}

/* 表单网格 */
.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0 24px;
}
.form-col {
  flex: 1;
  min-width: 0;
}
.form-full {
  width: 100%;
}
.settings-form {
  /* 双列网格已限制列宽，字段直接跟随列宽即可 */
  --pro-field-width: 100%;
}
.switch-wrapper {
  display: flex;
  align-items: center;
  gap: 10px;
}
.status-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 12px;
  border: 1px solid var(--admin-border);
  background: var(--admin-subtle);
  color: var(--admin-text-secondary);
}
.status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--admin-text-muted);
}
.status-pill.is-on {
  color: var(--el-color-success);
  border-color: color-mix(in srgb, var(--el-color-success) 35%, var(--admin-border));
  background: color-mix(in srgb, var(--el-color-success) 10%, var(--admin-card));
}
.status-pill.is-on .status-dot {
  background: var(--el-color-success);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--el-color-success) 18%, transparent);
}
.status-pill.is-off {
  color: var(--el-color-danger);
  border-color: color-mix(in srgb, var(--el-color-danger) 35%, var(--admin-border));
  background: color-mix(in srgb, var(--el-color-danger) 8%, var(--admin-card));
}
.status-pill.is-off .status-dot {
  background: var(--el-color-danger);
}

/* 媒体字段：缩略图 + URL + 选图按钮 */
.media-field {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
}
.media-thumb {
  flex-shrink: 0;
  overflow: hidden;
  border: 1px solid var(--admin-border);
  background: var(--admin-subtle);
  display: flex;
  align-items: center;
  justify-content: center;
}
.media-thumb--wide {
  width: 92px;
  height: 58px;
  border-radius: 10px;
}
.media-thumb--round {
  width: 58px;
  height: 58px;
  border-radius: 50%;
}
.media-thumb :deep(.el-image) {
  width: 100%;
  height: 100%;
  cursor: zoom-in;
}
.media-empty {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--admin-text-muted);
}
.media-side {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 8px;
}
.media-side .el-input {
  flex: 1;
  min-width: 0;
  max-width: none;
  width: auto;
}
.media-pick {
  flex-shrink: 0;
}
.btn-icon {
  margin-right: 4px;
}

/* 背景来源分段控件 */
.source-field {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  width: 100%;
}
.source-field :deep(.el-segmented) {
  --el-segmented-bg-color: var(--admin-subtle);
  --el-segmented-item-selected-bg-color: color-mix(in srgb, var(--admin-accent) 14%, var(--admin-card));
  --el-segmented-item-selected-color: var(--admin-accent);
  --el-segmented-item-hover-bg-color: var(--admin-active-bg);
  --el-segmented-item-hover-color: var(--admin-text);
  --el-segmented-item-active-bg-color: var(--admin-active-bg);
  border: 1px solid var(--admin-border);
}
.source-tip {
  margin-top: 0;
}

/* 欢迎语代码面板 */
.code-panel {
  width: 100%;
  border: 1px solid var(--admin-border);
  border-radius: 12px;
  overflow: hidden;
  background: var(--admin-subtle);
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}
.code-panel.is-editing {
  border-color: color-mix(in srgb, var(--admin-accent) 45%, var(--admin-border));
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--admin-accent) 12%, transparent);
}
.code-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 12px;
  border-bottom: 1px solid var(--admin-border);
  background: var(--admin-card);
}
.code-dots {
  display: inline-flex;
  gap: 5px;
}
.code-dots i {
  width: 9px;
  height: 9px;
  border-radius: 50%;
}
.code-dots i:nth-child(1) { background: color-mix(in srgb, var(--el-color-danger) 75%, var(--admin-card)); }
.code-dots i:nth-child(2) { background: color-mix(in srgb, var(--el-color-warning) 80%, var(--admin-card)); }
.code-dots i:nth-child(3) { background: color-mix(in srgb, var(--el-color-success) 75%, var(--admin-card)); }
.code-title {
  font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', monospace;
  font-size: 12px;
  color: var(--admin-text-regular);
}
.code-meta {
  margin-left: auto;
  font-size: 11.5px;
  color: var(--admin-text-muted);
}
.code-area :deep(.el-textarea__inner) {
  font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', monospace;
  font-size: 12.5px;
  line-height: 1.7;
  background: var(--admin-subtle);
  color: var(--admin-text-regular);
  box-shadow: none;
  border-radius: 0;
  padding: 12px 14px;
}
.code-area :deep(.el-textarea__inner:focus) {
  box-shadow: none;
}
.code-area :deep(.el-textarea__inner:disabled) {
  background: var(--admin-subtle);
  color: var(--admin-text-secondary);
  cursor: default;
}
/* 代码区滚动条沿用后台色板 */
.code-area :deep(.el-textarea__inner)::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}
.code-area :deep(.el-textarea__inner)::-webkit-scrollbar-thumb {
  border-radius: 8px;
  background: color-mix(in srgb, var(--admin-accent) 30%, var(--admin-border));
}
.code-area :deep(.el-textarea__inner)::-webkit-scrollbar-thumb:hover {
  background: color-mix(in srgb, var(--admin-accent) 50%, var(--admin-border));
}
.code-area :deep(.el-textarea__inner)::-webkit-scrollbar-track {
  background: transparent;
}

/* 标签云 */
.tag-cloud {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.cloud-tag {
  height: 30px;
  padding: 0 12px;
  font-size: 13px;
}
.tag-input {
  width: 220px;
  margin: 0;
}
.add-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 30px;
  padding: 0 14px;
  border-radius: 999px;
  border: 1px dashed var(--admin-border-hover);
  background: transparent;
  color: var(--admin-text-secondary);
  font-size: 12.5px;
  cursor: pointer;
  transition: color 0.15s ease, border-color 0.15s ease, background 0.15s ease;
}
.add-pill:hover {
  color: var(--admin-accent);
  border-color: var(--admin-accent);
  background: color-mix(in srgb, var(--admin-accent) 8%, transparent);
}
.empty-tip {
  margin: 12px 0 0;
  font-size: 12.5px;
  color: var(--admin-text-muted);
}

/* 素材库卡片网格 */
.lib-grid {
  display: grid;
  gap: 12px;
}
.lib-grid--avatar {
  grid-template-columns: repeat(auto-fill, minmax(88px, 1fr));
}
.lib-grid--cover {
  grid-template-columns: repeat(auto-fill, minmax(132px, 1fr));
}
.lib-card {
  position: relative;
  border-radius: 12px;
  overflow: hidden;
  border: 1px solid var(--admin-border);
  background: var(--admin-subtle);
  transition: transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease;
}
.lib-card:hover {
  transform: translateY(-2px);
  border-color: var(--admin-border-hover);
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.1);
}
.lib-grid--avatar .lib-card {
  aspect-ratio: 1;
}
.lib-grid--cover .lib-card {
  aspect-ratio: 3 / 2;
}
.lib-thumb {
  width: 100%;
  height: 100%;
  display: block;
  cursor: zoom-in;
}
.lib-error {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  color: var(--admin-text-muted);
  font-size: 11.5px;
  background: var(--admin-subtle);
  cursor: default;
}
.lib-del {
  position: absolute;
  top: 6px;
  right: 6px;
  width: 22px;
  height: 22px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: none;
  border-radius: 50%;
  background: color-mix(in srgb, var(--el-color-danger) 88%, black);
  color: #fff;
  cursor: pointer;
  opacity: 0;
  transform: scale(0.8);
  transition: opacity 0.15s ease, transform 0.15s ease;
}
.lib-card:hover .lib-del,
.lib-del:focus-visible {
  opacity: 1;
  transform: scale(1);
}
.lib-add {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border: 1px dashed var(--admin-border-hover);
  border-radius: 12px;
  background: transparent;
  color: var(--admin-text-muted);
  font-size: 12px;
  cursor: pointer;
  transition: color 0.15s ease, border-color 0.15s ease, background 0.15s ease;
}
.lib-grid--avatar .lib-add {
  aspect-ratio: 1;
}
.lib-grid--cover .lib-add {
  aspect-ratio: 3 / 2;
}
.lib-add:hover {
  color: var(--admin-accent);
  border-color: var(--admin-accent);
  background: color-mix(in srgb, var(--admin-accent) 8%, transparent);
}
.lib-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-top: 14px;
}
.lib-tip {
  font-size: 12px;
  color: var(--admin-text-muted);
}

/* 分区底部动作条：提示居左，操作居右 */
.section-actions {
  margin-top: 20px;
}
.action-hint {
  margin-right: auto;
  font-size: 12px;
  color: var(--admin-text-muted);
}

/* 窄屏：表单单列、入口胶囊换行 */
@media (max-width: 900px) {
  .form-grid {
    grid-template-columns: 1fr;
  }
  .mat-entry {
    flex-wrap: wrap;
  }
  .mat-entry-stats {
    order: 3;
    width: 100%;
    margin-left: 0;
  }
  .mat-entry-cta {
    margin-left: auto;
  }
}
</style>
