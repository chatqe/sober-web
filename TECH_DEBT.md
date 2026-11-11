# 技术债清单

> 更新时间：2026-11-12（问题 2 根因定位 + 问题 3 核实已解决）
> 来源：API 解包重构（commit b4302c9 ~ e805152）+ ID 全链路字符串对齐（2026-10-28）+ 后续收尾 + learning 模块接入（2026-11-12）

---

## 高优先级

### 1. ~~TypeScript baseline 错误（8 条）~~（已清零，2026-11-12 复核）

- **现状**：`pnpm exec vue-tsc --noEmit` 实测 **0 error**（2026-11-12，learning 批次合入前），CI 接入无需再设 `continue-on-error: true`
- **清单**（历史留档，均已修复）：
  ```
  src/components/business/comment/CommentList.vue(246,9):
    Type 'CommentDetail[]' is not assignable to type 'Comment[]'
  src/components/business/comment/Graffiti.vue(132,55):
    Cannot find module '../common/proButton.vue'
  src/components/business/danmaku/Danmaku.vue(9,14):
    Type 'any[]' is not assignable to type 'ComputedGetter<unknown[]>'
  src/components/business/danmaku/Danmaku.vue(10,14):
    Type 'boolean' is not assignable to type 'ComputedGetter<boolean>'
  src/components/business/danmaku/Danmaku.vue(11,14):
    Type 'number' is not assignable to type 'ComputedGetter<number>'
  src/components/business/danmaku/Danmaku.vue(13,14):
    Type 'boolean' is not assignable to type 'ComputedGetter<boolean>'
  src/components/business/friend/MyAside.vue(278,7):
    Type 'ArticleDetail[]' is not assignable to type 'Article[]'
    （ArticleDetail.id 为 optional，Article.id 为 required）
  src/views/front/article/index.vue(607,7):
    Type 'ArticleDetail' is not assignable to type 'Article | {...}'
    （ArticleDetail.id 为 optional）
  ```
- **维持方式**：清零后须把它当**闸门**长期维持——每次 `pnpm orval` 重生成后立即 `vue-tsc --noEmit`，符号失配会以 TS2551 全量列出（见问题 2），不要肉眼抽查

---

## 中优先级

### 2. Orval 生成方法名不稳定（2026-11-12 根因已定位，**待治理**）

- **现象**：`list1 / list7 / save6 / getDetail4` 随后端 Swagger 变更漂移，手写适配层引用失效
- **根因（已定位）**：SpringDoc 在方法未显式声明 `operationId` 时，按**同名方法的注册顺序**追加 `_N` 后缀。实测 `GET /v3/api-docs` 共 **243 个 operationId，其中 56 个（23%）带数字后缀**（`delete_6`、`getDetail_4`、`login_1`…）⇒ **任何新增控制器都可能重排无关模块的方法名**。
- **本次触发实例（2026-11-12）**：learning 模块新增 12 条路由后，`vue-tsc --noEmit` 报 4 处**无关模块**漂移，且旧符号在生成物中已不存在（纯重排、非语义变更，已按 URL+method 逐个核实）：
  | 适配层 | 旧名 | 新名 | 端点 |
  |--------|------|------|------|
  | `src/api/modules/danmaku.ts:11` | `list6` | `list7` | `GET /danmaku/list` |
  | `src/api/modules/family.ts:44` | `list8` | `list9` | `GET /api/families/list` |
  | `src/api/modules/message.ts:21` | `list3` | `list4` | `POST /admin/message/list` |
  | `src/api/modules/tag.ts:18` | `list5` | `list6` | `GET /tag/list` |
