<template>
  <div class="page-container">
    <div class="settings-layout">
      <aside class="settings-nav">
        <div class="nav-header">
          <el-icon size="18"><Setting /></el-icon>
          <span>网站设置</span>
        </div>
        <nav class="nav-list">
          <div
            v-for="item in navItems"
            :key="item.key"
            class="nav-item"
            :class="{ active: activeSection === item.key }"
            @click="activeSection = item.key"
          >
            <el-icon><component :is="item.icon" /></el-icon>
            <span>{{ item.label }}</span>
          </div>
        </nav>
      </aside>

      <main class="settings-content">
        <!-- 基础信息 -->
        <div v-show="activeSection === 'basic'" class="setting-section">
          <div class="section-header">
            <el-icon size="16"><Setting /></el-icon>
            <span>基础信息</span>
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
                  <el-input v-model="webInfo.webName" placeholder="请输入网站名称" maxlength="10" />
                </el-form-item>
                <el-form-item label="网站标题" prop="webTitle" class="form-col">
                  <el-input v-model="webInfo.webTitle" placeholder="请输入网站标题" />
                </el-form-item>
              </div>
              <div class="form-grid">
                <el-form-item label="页脚" prop="footer" class="form-col">
                  <el-input v-model="webInfo.footer" placeholder="请输入页脚信息" maxlength="100" />
                </el-form-item>
                <el-form-item label="网站状态" prop="status" class="form-col">
                  <div class="switch-wrapper">
                    <el-switch v-model="webInfo.status" @change="() => changeWebStatus(webInfo)" />
                    <span class="switch-label">{{ webInfo.status ? '在线' : '离线' }}</span>
                  </div>
                </el-form-item>
              </div>
              <div class="form-grid">
                <el-form-item label="背景图片" prop="backgroundImage" class="form-col">
                  <div class="media-input">
                    <el-input v-model="webInfo.backgroundImage" placeholder="请输入背景图片URL" />
                    <el-button @click="openPicker('backgroundImage')">选择图片</el-button>
                    <el-image
                      v-if="webInfo.backgroundImage"
                      class="preview-thumb"
                      :src="webInfo.backgroundImage"
                      fit="cover"
                      :preview-src-list="[webInfo.backgroundImage]"
                    />
                  </div>
                  <uploadPicture
                    class="form-uploader"
                    scope="admin"
                    :prefix="'webBackgroundImage'"
                    @addPicture="addBackgroundImage"
                    :maxSize="3"
                    :maxNumber="1"
                  />
                </el-form-item>
                <el-form-item label="前台背景来源" class="form-col">
                  <!-- 单层背景架构：仅纯色（solid）壁纸模式下生效；壁纸模式优先于后台来源 -->
                  <el-radio-group v-model="webInfo.backgroundSource" @change="saveBackgroundSource">
                    <el-radio value="builtin">内置壁纸集（默认）</el-radio>
                    <el-radio value="randomCover">图床随机封面</el-radio>
                    <el-radio value="single">站点单图</el-radio>
                    <el-radio value="gradient">高级灰渐变</el-radio>
                  </el-radio-group>
                </el-form-item>
                <el-form-item label="站点头像" prop="avatar" class="form-col">
                  <div class="media-input">
                    <el-input v-model="webInfo.avatar" placeholder="请输入头像URL" />
                    <el-button @click="openPicker('avatar')">选择图片</el-button>
                    <el-image
                      v-if="webInfo.avatar"
                      class="preview-thumb"
                      :src="webInfo.avatar"
                      fit="cover"
                      :preview-src-list="[webInfo.avatar]"
                    />
                  </div>
                  <uploadPicture
                    class="form-uploader"
                    scope="admin"
                    :prefix="'webAvatar'"
                    @addPicture="addAvatar"
                    :maxSize="2"
                    :maxNumber="1"
                  />
                </el-form-item>
              </div>
              <el-form-item label="欢迎语配置" prop="waifuJson">
                <div class="json-editor">
                  <el-input
                    :disabled="disabled"
                    :rows="5"
                    type="textarea"
                    v-model="webInfo.waifuJson"
                    placeholder='请粘贴JSON格式的欢迎语配置'
                  />
                  <el-button
                    :type="disabled ? 'primary' : 'danger'"
                    plain
                    size="small"
                    round
                    @click="disabled = !disabled"
                    style="margin-top: 8px"
                  >
                    {{ disabled ? '点击编辑' : '停止编辑' }}
                  </el-button>
                </div>
              </el-form-item>
            </el-form>
            <div class="pro-form-actions">
              <el-button type="primary" plain @click="submitForm">保存基础信息</el-button>
            </div>
          </div>
        </div>

        <!-- 公告 -->
        <div v-show="activeSection === 'notice'" class="setting-section">
          <div class="section-header">
            <el-icon size="16"><Bell /></el-icon>
            <span>站点公告</span>
          </div>
          <div class="section-body">
            <div class="tag-cloud">
              <el-tag
                v-for="(notice, i) in notices"
                :key="i"
                closable
                :disable-transitions="false"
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
                @keyup.enter="handleInputNoticeConfirm"
                @blur="handleInputNoticeConfirm"
              />
              <el-button v-else size="small" @click="showNoticeInput()">+ 添加公告</el-button>
            </div>
            <div class="pro-form-actions">
              <el-button type="primary" plain @click="saveNotice()">保存公告</el-button>
            </div>
          </div>
        </div>

        <!-- 随机名称 -->
        <div v-show="activeSection === 'name'" class="setting-section">
          <div class="section-header">
            <el-icon size="16"><User /></el-icon>
            <span>随机名称库</span>
          </div>
          <div class="section-body">
            <div class="tag-cloud">
              <el-tag
                v-for="(name, i) in randomName"
                :key="i"
                effect="dark"
                :type="types[Math.floor(Math.random() * 5)]"
                closable
                :disable-transitions="false"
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
                @keyup.enter="handleInputRandomNameConfirm"
                @blur="handleInputRandomNameConfirm"
              />
              <el-button v-else size="small" @click="showRandomNameInput">+ 添加名称</el-button>
            </div>
            <div class="pro-form-actions">
              <el-button type="primary" plain @click="saveRandomName()">保存名称库</el-button>
            </div>
          </div>
        </div>

        <!-- 随机头像 -->
        <div v-show="activeSection === 'avatar'" class="setting-section">
          <div class="section-header">
            <el-icon size="16"><Avatar /></el-icon>
            <span>随机头像库</span>
          </div>
          <div class="section-body">
            <div class="avatar-grid">
              <div v-for="(avatar, i) in randomAvatar" :key="i" class="avatar-item">
                <el-tag closable :disable-transitions="false" @close="handleClose(randomAvatar, avatar)">
                  {{ avatar }}
                </el-tag>
                <el-image
                  lazy
                  class="avatar-thumb"
                  :src="avatar"
                  fit="cover"
                  :preview-src-list="randomAvatar"
                  :index="i"
                />
              </div>
            </div>
            <div class="tag-input-row">
              <el-input
                v-if="inputRandomAvatarVisible"
                v-model="inputRandomAvatarValue"
                ref="saveRandomAvatarInput"
                size="small"
                class="tag-input"
                @keyup.enter="handleInputRandomAvatarConfirm"
                @blur="handleInputRandomAvatarConfirm"
              />
              <el-button v-else size="small" @click="showRandomAvatarInput">+ 添加头像</el-button>
              <uploadPicture
                scope="admin"
                :prefix="'randomAvatar'"
                @addPicture="addRandomAvatar"
                :maxSize="1"
                :maxNumber="5"
              />
            </div>
            <div class="pro-form-actions">
              <el-button type="primary" plain @click="saveRandomAvatar()">保存头像库</el-button>
            </div>
          </div>
        </div>

        <!-- 随机封面 -->
        <div v-show="activeSection === 'cover'" class="setting-section">
          <div class="section-header">
            <el-icon size="16"><Picture /></el-icon>
            <span>随机封面库</span>
          </div>
          <div class="section-body">
            <div class="cover-grid">
              <div v-for="(cover, i) in randomCover" :key="i" class="cover-item">
                <el-tag closable :disable-transitions="false" @close="handleClose(randomCover, cover)">
                  {{ cover }}
                </el-tag>
                <el-image
                  lazy
                  class="cover-thumb"
                  :src="cover"
                  fit="cover"
                  :preview-src-list="randomCover"
                  :index="i"
                />
              </div>
            </div>
            <div class="tag-input-row">
              <el-input
                v-if="inputRandomCoverVisible"
                v-model="inputRandomCoverValue"
                ref="saveRandomCoverInput"
                size="small"
                class="tag-input"
                @keyup.enter="handleInputRandomCoverConfirm"
                @blur="handleInputRandomCoverConfirm"
              />
              <el-button v-else size="small" @click="showRandomCoverInput">+ 添加封面</el-button>
              <uploadPicture
                scope="admin"
                :prefix="'randomCover'"
                @addPicture="addRandomCover"
                :maxSize="8"
                :maxNumber="5"
              />
            </div>
            <div class="pro-form-actions">
              <el-button type="primary" plain @click="saveRandomCover()">保存封面库</el-button>
            </div>
          </div>
        </div>

        <!-- 重置按钮 -->
        <div class="reset-bar">
          <el-button type="danger" plain @click="resetForm">重置所有修改</el-button>
        </div>
      </main>

      <!-- 站点素材选图容器：没有合适素材时可在弹窗内直接上传 -->
      <ImagePickerDialog
        v-model="picker.visible"
        :title="picker.title"
        scope="admin"
        source="library"
        scene="system"
        :upload-prefix="picker.prefix"
        @confirm="applyPick" />
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, nextTick, inject } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import {
  Setting, Bell, User, Avatar, Picture
} from '@element-plus/icons-vue';
import { webInfoApi } from '@/api/index.js';
import uploadPicture from '../../../components/media/UploadPicture.vue';
import ImagePickerDialog from '../../../components/media/ImagePickerDialog.vue';

