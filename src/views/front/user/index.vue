<template>
  <div>
    <!-- 登陆和注册 -->
    <div v-if="$common.isEmpty(currentUser)"
         class="myCenter in-up-container my-animation-hideToShow">
      <!-- 背景图片 webInfoStore.webInfo.randomCover[Math.floor(Math.random() * webInfoStore.webInfo.randomCover.length)] -->
      <el-image class="my-el-image"
                style="position: absolute"
                v-once
                lazy
                :src="bgImg"
                fit="cover">
        <div slot="error" class="image-slot"></div>
      </el-image>

      <div class="sign-container">
        <div class="sign-img">
          <div class="el-image my-el-image" style="border-radius: 15px; overflow: hidden;">
            <!--<img :src="bgImg" class="el-image__inner"-->
            <img src="https://file.helloljm.com/assets/backgroundPicture.jpg" class="el-image__inner"
                 style="object-fit: cover;" alt="背景图">
          </div>
        </div>

        <div class="sign-box">
          <div class="myCenter" style="height: 30px ;">
            <h2>青肆</h2>
          </div>
          <div>
            <div v-if="isLogin">
              <div class="sign-box__body">
                <div class="sign-box__title">登录</div>
                <div class="sign-box__button" @click="changeLoginCard">没有账号？立即注册 &gt;</div>
              </div>

              <div>
                <div>
                  <div>
                    <div class="line-form">
                      <input v-model="account" type="text" placeholder="用户名/邮箱"
                             class="line-form-input">
                    </div>
                    <div class="line-form" style="margin-top: 20px;">
                      <input v-model="loginPwd" autocomplete="current-password" type="password"
                             placeholder="登录密码"
                             class="line-form-input">
                    </div>
                    <div style="display: flex; justify-content: flex-end;">
                      <div class="account-login-btn" @click="changeDialog1">忘记密码</div>
                      <div class="account-login-btn" @click="changeDialog1">免密登录</div>
                    </div>
                  </div>

                  <div class="login-btn" @click="login()"
                       style="background: linear-gradient(135deg, rgb(89, 195, 251) 10%, rgb(38, 141, 247) 100%);">
                    <i aria-hidden="true"></i> 登录
                  </div>
                </div>

                <div class="social-separator">社交账号登录</div>

                <div class="social-loginbar">
                  <div class="social-loginbar-item">
                    <i style="vertical-align: middle;">
                      <svg viewBox="0 0 1024 1024" width="30" height="30">
                        <path
                            d="M512 21.12c-271.488 0-491.52 220.032-491.52 491.52s220.032 491.52 491.52 491.52 491.52-220.032 491.52-491.52-220.032-491.52-491.52-491.52z m267.392 630.144c-4.096 11.776-9.856 17.792-17.28 17.792-1.92 0-3.84-0.768-6.016-2.304-2.176-1.536-4.096-3.328-5.888-5.504-1.792-2.048-3.712-4.736-5.888-8.064-2.176-3.328-3.84-6.016-4.992-8.192-1.152-2.176-2.56-4.864-4.224-8.064-1.664-3.2-2.56-4.992-2.816-5.504-0.256-0.256-0.512-0.256-0.896-0.256l-1.536 1.28c-12.288 32-25.984 55.168-41.088 69.504 4.096 4.096 10.496 8.192 19.2 12.032s15.744 8.192 21.504 12.928c5.76 4.736 9.344 11.52 11.008 20.224-0.384 0.768-0.896 2.432-1.28 4.992-0.384 2.432-1.152 4.352-2.176 5.632-13.312 20.096-44.672 30.208-94.08 30.208-11.008 0-22.528-0.896-34.432-2.816-11.904-1.92-22.144-3.968-30.464-6.272-8.448-2.304-19.2-5.376-32.512-9.344-3.072-1.024-5.504-1.792-7.168-2.176-2.944-0.768-7.68-1.28-14.336-1.408s-10.752-0.256-12.416-0.512c-8.448 9.344-21.76 16.128-39.68 20.224-17.92 4.096-35.456 6.272-52.48 6.272-7.296 0-14.464-0.128-21.504-0.512-7.04-0.256-16.768-1.28-28.928-2.816-12.288-1.536-22.784-3.712-31.488-6.4-8.704-2.688-16.384-6.912-23.168-12.416-6.784-5.632-10.112-12.288-10.112-19.968 0-8.32 1.024-14.464 3.072-18.56 2.048-4.096 6.272-9.088 12.8-15.104 2.304-0.384 6.528-1.792 12.672-4.096 6.144-2.304 11.264-3.584 15.36-3.712 0.768 0 2.304-0.256 4.352-0.64 0.384-0.384 0.64-0.896 0.64-1.28l-0.64-0.896c-9.984-2.304-21.12-13.184-33.664-32.896-12.416-19.584-20.096-35.84-22.784-48.768l-1.536-0.896c-0.768 0-2.048 2.048-3.712 6.272-3.712 8.448-9.344 16.256-17.024 23.168-7.552 6.912-15.616 10.88-24.192 11.648h-0.256c-0.768 0-1.408-0.512-1.92-1.408-0.384-0.896-0.896-1.536-1.536-1.664-4.736-11.264-7.168-21.632-7.168-31.104 0-57.088 26.112-105.472 78.464-145.152-1.664-3.968-2.432-9.344-2.432-16.256 0-4.096 1.152-9.216 3.456-15.232s4.736-10.752 7.424-13.952c-0.256-4.608 0.512-10.112 2.304-16.512s4.096-10.88 7.04-13.44c0-28.8 9.6-58.752 28.8-89.856 19.2-31.104 41.728-52.736 67.712-65.28 28.8-13.696 62.464-20.608 100.864-20.608 27.648 0 55.168 5.76 82.816 17.152 10.24 4.352 19.584 9.344 28.032 14.976 8.448 5.632 15.872 11.392 22.144 17.408s11.904 13.056 17.152 21.12c5.248 8.064 9.6 15.744 13.056 23.04s6.912 16 10.112 26.368c3.2 10.24 5.888 19.584 7.936 27.904s4.352 18.432 6.912 30.464l0.256 1.536c11.392 17.28 17.152 32.768 17.152 46.72 0 2.944-0.896 7.04-2.816 12.416-1.92 5.376-2.816 9.344-2.816 11.776 0 0.256 0.128 0.512 0.512 1.152 0.256 0.512 0.64 1.024 1.152 1.536 0.384 0.512 0.64 0.896 0.64 1.152 16 23.68 28.544 45.952 37.504 66.816 9.088 20.864 13.568 42.496 13.568 64.896-0.256 8.96-2.304 19.328-6.272 31.232z"
                            fill="#EC502B"></path>
                      </svg>
                    </i>
                  </div>
                </div>
              </div>
            </div>

            <!-- 注册 -->
            <div v-else>
              <div class="sign-box__body">
                <div class="sign-box__title">注册</div>
                <div class="sign-box__button" @click="changeLoginCard">已有账号？立即登录 &gt;</div>
              </div>
              <div>
                <div>
                  <div class="line-form">
                    <input v-model="username" type="text" maxlength="30" placeholder="用户名"
                           class="line-form-input">
                  </div>
                  <div class="line-form" style="margin-top: 20px;">
                    <input v-model="registPwd"
                           type="password"
                           autocomplete="new-password"
                           maxlength="30"
                           placeholder="登录密码"
                           class="line-form-input">
                  </div>
                  <div class="line-form" style="margin-top: 20px;">
                    <input v-model="email"
                           type="text"
                           placeholder="邮箱"
                           class="line-form-input">
                  </div>
                  <div class="line-form" style="margin-top: 20px; position: relative;">
                    <input v-model="code" autocomplete="off" type="text" placeholder="验证码"
                           class="line-form-input">
                    <button class="send-btn" @click="getCode">验证码</button>
                  </div>
                </div>
                <div class="login-btn" @click="register"
                     style="background: linear-gradient(135deg, rgb(96, 228, 100) 10%, rgb(92, 184, 91) 100%);">
                  <i aria-hidden="true"></i> 注册
                </div>
              </div>
            </div>

          </div>

        </div>
      </div>


      <!--图形验证码弹层-->
      <el-dialog v-model="captchaShow"
                 :modal="false"
                 :modal-penetrable="true"
                 width="25%"
                 title="图形验证码"
                 center
                 align-center

                 :before-close="captchaClose">

        <div class="captcha-container myCenter ">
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

      <!-- 忘记密码容器 -->
      <div v-if="changeFlag.forgetPwd" class="ground-glass-bg fwd-body">
        <div style="font-size: 20px;margin-top: 10px;">忘记密码</div>
        <div class="fwd-close" @click="fwdClose">❌︎</div>

        <div class="fwd-input-box">
          <div>邮箱</div>
          <input v-model="email"
                 type="text"
                 class="fwd-input ">
        </div>


        <div class="fwd-input-box">
          <div>新密码</div>
          <input v-model="registPwd"
                 :type="showPwd ? 'text' : 'password'"
                 autocomplete="new-password"
                 maxlength="30"
                 class="fwd-input">
          <i v-if="showPwd" class="fwd-eye" @click="showPwd=!showPwd">
            <svg t="1764851214710" class="icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg"
                 p-id="2896" width="23" height="23">
              <path
                  d="M512 768c-183.466667 0-328.533333-85.333333-426.666667-256 98.133333-170.666667 243.2-256 426.666667-256s328.533333 85.333333 426.666667 256c-98.133333 170.666667-243.2 256-426.666667 256z m8.533333-426.666667c-128 0-256 55.466667-328.533333 170.666667 72.533333 115.2 200.533333 170.666667 328.533333 170.666667s238.933333-55.466667 311.466667-170.666667c-72.533333-115.2-183.466667-170.666667-311.466667-170.666667z m-8.533333 298.666667c-72.533333 0-128-55.466667-128-128s55.466667-128 128-128 128 55.466667 128 128-55.466667 128-128 128z m0-85.333333c25.6 0 42.666667-17.066667 42.666667-42.666667s-17.066667-42.666667-42.666667-42.666667-42.666667 17.066667-42.666667 42.666667 17.066667 42.666667 42.666667 42.666667z"
                  fill="#444444" p-id="2897"></path>
            </svg>
          </i>
          <i v-else class="fwd-eye" @click="showPwd=!showPwd">
            <svg t="1764851356786" class="icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg"
                 p-id="3397" width="23" height="23">
              <path
                  d="M422.4 776.533333l76.8-76.8h8.533333c145.066667 0 251.733333-55.466667 332.8-170.666666-25.6-34.133333-55.466667-64-85.333333-89.6L819.2 384c46.933333 38.4 85.333333 89.6 119.466667 145.066667-98.133333 170.666667-243.2 251.733333-426.666667 251.733333-29.866667 4.266667-59.733333 0-89.6-4.266667z m-238.933333-119.466666c-34.133333-34.133333-68.266667-76.8-98.133334-128 98.133333-170.666667 243.2-251.733333 426.666667-251.733334h46.933333l-85.333333 85.333334c-128 8.533333-226.133333 64-298.666667 166.4 17.066667 25.6 38.4 51.2 59.733334 68.266666l-51.2 59.733334zM755.2 213.333333l59.733333 59.733334L277.333333 810.666667l-59.733333-59.733334L755.2 213.333333z"
                  fill="#444444" p-id="3398"></path>
            </svg>
          </i>
        </div>

        <div class="fwd-input-box">
          <div>验证码</div>
          <div style=" position: relative;">
            <input v-model="code" autocomplete="off" type="text"
                   class="fwd-input">
            <button class="send-btn" @click="emailCode(EmailBizType.RESET_PWD)" style="height: 100%;right: 1px;">发送
            </button>
          </div>
        </div>

        <div style="margin-top:10px">
          <el-button type="primary" plain round @click="resetPwdForFgtPwd">提交新密码</el-button>
        </div>

      </div>


    </div>


    <!-- 用户信息：左资料卡 + 右设置卡，卡片为不透明底色，直接压在布局的站点背景图上 -->
    <div v-else class="user-page my-animation-hideToShow">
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
                    <span class="setting-form__link"
                          @click="changeDialog($common.isEmpty(currentUser.phoneNumber) ? '绑定手机号' : '修改手机号')">
                      {{ $common.isEmpty(currentUser.phoneNumber) ? '绑定' : '修改' }}
                    </span>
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
          <div v-if="dialogTitle === '修改手机号' || dialogTitle === '绑定手机号'">
            <div style="margin-bottom: 5px">手机号：</div>
            <el-input v-model="phoneNum"></el-input>
            <div style="margin-top: 10px;margin-bottom: 5px">验证码：</div>
            <el-input v-model="code"></el-input>
            <div style="margin-top: 10px;margin-bottom: 5px">密码：</div>
            <el-input v-model="password"></el-input>
          </div>
          <div v-else-if="dialogTitle === '修改邮箱' || dialogTitle === '绑定邮箱'">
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
          <div v-else-if="dialogTitle === '找回密码'">
            <div class="myCenter" style="margin-bottom: 12px">
              <el-radio-group v-model="pwdFlag">
                <el-radio :label="1" style="margin-right: 10px">手机号</el-radio>
                <el-radio :label="2">邮箱</el-radio>
              </el-radio-group>
            </div>
            <div v-if="pwdFlag === 1">
              <div style="margin-bottom: 5px">手机号：</div>
              <el-input v-model="phoneNum"></el-input>
              <div style="margin-top: 10px;margin-bottom: 5px">验证码：</div>
              <el-input v-model="code"></el-input>
              <div style="margin-top: 10px;margin-bottom: 5px">新密码：</div>
              <el-input maxlength="30" v-model="password"></el-input>
            </div>
            <div v-else-if="pwdFlag === 2">
              <div style="margin-bottom: 5px">邮箱：</div>
              <el-input v-model="email"></el-input>
              <div style="margin-top: 10px;margin-bottom: 5px">验证码：</div>
              <el-input v-model="code"></el-input>
              <div style="margin-top: 10px;margin-bottom: 5px">新密码：</div>
              <el-input maxlength="30" v-model="password"></el-input>
            </div>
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
          <proButton :info="codeString"
                     v-show="dialogTitle === '修改手机号' || dialogTitle === '绑定手机号' || dialogTitle === '修改邮箱' || dialogTitle === '绑定邮箱' || dialogTitle === '找回密码' || dialogTitle === '邮箱验证码'"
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
  </div>