- **本轮已做**：仅按编译器提示同步上述 4 处适配层右值（**未执行 `pnpm orval`**，沿用本地既有生成物；**未改后端**）。
- **仍待办（按优先级）**：
  1. **契约层根治**：operationId 必须显式、全局唯一、语义化，不接受自动派生。二选一
     - 后端加 `OperationCustomizer` bean，按 `{模块}{实体}{动作}` 生成（一次修完 56 处）；
     - 或逐个 `@Operation(operationId = "...")` —— learning 模块已是此写法（`learningAdminSaveEssay`、`learningWebContext`），0 漂移，可作内部先例。
  2. **前端兜底（暂不动后端时）**：`orval.config.ts` 加 `output.override.operationName`，用 **path + verb + tag** 纯函数派生（`/admin/category` POST → `adminCategorySave`）。path/method 是稳定契约、不含注册顺序 ⇒ 一次配置全部止血；缺点是跨仓契约里 operationId 仍是脏的。
  3. **重生成流程机械化**：`pnpm orval` → `vue-tsc --noEmit` → `vitest` → `build`，由编译器列出全部断点，**禁止人肉核对「是否为纯重排」**；批量改名用 codemod（`ts-morph`/`jscodeshift` + diff 生成的改名映射表）；重生成单独成一次 commit，与功能改动分开。
  4. **防漂移防线（进 CI 才算数）**：后端断言测试——0 个 operationId 匹配 `\d+$`、无重复；前端 ESLint `no-restricted-imports`——除 `src/api/modules/*.ts` 外禁止 import `@/api/generated`（生成物是构建产物，业务只认适配层）。
- **不做**：手改 `src/api/generated/`（`clean: true` 全量覆盖，必丢）。
- **依赖**：后端改动 + 一次全量重生成窗口（前后端需同批验证），建议单独立项。

### 3. ~~Orval 生成文件未真正 untrack~~（已解决，2026-11-12 核实）

- **核实**：`git ls-files src/api/generated`、`git ls-files src/types/modules` 均返回 **0 个跟踪文件**，`.gitignore:51-52` 已实际生效，历史 tracked 状态已清除
- **剩余建议**（归入上文第 2 项第 4 条）：CI 补 `pnpm orval && pnpm type-check`，避免依赖本地手工执行

### 4. Rollup circular dependency — useSortInfoStore

- **现象**：`src/stores/index.ts` 从 `categoryInfo.ts` re-export `useSortInfoStore`，而 `categoryInfo.ts` 间接依赖 `index.ts`，形成跨 chunk 循环依赖
- **影响**：构建时产生 4 条 rollup 警告，运行时执行顺序不确定
- **涉及文件**（build 警告来源）：
  - `src/layouts/FrontLayout/index.vue:102`
  - `src/views/front/index.vue:140`
  - `src/views/front/sort/index.vue:52`
  - `src/components/business/friend/MyAside.vue:141`
- **建议**：将以上 4 处改为直接 import `from '@/stores/modules/categoryInfo'`，绕过 barrel export

### 5. `>>>` 废弃 CSS 组合器

- **现象**：`>>>` 组合器在 Vue 3 + SCSS 中已废弃，应使用 `:deep()`
- **涉及文件**：
  - `src/views/front/love/index.vue:1086, 1093, 1099, 1173, 1177`
  - `src/views/front/user/index.vue:1172, 1177`
- **影响**：构建工具升级后可能失效，代码可读性下降
- **建议**：逐一替换为 `:deep(.el-input__inner)` 等写法

### 6. Build 大 chunk 警告

- **现象**：`vite build` 输出 `(!) Some chunks are larger than 500 kB after minification`
- **影响**：首屏加载时间增长，用户体验下降
- **建议**：在 `vite.config.js` 配置 `build.rollupOptions.output.manualChunks` 拆分 Element Plus 和大体积组件

---

## 低优先级

### 7. request2.js 遗留文件

- **现象**：`src/utils/request2.js` 是独立 axios 实例，未接入新拦截器链（`responseHandler.ts` / `handleError`）
- **影响**：若有引用点，行为与其他请求不一致（无统一错误处理、无 token 刷新逻辑）
- **引用情况**：全项目 `grep` 无 import 记录（`src/views/front/love/index.vue` 和 `src/views/front/user/index.vue` 引用的是其他路径）
- **建议**：确认无引用后删除 `src/utils/request2.js`