const $constant = inject('$constant');
const $common = inject('$common');

// 导航配置
const navItems = [
  { key: 'basic', label: '基础信息', icon: Setting },
  { key: 'notice', label: '站点公告', icon: Bell },
  { key: 'name', label: '随机名称', icon: User },
  { key: 'avatar', label: '随机头像', icon: Avatar },
  { key: 'cover', label: '随机封面', icon: Picture },
];
const activeSection = ref('basic');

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

onMounted(() => {
  getWebInfo();
});

const addBackgroundImage = (res) => {
  webInfo.backgroundImage = res;
};
// 背景来源单选即存（与网站状态开关同模式），避免漏点提交按钮导致观感不生效
const saveBackgroundSource = () => {
  updateWebInfo({ id: webInfo.id, backgroundSource: webInfo.backgroundSource });
};
const addAvatar = (res) => {
  webInfo.avatar = res;
};

// 选图容器：记录当前回填目标，上传前缀与字段保持一致
const picker = reactive({ visible: false, target: '', title: '', prefix: '' });
const PICKER_CONF = {
  backgroundImage: { title: '选择背景图片', prefix: 'webBackgroundImage' },
  avatar: { title: '选择站点头像', prefix: 'webAvatar' },
};
const openPicker = (target) => {
  const conf = PICKER_CONF[target];
  if (!conf) return;
  picker.target = target;
  picker.title = conf.title;
  picker.prefix = conf.prefix;
  picker.visible = true;
};
const applyPick = (file, url) => {
  webInfo[picker.target] = url;
};
const addRandomAvatar = (res) => {
  randomAvatar.value.push(res);
};
const addRandomCover = (res) => {
  randomCover.value.push(res);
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

/* 左右布局 */
.settings-layout {
  display: flex;
  gap: 20px;
  align-items: flex-start;
}

/* 左侧导航 */
.settings-nav {
  width: 180px;
  flex-shrink: 0;
  background: var(--admin-card);
  border-radius: 12px;
  border: 1px solid var(--admin-border);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
  overflow: hidden;
  position: sticky;
  top: 0;
}
.nav-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 16px 16px 12px;
  font-size: 14px;
  font-weight: 600;
  color: var(--admin-text);
  border-bottom: 1px solid var(--admin-border);
}
.nav-list {
  padding: 8px;
}
.nav-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 8px;
  cursor: pointer;
  font-size: 14px;
  color: var(--admin-text-regular);
  transition: all 0.15s ease;
}
.nav-item:hover {
  background: var(--admin-active-bg);
  color: var(--admin-text);
}
.nav-item.active {
  background: var(--admin-active-grad);
  color: var(--admin-accent);
  font-weight: 500;
}

