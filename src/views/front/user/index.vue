<template>
  <div>
    <!-- 用户信息：左资料卡 + 右设置卡，卡片为不透明底色，直接压在布局的站点背景图上 -->
    <div class="user-page my-animation-hideToShow">
      <div class="user-page__layout">
        <!-- 左侧资料卡：封面 + 压边头像 + 图标信息行 -->
        <aside class="profile-card">
          <div class="profile-card__cover">
            <el-image class="profile-card__cover-img"
                      :src="bgImg"
                      fit="cover"
                      lazy>
              <template #error>
                <div class="profile-card__cover-empty"></div>
              </template>
            </el-image>
          </div>
          <div class="profile-card__body">
            <el-avatar class="profile-card__avatar"
                       :size="86"
                       :src="currentUser.avatar"
                       @click="changeDialog('修改头像')"></el-avatar>
            <div class="profile-card__name">{{ currentUser.username || '未命名用户' }}</div>
            <div class="profile-card__bio">{{ currentUser.introduction || '还没有填写个人简介～' }}</div>
            <ul class="profile-card__list">
              <li class="profile-card__row">
                <el-icon class="profile-card__icon"><Message/></el-icon>
                <span class="profile-card__text">{{ currentUser.email || '未绑定邮箱' }}</span>
              </li>
              <li class="profile-card__row">
                <el-icon class="profile-card__icon"><Iphone/></el-icon>
                <span class="profile-card__text">{{ currentUser.phoneNumber || '未绑定手机号' }}</span>
              </li>
              <li class="profile-card__row">
                <el-icon class="profile-card__icon"><Postcard/></el-icon>
                <span class="profile-card__text">{{ genderText }}</span>
              </li>
            </ul>
          </div>
        </aside>

        <!-- 右侧设置区 -->
        <div class="user-setting">
          <!-- 基本设置 -->
          <section class="setting-card">
            <h3 class="setting-card__title">基本设置</h3>
            <div class="setting-card__divider"></div>
            <div class="setting-form">
              <div class="setting-form__grid">
                <div class="setting-form__item">
                  <div class="setting-form__label">
                    <span class="setting-form__label-text">
                      <i class="setting-form__required">*</i>用户名
                    </span>
                  </div>
                  <el-input v-model="profileDraft.username"
                            :disabled="!editing"
                            maxlength="30"
                            placeholder="请输入用户名"></el-input>
                </div>
                <div class="setting-form__item">
                  <div class="setting-form__label">
                    <span class="setting-form__label-text">性别</span>
                  </div>
                  <el-select v-model="profileDraft.gender" :disabled="!editing" placeholder="请选择性别">
                    <el-option v-for="item in genderOptions"
                               :key="item.value"
                               :label="item.label"
                               :value="item.value"></el-option>
                  </el-select>
                </div>
                <div class="setting-form__item">
                  <div class="setting-form__label">
                    <span class="setting-form__label-text">邮箱</span>
                    <!-- 邮箱/手机号要走验证码，沿用原有弹窗链路，不放进可编辑表单 -->
                    <span class="setting-form__link"
                          @click="changeDialog($common.isEmpty(currentUser.email) ? '绑定邮箱' : '修改邮箱')">
                      {{ $common.isEmpty(currentUser.email) ? '绑定' : '修改' }}
                    </span>
                  </div>
                  <el-input :model-value="currentUser.email" disabled placeholder="未绑定邮箱"></el-input>
                </div>
                <div class="setting-form__item">
                  <div class="setting-form__label">
                    <span class="setting-form__label-text">手机号</span>
                    <!-- 不给绑定/修改入口：后端 getCodeForBind 的 flag=1 分支只把验证码写日志，
                         没有短信通道，用户拿不到验证码；邮箱分支真实发信，所以保留邮箱入口 -->
                  </div>
                  <el-input :model-value="currentUser.phoneNumber" disabled placeholder="未绑定手机号"></el-input>
                </div>
              </div>
              <div class="setting-form__item setting-form__item--full">
                <div class="setting-form__label">
                  <span class="setting-form__label-text">个人介绍</span>
                </div>
                <el-input v-model="profileDraft.introduction"
                          :disabled="!editing"
                          type="textarea"
                          :rows="4"
                          maxlength="60"
                          show-word-limit
                          placeholder="介绍一下你自己吧"></el-input>
              </div>
              <div class="setting-form__footer">
                <el-button v-if="!editing" type="primary" @click="startEdit">编辑</el-button>
                <template v-else>
                  <el-button @click="cancelEdit">取消</el-button>
                  <el-button type="primary" :loading="saving" @click="submitUserInfo">保存</el-button>
                </template>
              </div>
            </div>
          </section>

          <!-- 更改密码 -->
          <section class="setting-card">
            <h3 class="setting-card__title">更改密码</h3>
            <div class="setting-card__divider"></div>
            <div class="setting-form">
              <div class="setting-form__item setting-form__item--full">
                <div class="setting-form__label">
                  <span class="setting-form__label-text">当前密码</span>
                </div>
                <el-input v-model="passwordForm.current"
                          type="password"
                          autocomplete="current-password"
                          show-password
                          placeholder="请输入当前密码"></el-input>
              </div>
              <div class="setting-form__item setting-form__item--full">
                <div class="setting-form__label">
                  <span class="setting-form__label-text">新密码</span>
                </div>
                <el-input v-model="passwordForm.next"
                          type="password"
                          maxlength="30"
                          autocomplete="new-password"
                          show-password
                          placeholder="请输入新密码"></el-input>
              </div>
              <div class="setting-form__item setting-form__item--full">
                <div class="setting-form__label">
                  <span class="setting-form__label-text">确认新密码</span>
                </div>
                <el-input v-model="passwordForm.confirm"
                          type="password"
                          maxlength="30"
                          autocomplete="new-password"
                          show-password
                          placeholder="请再次输入新密码"></el-input>
              </div>
              <div class="setting-form__tip">密码修改成功后当前账号的登录状态会全部失效，需要使用新密码重新登录。</div>
              <div class="setting-form__footer">
                <el-button type="primary" :loading="passwordSaving" @click="submitPassword">确认修改</el-button>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>


    <el-dialog :title="dialogTitle"
               v-model="showDialog"
               width="30%"
               :before-close="clearDialog"
               :append-to-body="true"
               :close-on-click-modal="false"
               center>
      <div class="myCenter" style="flex-direction: column">
        <div>
          <div v-if="dialogTitle === '修改邮箱' || dialogTitle === '绑定邮箱'">
            <div style="margin-bottom: 5px">邮箱：</div>
            <el-input v-model="email"></el-input>
            <div style="margin-top: 10px;margin-bottom: 5px">验证码：</div>
            <el-input v-model="code"></el-input>
            <div style="margin-top: 10px;margin-bottom: 5px">密码：</div>
            <el-input v-model="password"></el-input>
          </div>
          <div v-else-if="dialogTitle === '修改头像'">
            <div style="margin-bottom: 10px">
              <el-button type="primary" plain @click="avatarPickerVisible = true">从我上传的图片选择</el-button>
            </div>
            <uploadPicture scope="web" :prefix="'userAvatar'" @addPicture="addPicture" :maxSize="1"
                           :maxNumber="1"></uploadPicture>
            <!-- 选图容器：列表里没有想要的图时，可在弹窗内直接上传 -->
            <imagePickerDialog
              v-model="avatarPickerVisible"
              title="选择头像"
              scope="web"
              source="mine"
              scene="avatar"
              upload-prefix="userAvatar"
              :max-size="1"
              @confirm="applyAvatarPick" />
          </div>
          <div v-else-if="dialogTitle === '邮箱验证码'">
            <div>
              <div style="margin-bottom: 5px">邮箱：</div>
              <el-input v-model="email"></el-input>
              <div style="margin-top: 10px;margin-bottom: 5px">验证码：</div>
              <el-input v-model="code"></el-input>
            </div>
          </div>
        </div>
        <div style="display: flex;margin-top: 30px" v-show="dialogTitle !== '修改头像'">
          <proButton :info="'验证码'"
                     v-show="dialogTitle === '修改邮箱' || dialogTitle === '绑定邮箱' || dialogTitle === '邮箱验证码'"
                     @click="getCode()"
                     :before="$constant.before_color_1"
                     :after="$constant.after_color_1"
                     style="margin-right: 20px">
          </proButton>
          <proButton :info="'提交'"
                     @click="submitDialog()"
                     :before="$constant.before_color_2"
                     :after="$constant.after_color_2">
          </proButton>
        </div>
      </div>
    </el-dialog>

    <!-- 图形验证码弹层：绑定/修改邮箱发验证码前的人机校验 -->
    <el-dialog v-model="captchaShow"
               :modal="false"
               :modal-penetrable="true"
               width="25%"
               title="图形验证码"
               center
               align-center
               :before-close="captchaClose">
      <div class="captcha-container myCenter">
        <div style="margin: 20px auto;">
          <div>
            <el-image class="my-el-image captcha-image"
                      lazy
                      :src="captchaImg"
                      fit="cover"/>
          </div>
          <div>
            <el-input v-model="captcha" size="large" autocomplete="off"/>
          </div>
        </div>

        <!--底部按钮-->
        <div class="myCenter">
          <proButton style="margin-right: 20px;"
                     :info="'取消'"
                     @click="captchaSubCancel"
                     :before="$constant.before_color_1"
                     :after="$constant.after_color_2"/>
          <proButton :info="'确定'"
                     @click="captchaSubConfirm"
                     :before="$constant.before_color_2"
                     :after="$constant.after_color_2"/>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import {computed, defineAsyncComponent, inject, ref, watch} from 'vue'
