# SoberUP Blog 前端（qs-web）

个人博客前端项目，基于 Vue 3 + TypeScript + Vite + Element Plus 构建，对接 `qs-blog` 后端（Spring Boot + Sa-Token 双会话）。

## 快速开始

```bash
pnpm install
pnpm dev
```

访问 http://localhost:5173

## 测试账号

| 角色 | 账号 | 密码 | 说明 |
|------|------|------|------|
| 管理员 | zhangsan09 | 123456 | 拥有后台管理权限，可访问 /admin/* 路由 |

后台入口仅放行站长(userType=0)与管理员(userType=1)；登录/注册成功后停留在唤起弹窗的当前页，前台退出登录默认停留当前页（仅登录态专属页回首页）。

## 环境变量

| 变量 | 开发环境 | 生产环境 |
|------|---------|---------|
| VITE_BASE_URL | http://localhost:18081 | https://soberup.top/api |
| VITE_WEB_URL | http://localhost | https://soberup.top |
| VITE_UPLOAD_URL | http://localhost:8080/upload | - |
| VITE_IM_URL | http://localhost:81 | - |
| VITE_WEBSOCKET_URL | ws://localhost:8080/ws | - |

上传域名不再写死：七牛直传端点以后端 `GET /file/config` 与上传凭证返回的 `uploadUrl` 为准（此前写死域名导致跨区上传 400 incorrect region）。

## 技术栈

- **Vue 3** - 渐进式框架
- **TypeScript** - 类型安全
- **Vite** - 构建工具
- **Pinia** - 状态管理（含持久化）
- **Element Plus** - UI 组件库
- **Axios** - HTTP 客户端（统一请求客户端 + 分域鉴权策略）
- **Vue Router** - 路由管理
- **Orval** - 从后端 OpenAPI 生成 API 客户端

## 主要功能

- 首页分类区块（支持按 `home_show` 排除）、文章列表与详情页（两栏卡片式布局、目录、主题自适应）
- 标签 / 分类 / 归档（时间线）/ 收藏总览页
- 随笔（朋友圈动态）、弹幕、留言板、表白墙
- 旅拍相册、音乐收藏、友情链接
- 评论与点赞（统一行为模型）、登录/注册弹窗容器
- 管理员后台：文章（含草稿箱）/ 评论 / 分类 / 标签 / 用户（新增/编辑/删除）/ 动态 / 弹幕 / 留言板 / 文件媒体库（文件库、回收站、治理三页）/ 站点设置
- 通用能力：胶囊导航栏、回顶按钮（进度环 + 果冻动效）、图片选择容器 `ImagePickerDialog`、浏览器标签页标题前后台区分

## 鉴权与会话约定

- 前后台独立双会话：token 按域存于 `localStorage["authorization:web:v2"]` / `["authorization:admin:v2"]`（64 位 opaque token，裸值放入 `Authorization` 头，无 Bearer、无 Cookie）
- 请求默认 `anonymous` 并强制清除外来 `Authorization`，按 `authScope: web | admin | anonymous` 注入对应域凭据；公开可读接口用 `web` 以便登录用户拿到个人视角字段（如 `liked`）
- 会话过期按 generation 快照丢弃旧响应，401/300 只清理发起端，跨标签页经 storage 事件同步

## ID 序列化契约

全链路 ID 一律字符串：后端出参经全局 Jackson 字符串序列化，前端直接按字符串消费与比较（`===`），**禁止 `Number()`/`parseInt()` 归一**；详见 [src/api/README.md](src/api/README.md)。

## 脚本命令

| 命令 | 说明 |
|------|------|
| `pnpm dev` | 启动开发服务器 |
| `pnpm build` | 生产环境构建 |
| `pnpm preview` | 预览生产构建 |
| `pnpm type-check` | TypeScript 类型检查（`vue-tsc --noEmit`） |
| `pnpm test:auth` | 运行单元/契约测试（vitest，含会话策略、文件模块、鉴权导航） |
| `pnpm orval` | 根据 Swagger 生成 API 客户端 |
| `pnpm orval:watch` | 监听后端变化自动重新生成 API |