/* 右侧内容区 */
.settings-content {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.setting-section {
  background: var(--admin-card);
  border-radius: 12px;
  border: 1px solid var(--admin-border);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
  overflow: hidden;
}
.section-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 600;
  color: var(--admin-text);
  padding: 16px 20px;
  border-bottom: 1px solid var(--admin-border);
  background: var(--admin-subtle);
}
.section-body {
  padding: 20px;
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
.switch-wrapper {
  display: flex;
  align-items: center;
  gap: 8px;
}
.switch-label {
  font-size: 13px;
  color: var(--admin-text-secondary);
}

/* 媒体输入（URL + 预览图） */
.media-input {
  display: flex;
  align-items: center;
  gap: 10px;
}
.settings-form {
  /* 双列网格已限制列宽，字段直接跟随列宽即可 */
  --pro-field-width: 100%;
}
.media-input .el-input {
  flex: 1;
  min-width: 0;
  max-width: none;
  width: auto;
}
.preview-thumb {
  border-radius: 4px;
  width: 48px;
  height: 48px;
  flex-shrink: 0;
  border: 1px solid var(--admin-border);
}

/* JSON 编辑器 */
.json-editor {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  width: 100%;
}
.json-editor .el-input {
  width: 100%;
}
.json-editor .el-button {
  height: 32px;
  padding: 0 18px;
  font-size: 12.5px;
}

/* 媒体上传区由全局 .form-uploader 统一控制尺寸 */

/* 标签云 */
.tag-cloud {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
}
.tag-input {
  width: 200px;
  margin: 0;
}
.tag-input-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-top: 8px;
}

/* 头像网格 */
.avatar-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}
.avatar-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  max-width: 100px;
}
.avatar-thumb {
  border-radius: 8px;
  width: 64px;
  height: 64px;
  border: 1px solid var(--admin-border);
}

/* 封面网格 */
.cover-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}
.cover-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  max-width: 120px;
}
.cover-thumb {
  border-radius: 8px;
  width: 96px;
  height: 64px;
  border: 1px solid var(--admin-border);
}

/* 底部重置条 */
.reset-bar {
  background: var(--admin-card);
  border-radius: 12px;
  border: 1px solid var(--admin-border);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
  padding: 12px 20px;
}
</style>