import {ElMessage, ElMessageBox} from 'element-plus'
import {Iphone, Message, Postcard} from '@element-plus/icons-vue'
import {useUserStore, useWebInfoStore} from '@/stores'
import {authApi, userApi} from '@/api/index.js'
import {EmailBizType} from "@/constant/index.js";

// 获取注入的全局属性
const $common = inject('$common')
const $constant = inject('$constant')

// 异步导入组件
const proButton = defineAsyncComponent(() => import("../../../components/base/ProButton.vue"))
const uploadPicture = defineAsyncComponent(() => import("../../../components/media/UploadPicture.vue"))
const imagePickerDialog = defineAsyncComponent(() => import("../../../components/media/ImagePickerDialog.vue"))

// 状态管理
const userStore = useUserStore()
const webInfoStore = useWebInfoStore()

// 背景图片
const bgImg = webInfoStore.webInfo.randomCover[Math.floor(Math.random() * webInfoStore.webInfo.randomCover.length)]

const code = ref("")
const email = ref("")
const avatar = ref("")
const password = ref("") // 邮箱绑定/修改弹窗中的密码字段
const showDialog = ref(false)
const dialogTitle = ref("")
const captchaShow = ref(false)
const captchaImg = ref('')
const verifyuuid = ref('')
const captcha = ref('')