### 8. 项目根目录散落测试产物

- **现象**：以下 untracked 文件长期堆积，污染 git status
  - `*.png`（5 张截图）
  - `scripts/*.cjs`（6 个测试脚本）
  - `.playwright-mcp/`（Playwright MCP 工作目录）
  - `CLAUDE.md.bak-*`（备份文件）
  - `src/components/structure.txt`（临时文件）
- **影响**：git status 噪音，干扰真实变更识别
- **建议**：加入 `.gitignore` 或清理（需单独决策）

### 9. Danmaku.vue vue3-seamless-scroll as any 断言

- **现象**：`src/components/business/danmaku/Danmaku.vue` 中 `<Vue3SeamlessScroll>` 的 5 个 props（`list`/`wheel`/`step`/`v-model`/`hover`）使用了 `as any` 类型断言
- **根因**：`vue3-seamless-scroll@3.0.2` 的 `.d.ts` 将 props 声明为 `ComputedGetter<T>`（函数），但组件内部直接读值（Vue 3 响应式系统自动 unref），类型声明与实际运行时不符
- **尝试过的方案**：
  - `.d.ts` declare module 覆盖 → 被 `skipLibCheck: true` + bundler moduleResolution 忽略，未生效
  - `computed()` 包装 props → 类型变为 `ComputedRef<T>`，仍不匹配
  - `@ts-expect-error` 行内注释 → Vue SFC 模板中 `//` 被解析为非法字符（Illegal '/' in tags），导致 build 失败
  - 最终方案：在 5 个 prop 上各加 `as any` 断言
- **影响**：不影响运行时行为；仅 TS 类型层面妥协
- **建议**：升级 `vue3-seamless-scroll` 到修复类型声明的版本，或在本地维护一份正确的类型定义文件
- **涉及文件**：`src/components/business/danmaku/Danmaku.vue:18-22`
- **优先级**：低

### 10. 后端返回的 id 类字段为字符串而非数字（已解决 2026-10-28）

- **现象**：`getArticleById` 接口返回的 `id`、`userId`、`categoryId`、`tagId` 字段均为字符串（如 `"1"`），而 `ArticleDetail` / `ArticleVO` 类型声明为 `number`（或 `number | undefined`）
- **影响**：前端若用 `===` 比较数字会失败（`"1" === 1` → false）；若用于算术运算会得到 `NaN`
- **结论**：未按原建议“改回数字”，而是按主流标准把 **ID 全链路定为字符串**坐实：后端用全局 Jackson
  `ToStringSerializer` + springdoc `LongIdSchemaConverter` 保证出参与 schema 一致为 string，守卫
  `IdSerializationGuardTest` 锁死类型契约；前端 `pnpm orval` 重生成后模型为 `string`，比较与级联不再出 NaN
- **优先级**：已解决

### 11. 首次写接口可能触发 axios 10s 超时（已实测确认，暂搁置）

- **现象**：新建分类服务端耗时 10052ms，前端 axios（`TIMEOUT.DEFAULT = 10000`）报 `ERR_ABORTED` 提示保存失败，
  但数据**已落库**；用户重试则因 `uk_name` 唯一键返回 code:500
- **影响**：容易误导用户重复提交，形成“看似失败实则成功”的脏数据认知
- **涉及文件**：`src/api/request` 封装的 axios 实例超时配置；后端 `save` 接口无幂等注解
- **建议**：二选一（或并行）——给 `save`/`update` 加 `@Idempotent`，或区分“首写/冷启动”提高超时阈值；
  需先定位 10s 耗时的真实成因（冷启动连接池/类加载 vs 真实业务慢）再定方案
- **优先级**：中（2026-10-28 与用户确认：本轮搁置）

### 12. 后台列表「文章数」恒为 0（已确认，暂搁置）

