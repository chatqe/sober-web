# SoberUP Blog 前端（qs-web）

[![Vue 3](https://img.shields.io/badge/Vue-3.5-42b883.svg)](https://vuejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178c6.svg)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-7.x-646cff.svg)](https://vite.dev/)
[![Element Plus](https://img.shields.io/badge/Element%20Plus-2.11-409eff.svg)](https://element-plus.org/)
[![pnpm](https://img.shields.io/badge/Package-pnpm-f69220.svg)](https://pnpm.io/)

> 个人博客前端项目，基于 Vue 3 + TypeScript + Vite + Element Plus 构建，对接 `qs-blog` 后端（Spring Boot + Sa-Token 前后台独立双会话）。
>
> 生产站点：https://soberup.top

---

## 目录

- [快速开始](#快速开始)
- [技术栈](#技术栈)
- [项目结构](#项目结构)
- [环境变量](#环境变量)
- [主要功能](#主要功能)
- [API 三层架构](#api-三层架构)
- [鉴权与会话约定](#鉴权与会话约定)
- [ID 序列化契约](#id-序列化契约)
- [测试与质量门禁](#测试与质量门禁)
- [脚本命令](#脚本命令)
- [开发规范](#开发规范)
- [部署](#部署)

---

## 快速开始

### 环境要求

| 环境 | 版本要求 |
|------|----------|
| Node.js | 20.19+ / 22.12+（Vite 7 官方支持矩阵） |
| pnpm | 9+ |
| 后端服务 | `qs-blog`（默认 `http://localhost:18081`） |

### 启动

```bash
pnpm install
pnpm orval        # 首次安装或接口变化后执行，需启动对应版本后端，离线步骤见下文
pnpm dev          # http://localhost:5173
```

需要后台页面时，使用管理员账号登录（见下方测试账号），后台入口为导航栏后台按钮或 `/admin` 路由。

### 从本地后端生成 API 客户端

Git 忽略了生成的客户端和模型。未启动后端时，可在安装依赖后按下面的 PowerShell 示例生成，按实际目录调整仓库路径。Orval 会清理并重建 `src/api/generated` 和 `src/types/modules`，手写封装请放在 `src/api/modules`。

```powershell
Set-Location E:/idea/qs-blog
mvn -pl qsblog-server "-Dmaven.test.skip=false" "-DskipTests=false" "-Dmaven.test.skip.exec=false" "-Dtest=AuthOpenApiExportTest" test
if ($LASTEXITCODE -ne 0) { throw '导出接口定义失败' }
$env:OPENAPI_INPUT = (Resolve-Path ./qsblog-server/target/auth-openapi.json).Path
Set-Location E:/web/qs-web
try {
    pnpm orval
    if ($LASTEXITCODE -ne 0) { throw '生成 API 客户端失败' }
} finally {
    Remove-Item Env:OPENAPI_INPUT
}
pnpm type-check
```

### 测试账号

| 角色 | 账号 | 密码 | 说明 |
|------|------|------|------|
| 管理员 | zhangsan09 | 123456 | 拥有后台管理权限，可访问 /admin/* 路由 |

后台入口仅放行站长(userType=0)与管理员(userType=1)；登录/注册成功后停留在唤起弹窗的当前页，前台退出登录默认停留当前页（仅登录态专属页回首页）。

---

## 技术栈

| 类别 | 选型 | 版本 |
|------|------|------|
| 框架 | Vue 3（Composition API + `<script setup>`） | ^3.5.22 |
| 语言 | TypeScript | ^5.9.3 |
| 构建 | Vite | ^7.1.7 |
| 状态管理 | Pinia + pinia-plugin-persistedstate | ^3.0.3 |
| UI 组件库 | Element Plus | ^2.11.5 |
| HTTP | Axios（统一请求客户端 + 分域鉴权策略） | ^1.12.2 |
| 路由 | Vue Router | — |
| API 代码生成 | Orval（后端 OpenAPI → TS 客户端） | ^7.17.2 |
| 测试 | Vitest（jsdom） | ^3.2.7 |
| 类型检查 | vue-tsc | ^3.2.1 |

---

## 项目结构

```
qs-web/
├── src/
│   ├── api/               # API 三层结构（modules 手写封装 / generated orval 产物 / types 类型）
│   ├── assets/            # 静态资源
│   ├── auth/              # 鉴权策略层（requestPolicy、navigation、会话快照）
│   ├── components/        # 全局组件（business 业务组件 / media 媒体与上传 / common 通用）
│   ├── composables/       # 组合式函数
│   ├── config/            # 运行时配置
│   ├── constant/          # 常量
│   ├── layouts/           # 布局（FrontLayout / AdminLayout）
│   ├── router/            # 路由（index.ts 路由表 + metaCfg.ts 标题/角色元数据）
│   ├── stores/            # Pinia store（含持久化）
│   ├── style/             # 全局样式与主题变量
│   ├── types/             # 手写类型
│   ├── utils/             # 工具（request.ts 统一请求、file 格式化、image 压缩等）
│   └── views/             # 页面（front 前台 / admin 后台）
├── orval.config.ts        # OpenAPI 客户端生成配置
├── vite.config.js         # 构建配置（自动导入、代理、分包）
├── vitest.config.ts       # 测试配置（include: src/**）
├── tsconfig.json
└── .env.development / .env.production
```

---

## 环境变量

| 变量 | 开发环境 | 生产环境 |
|------|---------|---------|
| VITE_BASE_URL | http://localhost:18081 | https://soberup.top/api |
| VITE_WEB_URL | http://localhost | https://soberup.top |
| VITE_UPLOAD_URL | http://localhost:8080/upload | - |
| VITE_IM_URL | http://localhost:81 | - |
| VITE_WEBSOCKET_URL | ws://localhost:8080/ws | - |

上传域名不再写死：七牛直传端点以后端 `GET /file/config` 与上传凭证返回的 `uploadUrl` 为准（此前写死域名导致跨区上传 400 incorrect region）。

---

## 主要功能

### 前台

- 首页分类区块（支持按 `home_show` 排除）、文章列表与详情页（两栏卡片式布局、目录、主题自适应、加密文章）
- 标签 / 分类 / 归档（时间线）/ 收藏总览页
- 随笔（站长发布，访客可读公开评论，登录后可评论和回复）、弹幕、留言板、表白墙
- 旅拍相册、音乐收藏、友情链接、关于页 GitHub 贡献日历
- 评论与点赞（统一行为模型）、登录/注册弹窗容器
- 体验组件：胶囊导航栏（毛玻璃/间距自适应）、回顶按钮（进度环 + 果冻动效）、时间线鼠标移入特效

### 后台（/admin）

- 文章管理（卡片式列表、草稿箱、编辑器分类/标签/封面选择）
- 评论审核、留言板、弹幕管理、表白墙、动态管理
- 分类 / 标签管理（启用停用、排序、首页展示开关）
- 用户管理（新增/编辑/删除，Boss/Admin 提权隔离）
- 文件媒体库（文件库、回收站、治理三页；上传、编辑元信息、引用、派生变体）
- 站点设置（webInfo、友链、资源路径、系统配置、字典）
- 通用能力：图片选择容器 `ImagePickerDialog`、页签限流、浏览器标签页标题前后台区分

### 配置音乐与贡献日历

1. 打开后台 `/admin/resourcePathList`，选择“新增资源路径” → “音乐”，填写标题和来源。
2. 网易云音乐、QQ 音乐和 Spotify 可填歌单 ID 或完整歌单链接。自管音频可填写可访问的文件地址或上传有权分享的音频。新建资源默认不公开，打开“在音乐页显示”并提交后可在 `/favorite/music` 查看。
3. 网易云和 Spotify 在访客点击“加载歌单播放器”后载入。QQ 音乐通过原站打开。平台播放范围取决于平台授权和访客账号。自管音频使用浏览器播放器，默认不预加载或自动播放。

`/about` 按上海自然年匿名读取 `GET /about/github/contributions?year=YYYY`，可切换当年及前三年。首次接入新接口后用更新后的后端 OpenAPI 执行 `pnpm orval`，再运行 `pnpm type-check` 和 `pnpm test:auth`。

- Worker 模式显示指定仓库的代码提交、活跃天数、最长连续天数和北京时间同步时间。选择仓库或提交类型只在浏览器重算。日历支持悬停、点选、方向键和窄屏横向滚动。
- 后端配置 `QS_GITHUB_REPOS` 后才展示分仓统计。默认仅显示汇总和按类型筛选。Worker 地址、读密钥和 GitHub 令牌均无需配置到前端。
- 灰色实心格表示已知零次，空框表示尚无数据。接口返回空数据时可以重试。原 GraphQL 响应没有 `syncedAt` 和 `repositories`，继续显示 GitHub 贡献日历。
- 组件入口为 `src/components/business/about/ContribHeatmap.vue`，日历布局与键盘操作在 `HeatmapCalendar.vue`，统计逻辑在 `heatmap.ts`。后端迁移与变量见 `qs-blog/docs/github-heatmap.md`。

---

## API 三层架构

```
views/components
   └── src/api/modules/*.ts        # ① 手写业务封装（聚合、适配、authScope 声明）
         └── src/api/generated/*   # ② orval 从 OpenAPI 生成的客户端（DO NOT EDIT）
               └── src/api/client/responseHandler.ts
                     └── src/utils/request.ts   # ③ 统一 Axios 实例（分域注入、剥 R 信封、业务码校验）
```

- `pnpm orval` 以 `http://localhost:18081/v3/api-docs` 为输入重新生成 ②，产物目录 `src/api/generated` 每次清理重建；生成前需保证后端在跑或显式指定 `OPENAPI_INPUT`。
- 三层响应解包契约不同：手写层返回 `res.data`（已剥壳），generated 层经 `handleResponse` 也已剥壳——**消费端禁止再取一次 `.data`**（历史 B1 双重解包缺陷的根因）。
- 类型与约定细节见 [src/api/README.md](src/api/README.md)。

---

## 鉴权与会话约定

- 前后台独立双会话：token 按域存于 `localStorage["authorization:web:v2"]` / `["authorization:admin:v2"]`（64 位 opaque token，裸值放入 `Authorization` 头，无 Bearer、无 Cookie）
- 请求默认 `anonymous` 并强制清除外来 `Authorization`，按 `authScope: web | admin | anonymous` 注入对应域凭据；公开可读接口用 `web` 以便登录用户拿到个人视角字段（如 `liked`）
- 会话过期按 generation 快照丢弃旧响应，401/300 只清理发起端，跨标签页经 storage 事件同步，`pageshow` 强制复核

## 错误提示唯一来源契约

- API 请求失败的 `ElMessage.error` 提示**只由 `src/auth/requestPolicy.ts` 拦截器发出**；页面 `catch` 仅做状态恢复，禁止重复弹 `ElMessage.error(error.message)`（历史上拦截器与页面 catch 各弹一次导致双弹框）。
- 确需自定义文案的请求在 config 传 `silent: true` 退出拦截器弹错，由调用方自行提示（二者只能取其一）。
- 运行时兜底：`requestPolicy.ts` 对 `ElMessage.error` 做同文案 1.5s 短窗去重，保留为永久防线；存量 catch 双弹已全部清理（admin 批次1-3 + 前台批次4，进度见 TECH_DEBT.md 第 15 条），由守卫用例 `src/auth/errorToastContract.test.ts` 锁死（禁 `ElMessage.error(error...)`，白名单仅限 silent 请求的登录页与上传链路）。
- 后台页面可见角色白名单 `src/auth/navigation.ts ADMIN_ROLES` 必须与后端对应 Controller 的 `@LoginCheck(value)` 口径一致（0=站长、1=管理员、2=普通用户）；改任一侧须同步另一侧并在后端模块文档留痕（一致性矩阵见 qs-blog `docs/ADMIN路由鉴权一致性矩阵-2026-11-03.md`）。

## ID 序列化契约

全链路 ID 一律字符串：后端出参经全局 Jackson 字符串序列化，前端直接按字符串消费与比较（`===`），**禁止 `Number()`/`parseInt()` 归一**；详见 [src/api/README.md](src/api/README.md)。

---

## 测试与质量门禁

```bash
pnpm type-check    # vue-tsc --noEmit，提交前必须通过
pnpm test:auth     # vitest run，覆盖会话策略、文件模块契约、鉴权导航、图片压缩等
pnpm build         # 生产构建（关注 chunk 体积警告）
```

- 测试文件与被测代码同目录放置（`*.test.ts`），`vitest.config.ts` 的 `include` 为 `src/**`。
- 涉及鉴权/会话的改动必须补相应断言；契约类改动（分页字段、ID 类型）以守卫用例锁死。

---

## 脚本命令

| 命令 | 说明 |
|------|------|
| `pnpm dev` | 启动开发服务器（端口 5173） |
| `pnpm build` | 生产环境构建 |
| `pnpm preview` | 预览生产构建 |
| `pnpm type-check` | TypeScript 类型检查（`vue-tsc --noEmit`） |
| `pnpm test:auth` | 运行单元/契约测试（vitest） |
| `pnpm orval` | 根据后端 OpenAPI 生成 API 客户端 |
| `pnpm orval:watch` | 监听后端变化自动重新生成 API |
| `pnpm api-gen` | 脚本化 API 生成入口 |
| `pnpm type-split-check` | 类型拆分检查（`scripts/typeSplitCheck.ts`） |

---

## 开发规范

- **分支模型**：功能/修复在 `feat/*`、`fix/*` 分支开发，验证通过后 `git merge` 合入 `main`（可快进时用 `--ff-only`）；与后端仓库 `qs-blog` 独立提交，不混提。
- **提交信息**：Conventional Commits，`type(scope): subject`（如 `feat(navbar): 前台胶囊导航栏对齐 ragnote 间距`）。
- **组件注册**：全局组件经自动导入注册（`components.d.ts` / `auto-imports.d.ts` 为生成物，不手改）。
- **样式**：主题切换走 CSS 变量；动效需遵循无障碍降级策略（`prefers-reduced-motion`）。
- **后台 UI**：表单与表格布局、操作列图标按钮、页签标题遵循既有后台统一规范。

---

## 部署

```bash
pnpm build           # 产物输出 dist/
```

`dist/` 交由 Nginx 托管，SPA 路由需 `try_files $uri $uri/ /index.html;`；后端 API 经 `/api/` 反代（详见 qs-blog README 的 Nginx 示例）。生产环境变量以 `.env.production` 为准（`VITE_BASE_URL=https://soberup.top/api`）。

> 本项目未配置 CI/CD 流水线，发布以本地构建为准；发布前建议依次执行 `pnpm type-check`、`pnpm test:auth`、`pnpm build`。