// 计算属性
const currentUser = computed(() => userStore.currentUser)

// 性别选项：资料卡文案与表单选项共用一份定义
const genderOptions = [
  {value: 0, label: '薛定谔的猫'},
  {value: 1, label: '男'},
  {value: 2, label: '女'},
]
const genderText = computed(() => {
  const item = genderOptions.find(option => option.value === Number(currentUser.value.gender))
  return item ? item.label : '未设置'
})

// 基本设置：编辑态使用本地草稿，避免直接改写 store 里的会话资料
const editing = ref(false)
const saving = ref(false)
const profileDraft = ref({username: '', gender: 0, introduction: ''})

const resetProfileDraft = () => {
  profileDraft.value = {
    username: currentUser.value.username || '',
    gender: Number(currentUser.value.gender) || 0,
    introduction: currentUser.value.introduction || '',
  }
}

// 非编辑态下跟随会话更新（改头像、保存成功后都会重新同步）
watch(currentUser, () => {
  if (!editing.value) {
    resetProfileDraft()
  }
}, {immediate: true, deep: true})

const startEdit = () => {
  resetProfileDraft()
  editing.value = true
}

const cancelEdit = () => {
  editing.value = false
  resetProfileDraft()
}

// 更改密码
const passwordForm = ref({current: '', next: '', confirm: ''})
const passwordSaving = ref(false)

