# API 层约定：ID 序列化与下拉选项

> 本文是仓库内可见的强约束（`CLAUDE.md` 被 `.gitignore` 忽略，不能承担约定传递）。
> 后端侧规范见 `qs-blog/docs/开发规范-ID序列化与下拉选项.md`。

## 一、ID 全链路字符串（2026-10-26 定稿）

后端所有主键/外键在 JSON 出参中为 **字符串**（Java 侧仍是 `Long` + `@JsonFormat(shape = STRING)`）。

前端规则：

1. ID 一律按 **字符串** 消费：TS 类型写 `string`，比较一律 `===` 字符串严格相等。
2. **禁止在数据层做 `Number()` / `parseInt()` 归一**（曾经的 `getArticleById` 补丁已删除）。
   临时把 string 转 number 会掩盖后端漏标 `@JsonFormat` 的问题，并在 `Number.MAX_SAFE_INTEGER` 之外静默丢精度。
3. 请求方向的 ID 允许传字符串，后端 `Long` 形参可正常反序列化，**不要**为了"看起来对"而转数字。
4. 非 ID 数值（`sort` / `count` / `total` / `pageNum` / 各类 `status`、`type` 码值）保持数字，不得转字符串。
5. `src/api/generated/` 由 orval 覆盖生成，**不得手改**。若生成类型仍把 ID 建模为 `number`
   （例：`AdminArticlePageReqDTO.cateId/tagId`），则该接口改走手写请求层 `@/utils/request`，
   而不是在调用点塞 `Number()` 或 `as unknown as` 强转。

### 存量待迁移（仍为 number，改动前请先评估爆炸半径）

- `ArticleBase.id / userId`、`ArticleDetail.id`：评论、微言等子系统以 `source: number` 关联，牵动面大。
- `listPublicTag(categoryId?: number)` 与 `views/front/sort/index.vue` 里的 `parseInt`：旧 web 端点
  （`/category/list`、`/tag/listPublic`）下发的 `id` 仍是**数字**，比较两边同源自洽，现在不是 Bug；
  属于待迁移项，**不得单边改字符串**（会静默失配）。
- 上述存量在新增字段时必须按字符串写，不得跟随旧字段继续用 number。

## 二、下拉选项走 options 端点，不走通用字典

分类/标签是有主键、被 `article.category_id/tag_id` 引用、有 CRUD 入口的**主数据**，不是枚举字典，
因此不得塞进 `sysDict`，也不得继续使用 `/category/dict`、`/tag/dict`
（其 `value` 实际是 `cateDesc/tagDesc` 文本，拿去当 id 就会得到 `NaN`，两端点已 `@Deprecated`）。

| 场景 | 端点 | authScope |
| --- | --- | --- |
| 前台公开选项 | `GET /category/options`、`GET /tag/options` | `anonymous` |
| 后台选项（含停用/隐藏，`scope=all\|public`） | `GET /admin/category/options`、`GET /admin/tag/options` | `admin` |

约定：

- 后台表单**必须**走 admin 端点，不得依赖前台匿名接口（权限倒挂 + 口径泄漏）。
- 选项结构见 `src/api/types/option.ts`：`{ id, label, value, sort }`
  分类后台口径追加 `{ status, isShow, disabled }`，标签追加 `{ categoryId }`。
- `value` 恒等于 `id`；绑 `el-select` 时 `:value="item.id"`、`:label="item.label"`（`item.value` 等价），
  不要再自己拼 `name/tagName/categoryName` 之类的旧字段名。
- 排序由后端统一为 `sort ASC, id ASC`，前端不得二次排序。

## 三、请求层信封

`@/utils/request` 返回完整信封 `{ code, msg, data }`，消费方需取 `res.data`；
`src/api/client/responseHandler.ts` 的 `handleResponse` 已剥壳，二者不可混用假设。