</template>

<script setup>
import {computed, defineAsyncComponent, inject, onUnmounted, ref, watch} from 'vue'
import {useRouter} from 'vue-router'
import {ElMessage, ElMessageBox} from 'element-plus'
import {Iphone, Message, Postcard} from '@element-plus/icons-vue'
import {useAuthStore, useUserStore, useWebInfoStore} from '@/stores'
import {authApi, userApi} from '@/api/index.js'
import {EmailBizType} from "@/constant/index.js";

const router = useRouter()

// 获取注入的全局属性
const $common = inject('$common')
const $constant = inject('$constant')

// 异步导入组件
const proButton = defineAsyncComponent(() => import("../../../components/base/ProButton.vue"))
const uploadPicture = defineAsyncComponent(() => import("../../../components/media/UploadPicture.vue"))
const imagePickerDialog = defineAsyncComponent(() => import("../../../components/media/ImagePickerDialog.vue"))

// 状态管理
// ... existing code ...
const userStore = useUserStore()
const webInfoStore = useWebInfoStore()
const authStore = useAuthStore()

// 背景图片
const bgImg = webInfoStore.webInfo.randomCover[Math.floor(Math.random() * webInfoStore.webInfo.randomCover.length)]

// 登录参数
const account = ref("")
const loginPwd = ref("")
// 注册参数
const username = ref("")
const registPwd = ref("")
const code = ref("")
const phoneNum = ref("")
const email = ref("")
const avatar = ref("")
const password = ref("") // 新增密码变量，用于对话框
const showDialog = ref(false)
const showRegist = ref(false)
const dialogTitle = ref("")
const codeString = ref("验证码")
const pwdFlag = ref(null)
const isLogin = ref(true)
let intervalCode = null
const captchaShow = ref(false)
const captchaImg = ref('')
const verifyuuid = ref('')
const captcha = ref('')
const changeFlag = ref({
  forgetPwd: false, // 忘记密码
  register: false,
  bindPhone: false,
  bindEmail: false,
  changePhone: false,
  changeEmail: false,
})
const showPwd = ref(false)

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