// 上传头像回调
const addPicture = (res) => {
  avatar.value = res
  submitDialog()
}

// 从已有图片中选头像：与上传回调走同一条提交链路
const avatarPickerVisible = ref(false)
const applyAvatarPick = (file, url) => {
  avatar.value = url
  submitDialog()
}

const captchaClose = () => {
  // console.log("关闭验证码对话框")
  captchaShow.value = false
}
const captchaSubCancel = () => {
  captchaClose()
  captcha.value = ''
}
const captchaSubConfirm = async () => {
  if ($common.isEmpty(email.value)) {
    ElMessage.error("请输入邮箱验证码!")
    return
  }

  if ($common.isEmpty(captcha.value)) {
    ElMessage.error("请输入图形验证码！")
    return
  }

  const res = await authApi.captchaCheck({uuid: verifyuuid.value, code: captcha.value})
  if (!res) {
    ElMessage.error("验证码错误！")

  } else {
    captchaClose()
    captcha.value = ''
    dialogTitle.value = "邮箱验证码"
    await authApi.emailCode({email: email.value, bizType: EmailBizType.REGISTER})
    ElMessage.success("验证码已发送，请注意查收！")
  }
  // console.log('res:', res)
}

// 提交用户信息
const submitUserInfo = async () => {
  if (!checkParameters()) {
    return
  }

  let user = {
    username: profileDraft.value.username.trim(),
    gender: profileDraft.value.gender,
    // 始终带上简介：后端 updateById 只忽略 null，传空串才能把简介清空（编辑表单必须能减字段）
    introduction: profileDraft.value.introduction.trim()
  }

  saving.value = true
  try {
    const res = await userApi.updateUserInfo(user)
    if (!$common.isEmpty(res)) {
      editing.value = false
      userStore.loadCurrentUser(res)
      // 不依赖 watcher 触发时机：会话更新可发生在 editing 变 false 之前，这里显式回拉一次
      resetProfileDraft()
      ElMessage({
        message: "修改成功！",
        type: "success"
      })
    }
  } catch (error) {
    ElMessage({
      message: error.message,
      type: "error"
    })
  } finally {
    saving.value = false
  }
}

// 检查参数同时赋值：只有邮箱绑定/修改会走验证码通道，手机号后端无短信通道故不提供入口
const checkParams = (params) => {
  if (dialogTitle.value === "修改邮箱" || dialogTitle.value === "绑定邮箱"
      || dialogTitle.value === "邮箱验证码") {
    params.flag = 2
    if (verifyEmail()) {
      params.place = email.value
      return true
    }
  }
  return false
}

const checkParameters = () => {
  if ($common.isEmpty(profileDraft.value.username)) {
    ElMessage({
      message: "请输入用户名！",
      type: "error"
    })
    return false
  }

  if (profileDraft.value.username.indexOf(" ") !== -1) {
    ElMessage({
      message: "用户名不能包含空格！",
      type: "error"
    })
    return false
  }
  return true
}

// 切换对话框：入参仅 修改头像/绑定邮箱/修改邮箱，邮箱合法性在提交时由 verifyEmail 校验
const changeDialog = (value) => {
  dialogTitle.value = value
  showDialog.value = true
}

// 提交对话框内容
const submitDialog = async () => {
  if (dialogTitle.value === "修改头像") {
    if ($common.isEmpty(avatar.value)) {
      ElMessage({
        message: "请上传头像！",
        type: "error"
      })
    } else {
      let user = {
        avatar: avatar.value.trim()
      }

      try {
        const res = await userApi.updateUserInfo(user)
        if (!$common.isEmpty(res)) {
          userStore.loadCurrentUser(res)
          clearDialog()
          ElMessage({
            message: "修改成功！",
            type: "success"
          })
        }
      } catch (error) {
        ElMessage({
          message: error.message,
          type: "error"
        })
      }
    }
  } else if (dialogTitle.value === "修改邮箱" || dialogTitle.value === "绑定邮箱") {
    updateSecretInfo()
  } else if (dialogTitle.value === "邮箱验证码") {
    showDialog.value = false
  }
}