- **现象**：分类/标签后台列表的文章数量列一直展示 0，与实际存量文章数不符
- **涉及文件**：后台 `src/views/admin/category/List.vue`、`src/views/admin/tag/List.vue` 及对应后端统计字段
- **优先级**：低（2026-10-28 与用户确认：只记录不修）

### 13. 后端存量测试失败 4 例（与本轮改动无关）

- `DatabaseTests.saveDanmakuList`、`DatabaseTests.updateArticleCoverUrl`、
  `FileAdminHttpContractTest.saveAndUploadStillDeclareOwnerOnlyAdminScope:166`、
  `AuthHttpContractTest.ownerOnlyAspectRejectsManagerWithoutRenewing`
- **已用基线对照确认**：本轮改动前后失败用例同名同因，非回归；详细记录见后端
  `docs/开发规范-ID序列化与下拉选项.md` 的「口径缺口的处置记录」
- **优先级**：中（需单独一轮修复，否则守卫跑不通）

### 14. SPA 内切菜单到「表情包管理」视图不更新（待复现确认）

- **现象**：2026-11-03 自动化验收中，于 `/admin/main` 工作台点击菜单「表情包管理」，URL/breadcrumb/标签页已切到 `/admin/emoji/list`，但内容区仍渲染工作台视图；整页刷新直达该路由则渲染正常（列表 10 行）
- **嫌疑**：脚本合成 `click()` 绕过了标签页系统依赖的真实事件/过渡（`keep-alive` + 自定义 tab 切换链路），人工点按未必复现——未定性为 bug
- **涉及文件**：后台布局与 tab 切换组件（`src/views/admin/` 布局层）、`src/router/index.ts` 的 emoji 路由
- **下一步**：人工真实点击复现；若仅脚本可触发则关闭本条；若人工也复现，排查 keep-alive include 与路由 name/component 匹配
- **优先级**：低（先观察，复现后再升级）

### 15. 存量 catch 弹错清理（已完成，守卫测试兜底）

- **契约**：见 README「错误提示唯一来源契约」——API 错误提示只由 `requestPolicy.ts` 拦截器发出
- **已完成**：批次1（message 7 / comment 2 / emoji 7，共 16 处）；批次2（user 3 / tag 4 / operLog 3 / moment 3 / danmaku 2，共 15 处）；批次3（love 3 / category 8 / settings/WebEdit 4 / common/funny 2 / FileDetailDrawer 1 / article 2，共 20 处）；批次4·前台（collect 1 / favorite 1 / friend 2 / message 4，共 8 处），全项目 catch 双弹收口
- **合法保留**：本地校验提示若干（文案为常量、非 error 透传，不在禁弹模式内）+ 登录页 API 错误（login 141，登录请求 `silent:true` 拦截器不弹，页面是唯一来源）+ 上传链路（article/Edit 340，uploadMedia 有吞登记失败前科，提示归属调用方）——后两者由守卫测试白名单锁定
- **P3 守卫**：`src/auth/errorToastContract.test.ts` 扫描全 views 禁 `ElMessage.error(error...)`（白名单 2 文件，并反向校验白名单未过期）；`navigation.test.ts` 增加 ADMIN_ROLES 全量含 role=1 守卫
- **去重兜底层**：保留为永久运行时防线（防御未来新增违规与守卫盲区）
- **优先级**：已闭环，无遗留

---

## 已解决（本次重构）

- Path A / Path B 解包策略不一致 → `responseHandler.ts` 统一 `UnwrapR<T>` mutator
- 消费者 `.data` 访问模式混乱 → 10 个文件消费侧修正
- admin 弹幕列表接口迁移（`/admin/danmaku/boss/list` → `/admin/danmaku/list`）
- admin 弹幕路由修复（`treeHoleList` → `danmaku`）
- NewTreeHole.vue 死代码清理（403 行，零引用，含 `router.push('/weiYan')` 预存 bug）