// 清理定时器
onUnmounted(() => {
  if (intervalCode) {
    clearInterval(intervalCode)
  }
})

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

// 新切换登录/注册面板
const changeLoginCard = () => {
  isLogin.value = !isLogin.value
}

// 切换登录/注册面板
const signUp = () => {
  showRegist.value = true
}

const signIn = () => {
  showRegist.value = false
}

// 登录
const login = async () => {
  if ($common.isEmpty(account.value) || $common.isEmpty(loginPwd.value)) {
    ElMessage({
      message: "请输入账号或密码！",
      type: "error"
    })
    return
  }

  let user = {
    account: account.value.trim(),
    password: $common.encrypt(loginPwd.value.trim())
  }

  try {
    const res = await authApi.login(user)
    if (!$common.isEmpty(res)) {
      account.value = ""
      loginPwd.value = ""
      await router.push({path: '/'})
    }
  } catch (error) {
    ElMessage({
      message: error.message,
      type: "error"
    })
  }
}

// 注册
const register = async () => {
  if ($common.isEmpty(username.value) || $common.isEmpty(registPwd.value)) {
    ElMessage({
      message: "请输入用户名或密码！",
      type: "error"
    })
    return
  }

  if (dialogTitle.value === "邮箱验证码" && $common.isEmpty(email.value)) {
    ElMessage({
      message: "请输入邮箱！",
      type: "error"
    })
    return false
  }

  if ($common.isEmpty(code.value)) {
    ElMessage({
      message: "请输入验证码！",
      type: "error"
    })
    return
  }

  if (username.value.indexOf(" ") !== -1 || registPwd.value.indexOf(" ") !== -1) {
    ElMessage({
      message: "用户名或密码不能包含空格！",
      type: "error"
    })
    return
  }

  let user = {
    username: username.value.trim(),
    code: code.value.trim(),
    password: $common.encrypt(registPwd.value.trim()),
    email: email.value.trim(),
  }

  try {
    const res = await userApi.register(user)
    if (!$common.isEmpty(res)) {
      username.value = ""
      registPwd.value = ""
      code.value = ""
      email.value = ""
      await router.push({path: '/'})
    }
  } catch (error) {
    ElMessage({
      message: error.message,
      type: "error"
    })
  }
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

// 检查参数同时赋值
const checkParams = (params) => {
  if (dialogTitle.value === "修改手机号" || dialogTitle.value === "绑定手机号"
      || (dialogTitle.value === "找回密码" && pwdFlag.value === 1)) {
    params.flag = 1
    if ($common.isEmpty(phoneNum.value)) {
      ElMessage({
        message: "请输入手机号！",
        type: "error"
      })
      return false
    }
    if (!(/^1[345789]\d{9}$/.test(phoneNum.value))) {
      ElMessage({
        message: "手机号格式有误！",
        type: "error"
      })
      return false
    }
    params.place = phoneNum.value
    return true
  } else if (dialogTitle.value === "修改邮箱" || dialogTitle.value === "绑定邮箱"
      || dialogTitle.value === "邮箱验证码" || (dialogTitle.value === "找回密码" && pwdFlag.value === 2)) {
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

// 切换对话框
const changeDialog = (value) => {
  if (value === "邮箱验证码") {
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
  }

  dialogTitle.value = value
  showDialog.value = true
}

// 新切换对话框
const changeDialog1 = () => {
  changeFlag.value.forgetPwd = true

  // if ($common.isEmpty(email.value)) {
  //   ElMessage({
  //     message: "请输入邮箱！",
  //     type: "error"
  //   })
  //   return false
  // }
  // if (!(/^\w+@[a-zA-Z0-9]{2,10}(?:\.[a-z]{2,4}){1,3}$/.test(email.value))) {
  //   ElMessage({
  //     message: "邮箱格式有误！",
  //     type: "error"
  //   })
  //   return false
  // }


  // dialogTitle.value = value
  // showDialog.value = true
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
  } else if (dialogTitle.value === "修改手机号" || dialogTitle.value === "绑定手机号" || dialogTitle.value === "修改邮箱" || dialogTitle.value === "绑定邮箱") {
    updateSecretInfo()
  } else if (dialogTitle.value === "找回密码") {
    if (pwdFlag.value !== 1 && pwdFlag.value !== 2) {
      ElMessage({
        message: "请选择找回方式！",
        type: "error"
      })
    } else {
      updateSecretInfo()
    }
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
    if (dialogTitle.value === "找回密码") {
      await userApi.updateForForgetPassword(params, false, false)
      clearDialog()
      ElMessage({
        message: "修改成功，请重新登陆！",
        type: "success"
      })
    } else {
      const res = await userApi.updateSecretInfo(params, false, false)
      if (!$common.isEmpty(res)) {
        userStore.loadCurrentUser(res)
        clearDialog()
        ElMessage({
          message: "修改成功！",
          type: "success"
        })
      }
    }
  } catch (error) {
    ElMessage({
      message: error.message,
      type: "error"
    })
  }
}

// 更改密码：flag=3 时后端会吊销该用户全部会话，本地会话同步清除后页面回到登录卡片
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
  phoneNum.value = ""
  email.value = ""
  password.value = ""
  code.value = ""
  codeString.value = "验证码"
  if (intervalCode) {
    clearInterval(intervalCode)
  }
}

// 获取验证码
const getCode = async () => {
  if (!verifyEmail()) return
  captchaShow.value = true
  const res = await authApi.getCaptchaCode({flag: true, email: email.value})
  captchaImg.value = res.img
  verifyuuid.value = res.uuid
}
const getCode1 = async () => {
  if (codeString.value === "验证码") {
    // 获取验证码
    let params = {}
    if (!checkParams(params)) {
      return
    }

    let url
    if (dialogTitle.value === "找回密码") {
      url = "/user/getCodeForForgetPassword"
    } else if (dialogTitle.value === "邮箱验证码") {
      url = "/user/getCodeByRegister"
    } else {
      url = "/user/getCodeForBind"
    }

    try {
      await userApi.getCode(url, params)
      ElMessage({
        message: "验证码已发送，请注意查收！",
        type: "success"
      })

      codeString.value = "30"
      intervalCode = setInterval(() => {
        if (codeString.value === "0") {
          clearInterval(intervalCode)
          codeString.value = "验证码"
        } else {
          codeString.value = (parseInt(codeString.value) - 1) + ""
        }
      }, 1000)
    } catch (error) {
      ElMessage({
        message: error.message,
        type: "error"
      })
    }
  } else {
    ElMessage({
      message: "请稍后再试！",
      type: "warning"
    })
  }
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

const verifyCode = () => {
  if ($common.isEmpty(code.value)) {
    ElMessage.error("请输入验证码！")
    return false
  }
  if (code.value.length < 6) {
    ElMessage.error("验证码长度有误！")
    return false
  }
  return true
}

const fwdClose = () => {
  changeFlag.value.forgetPwd = false
  showPwd.value = false
  username.value = ""
  registPwd.value = ""
  code.value = ""
  email.value = ""
}

const emailCode = async (bizType) => {
  if (!verifyEmail()) return
  const res = await authApi.emailCode({email: email.value, bizType})
  ElMessage.success("验证码已发送，请注意查收！")
}

const resetPwdForFgtPwd = async () => {
  if (!verifyEmail()) return
  if ($common.isEmpty(registPwd.value)) {
    ElMessage({
      message: "请输入密码！",
      type: "error"
    })
    return
  }
  if (!verifyCode()) return
  const res = await userApi.resetPwdForFgtPwd({
    email: email.value,
    password: $common.encrypt(registPwd.value.trim()),
    code: code.value,
    bizType: EmailBizType.RESET_PWD
  })
  if (!$common.isEmpty(res)) {
    ElMessage.success("修改成功，请重新登陆！")
    fwdClose()
  }
}
</script>

<style scoped>

.in-up-container {
  height: 100vh;
  position: relative;
}

.in-up {
  opacity: 0.9;
  border-radius: 10px;
  box-shadow: 0 15px 30px var(--miniMask), 0 10px 10px var(--miniMask);
  position: relative;
  overflow: hidden;
  width: 750px;
  max-width: 100%;
  min-height: 450px;
  margin: 10px;
}

.in-up p {
  font-size: 14px;
  letter-spacing: 1px;
  margin: 20px 0 30px 0;
}

.in-up a {
  color: var(--black);
  font-size: 14px;
  text-decoration: none;
  margin: 15px 0;
}

.form-container {
  position: absolute;
  height: 100%;
  transition: all 0.5s ease-in-out;
}

.sign-in-container {
  left: 0;
  width: 50%;
}

.sign-up-container {
  left: 0;
  width: 50%;
  opacity: 0;
}

.form-container div {
  background: var(--white);
  flex-direction: column;
  padding: 0 20px;
  height: 100%;
}

.form-container input {
  background: var(--maxLightGray);
  border-radius: 2px;
  border: none;
  padding: 12px 15px;
  margin: 10px 0;
  width: 100%;
  outline: none;
}

.in-up button {
  border-radius: 2rem;
  border: none;
  background: var(--lightRed);
  color: var(--white);
  font-size: 16px;
  font-weight: bold;
  padding: 12px 45px;
  letter-spacing: 2px;
  cursor: pointer;
}

.in-up button:hover {
  animation: scale 0.8s ease-in-out;
}

.in-up button.ghost {
  background: transparent;
  border: 1px solid var(--white);
}

.sign-up-container button {
  margin-top: 20px;
}

.overlay-container {
  position: absolute;
  left: 50%;
  width: 50%;
  height: 100%;
  overflow: hidden;
  transition: all 0.5s ease-in-out;
}

.overlay {
  background: var(--gradualRed);
  color: var(--white);
  position: relative;
  left: -100%;
  height: 100%;
  width: 200%;
}

.overlay-panel {
  position: absolute;
  top: 0;
  flex-direction: column;
  height: 100%;
  width: 50%;
  transition: all 0.5s ease-in-out;
}

.overlay-right {
  right: 0;
  transform: translateY(0);
}

.overlay-left {
  transform: translateY(-20%);
}

.in-up.right-panel-active .sign-in-container {
  transform: translateY(100%);
}

.in-up.right-panel-active .overlay-container {
  transform: translateX(-100%);
}

.in-up.right-panel-active .sign-up-container {
  transform: translateX(100%);
  opacity: 1;
}

.in-up.right-panel-active .overlay {
  transform: translateX(50%);
}

.in-up.right-panel-active .overlay-left {
  transform: translateY(0);
}

.in-up.right-panel-active .overlay-right {
  transform: translateY(20%);
}

/* 个人中心：左侧资料卡 + 右侧设置卡 */
.user-page {
  min-height: 100vh;
  box-sizing: border-box;
  /* 该路由不在 FrontLayout 下，没有布局层帮忙铺背景，需自己跟随主题底色 */
  background: var(--background);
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


.sign-container {
  position: relative;
  width: 100%;
  max-width: 800px;
  margin: 20px;
  animation: baseShow 0.5s cubic-bezier(0.32, 0.85, 0.45, 1.18);
  z-index: 10;
}

.sign-img {
  position: absolute;
  padding-right: 35%;
  top: -40px;
  left: 0;
  right: 0;
  bottom: -40px;
}

.sign-box {
  position: relative;
  margin-left: 50%;
  max-width: 400px;
  backdrop-filter: saturate(5) blur(20px);
  background: rgba(255, 255, 255, 0.8);
  padding: 30px 30px 15px;
  border-radius: 15px;
}

/*BEM 命名规范 ：优化类名*/
.sign-box__body {
  padding: 15px 0;
}


.sign-box__title {
  position: relative;
  font-size: 30px;
  font-weight: 700;
  -webkit-user-select: none;
  -moz-user-select: none;
  user-select: none;
  color: #4e5358;
}

.sign-box__title::before {
  position: absolute;
  transition: .4s;
  transform-origin: left;
  content: "";
  width: 40px;
  height: 3px;
  background: #f04494;
  left: 0;
  bottom: 0;
  border-radius: 5px;
  box-shadow: 1px 1px 3px -1px #f04494;
}

.sign-box__title:hover::before {
  width: 60px;
}


.sign-box__button {
  margin: 10px 0;
  color: #777;
  font-size: 12px;
  cursor: pointer;
  -webkit-user-select: none;
  -moz-user-select: none;
  user-select: none;
  transition: all .3s;
}

.sign-box__button:hover {
  color: #f04494;
}

.line-form {
  padding-bottom: 3px;
  background: linear-gradient(90deg, rgba(50, 50, 50, .06), rgba(50, 50, 50, .06)) 0 100% / 100% 1px no-repeat;
}


.line-form:hover {
  background: linear-gradient(90deg, #f04494, #f04494) 0 100% / 0 1px no-repeat;
  animation: borderExpand .8s ease-out forwards;
}

.line-form-input {
  outline: 0;
  border: 0;
  width: 100%;
  padding: 2px;
  opacity: .8;
  background: 0 0;
}

.send-btn {
  position: absolute;
  bottom: 0;
  right: 0;
  padding: 4px 12px;
  background: rgba(41, 151, 247, .1);
  color: #2997f7;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
}


.account-login-btn {
  color: #999;
  cursor: pointer;
  font-size: 13px;
  margin: 10px 2px;
  -webkit-user-select: none;
  -moz-user-select: none;
  user-select: none;
}

.account-login-btn:hover {
  color: #f04494;
}

.login-btn {
  color: #fff;
  font-size: 14px;
  width: 80%;
  margin: 30px auto 20px;
  border-radius: 25px;
  padding: 5px;
  text-align: center;
  clear: both;
  -webkit-user-select: none;
  -moz-user-select: none;
  user-select: none;
  cursor: pointer;
  transition: all .3s ease-in-out;
}

.login-btn:hover {
  box-shadow: 0 0 5px #39c5bb;
}

.social-separator {
  margin-bottom: 20px;
  font-size: 13px;
  font-weight: 700;
  color: #b1b1b1;
  text-align: center;
  display: flex;
  align-items: center;
  justify-content: center;
  -webkit-user-select: none;
  -moz-user-select: none;
  user-select: none;
}

.social-loginbar {
  display: flex;
  color: #fff;
  font-size: 13px;
  justify-content: center;
}

.social-loginbar-item {
  margin: 0 10px;
  cursor: pointer;
}


.captcha-container {
  margin-bottom: 15px;
  flex-direction: column;
}

.captcha-image {
  border-radius: 15px;
}

.fwd-body {
  position: fixed;
  z-index: 2006;
  width: 350px;
  height: 350px;
  gap: 17px;
  padding: 30px 25px 25px;
  /* 0.4s	一次动画耗时 0.4 秒（400 ms）。
     cubic-bezier(0.2, 0, 0.2, 1)	速度曲线（缓动函数）。比默认 ease 更“先慢后快再慢”，让放大过程更柔和。
     forwards	填充模式 → 动画结束后保持最后一帧的状态（scale(1) + opacity:1），不会瞬间跳回初始值。*/
  animation: fadeInZoom 0.4s cubic-bezier(0.2, 0, 0.2, 1) forwards;
}

.fwd-close {
  position: absolute;
  top: 12px;
  right: 12px;
  cursor: pointer;
  font-size: 16px;
  color: #999;
}

/* 输入框容器 */
.fwd-input-box {
  position: relative;
  width: 220px; /* 你想多宽就调 */
}

.fwd-input {
  width: 100%;
  font-size: 14px;
  padding: 4px 28px 4px 6px; /* 右侧留 28px 给图标 */
  box-sizing: border-box;
  border: none;
  line-height: 22px;
  border-radius: 5px;
  outline: none;
}

.fwd-eye {
  position: absolute;
  right: 10px;
  top: 75%;
  transform: translateY(-50%);
  cursor: pointer;
  user-select: none;
}
</style>