// 更新密码等敏感信息
const updateSecretInfo = async () => {
  if ($common.isEmpty(code.value)) {
    ElMessage({
      message: "请输入验证码！",
      type: "error"
    })
    return
  }
  if ($common.isEmpty(password.value)) {
    ElMessage({
      message: "请输入密码！",
      type: "error"
    })
    return
  }
  let params = {
    code: code.value.trim(),
    password: $common.encrypt(password.value.trim())
  }
  if (!checkParams(params)) {
    return
  }

  try {
    const res = await userApi.updateSecretInfo(params, false, false)
    if (!$common.isEmpty(res)) {
      userStore.loadCurrentUser(res)
      clearDialog()
      ElMessage({
        message: "修改成功！",
        type: "success"
      })
    }
  } catch (error) {
    ElMessage({
      message: error.message,
      type: "error"
    })
  }
}

// 更改密码：flag=3 时后端会吊销该用户全部会话，本地会话同步清除后页面回到未登录态
const submitPassword = async () => {
  if ($common.isEmpty(passwordForm.value.current)) {
    ElMessage({message: "请输入当前密码！", type: "error"})
    return
  }
  if ($common.isEmpty(passwordForm.value.next)) {
    ElMessage({message: "请输入新密码！", type: "error"})
    return
  }
  if (passwordForm.value.next !== passwordForm.value.confirm) {
    ElMessage({message: "两次输入的新密码不一致！", type: "error"})
    return
  }
  if (passwordForm.value.next === passwordForm.value.current) {
    ElMessage({message: "新密码不能与当前密码相同！", type: "error"})
    return
  }

  try {
    await ElMessageBox.confirm('修改成功后需要重新登录，确认继续？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
      center: true
    })
  } catch (error) {
    // 取消操作不做任何处理
    return
  }

  passwordSaving.value = true
  try {
    // 接口约定：flag=3 时 place 传明文的当前密码，password 传加密后的新密码
    await userApi.updateSecretInfo({
      place: passwordForm.value.current.trim(),
      flag: 3,
      password: $common.encrypt(passwordForm.value.next.trim())
    }, false, false)
    passwordForm.value = {current: '', next: '', confirm: ''}
    ElMessage.success("密码修改成功，请使用新密码重新登录！")
  } catch (error) {
    ElMessage({
      message: error.message,
      type: "error"
    })
  } finally {
    passwordSaving.value = false
  }
}

// 清理对话框
const clearDialog = () => {
  showDialog.value = false
  email.value = ""
  password.value = ""
  code.value = ""
}

// 获取验证码
const getCode = async () => {
  if (!verifyEmail()) return
  captchaShow.value = true
  const res = await authApi.getCaptchaCode({flag: true, email: email.value})
  captchaImg.value = res.img
  verifyuuid.value = res.uuid
}

const verifyEmail = () => {
  if ($common.isEmpty(email.value)) {
    ElMessage({
      message: "请输入邮箱！",
      type: "error"
    })
    return false
  }
  if (!(/^\w+@[a-zA-Z0-9]{2,10}(?:\.[a-z]{2,4}){1,3}$/.test(email.value))) {
    ElMessage({
      message: "邮箱格式有误！",
      type: "error"
    })
    return false
  }
  return true
}

</script>

<style scoped>

/* 个人中心：左侧资料卡 + 右侧设置卡 */
.user-page {
  /* 底色与顶部让位由 FrontLayout 承担（.index-container 铺站点背景图，#main-container 已留 60px） */
  box-sizing: border-box;
  padding: 24px 5vw 60px;
}

.user-page__layout {
  display: grid;
  grid-template-columns: 300px minmax(0, 1fr);
  gap: 24px;
  align-items: start;
  max-width: 1180px;
  margin: 0 auto;
}

/* 卡片统一用不透明底色压在站点背景图上，暗色由 uiStore.changeColor 切换变量自动换肤 */
.profile-card,
.setting-card {
  background: var(--favoriteBg);
  border: 1px solid var(--borderColor);
  border-radius: 12px;
  box-shadow: 0 2px 12px var(--miniMask);
  color: var(--articleFontColor);
}

.profile-card {
  overflow: hidden;
}

.profile-card__cover {
  height: 150px;
  /* 封面图加载失败时露出主题渐变，与 FrontLayout 的兜底层同一做法，不留一块死灰 */
  background: var(--gradualBackground);
}

.profile-card__cover-img {
  display: block;
  width: 100%;
  height: 100%;
}

.profile-card__cover-empty {
  width: 100%;
  height: 100%;
}

.profile-card__body {
  padding: 0 20px 24px;
  text-align: center;
}

/* 负 margin 让头像下沿压住封面，复刻参考图的压边效果 */
.profile-card__avatar {
  position: relative;
  margin-top: -43px;
  border: 4px solid var(--favoriteBg);
  background: var(--favoriteBg);
  cursor: pointer;
}

.profile-card__name {
  margin-top: 12px;
  font-size: 18px;
  font-weight: 600;
  color: var(--articleFontColor);
}

.profile-card__bio {
  margin-top: 8px;
  font-size: 13px;
  line-height: 1.6;
  color: var(--articleGreyFontColor);
}

.profile-card__list {
  margin: 20px 0 0;
  padding: 0;
  list-style: none;
  text-align: left;
}

.profile-card__row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 7px 0;
  font-size: 14px;
  color: var(--articleGreyFontColor);
}

.profile-card__icon {
  flex-shrink: 0;
  font-size: 16px;
}

.profile-card__text {
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.user-setting {
  display: flex;
  flex-direction: column;
  gap: 24px;
  min-width: 0;
}

.setting-card {
  padding: 22px 24px 24px;
}

.setting-card__title {
  margin: 0;
  font-size: 17px;
  font-weight: 600;
  color: var(--articleFontColor);
}

.setting-card__divider {
  height: 1px;
  margin: 16px 0 22px;
  background: var(--borderColor);
}

.setting-form__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  column-gap: 24px;
  row-gap: 20px;
}

.setting-form__item {
  min-width: 0;
}

.setting-form__item--full {
  margin-top: 20px;
}

.setting-form__label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
  font-size: 13px;
  color: var(--articleGreyFontColor);
}

/* 标题文本整块参与 space-between，避免必填星号被当成独立弹性项推到行首 */
.setting-form__label-text {
  min-width: 0;
}

.setting-form__required {
  margin-right: 3px;
  font-style: normal;
  color: var(--red);
}

.setting-form__link {
  font-size: 12px;
  color: var(--primary-blue);
  cursor: pointer;
  user-select: none;
}

.setting-form__link:hover {
  opacity: 0.75;
}

.setting-form__tip {
  margin-top: 16px;
  font-size: 12px;
  line-height: 1.6;
  color: var(--articleGreyFontColor);
}

.setting-form__footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 22px;
}

/* 输入框保留 Element Plus 默认白底：暗色下白底输入框落在深色卡片上，对比度反而更稳 */
.setting-form :deep(.el-input),
.setting-form :deep(.el-select) {
  width: 100%;
}

/* 禁用态输入框（邮箱/手机号等只读字段）：EP 用 -webkit-text-fill-color 写死 #a8abb2，
   落在浅灰底上对比度不够；输入框底色不随主题变，所以文字也不能用主题变量，固定用 EP 正文色 */
.setting-form :deep(.el-input.is-disabled .el-input__inner),
.setting-form :deep(.el-textarea.is-disabled .el-textarea__inner) {
  color: var(--el-text-color-regular);
  -webkit-text-fill-color: var(--el-text-color-regular);
}

@media screen and (max-width: 920px) {
  .user-page {
    padding: 16px 4vw 40px;
  }

  .user-page__layout {
    grid-template-columns: minmax(0, 1fr);
  }

  .setting-form__grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

.captcha-container {
  margin-bottom: 15px;
  flex-direction: column;
}

.captcha-image {
  border-radius: 15px;
}
</style>
