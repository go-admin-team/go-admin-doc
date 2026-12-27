---
nav:
  title: 开发
  order: 2
  second:
    title: 进阶
    order: 1
group:
  title: 代码生成
  order: 6
title: Codex 实战：商品编码查询
order: 8
toc: content
description: 用固定发布版 go-admin 和 go-admin-ui，通过源码契约、最小前端补丁、SQLite 回归和 Chromium 模拟接口测试，验证 AI 开发的商品编码精确查询与重置功能。
keywords: [Codex 实战, go-admin AI 开发, Vue 3 商品管理, 精确查询, Playwright]
---

# 用 Codex 给 go-admin 商品管理增加编码查询

这不是让 AI 从零写一个 CRUD 的演示。它基于 go-admin 的真实参考模块，完成一项小而完整的需求：**按商品编码精确搜索，重置后恢复全部列表**。同时检查后端契约，避免 AI 不必要地重写接口、SQL 和权限配置。

本例适合第一次让 AI 修改业务功能的开发者。参考补丁和测试已在固定发布版上执行；任何 AI 工具的生成结果可能不同，不承诺某个模型一次生成就通过。

## 1. 固定环境

参见[版本与环境兼容性](/guide/compatibility)。在新的本地目录执行，不要在生产服务器、真实数据库或正在开发的工作区运行：

```bash
git clone --depth 1 --branch v2.8.0 https://github.com/go-admin-team/go-admin.git
git clone --depth 1 --branch v3.4.0 https://github.com/go-admin-team/go-admin-ui.git
git clone --depth 1 --branch v2.11.0 https://github.com/go-admin-team/go-admin-core.git
git clone --depth 1 https://github.com/go-admin-team/go-admin-doc.git
```

第四个仓库的 `examples/ai-product-code-search/` 提供[参考补丁和可执行测试](https://github.com/go-admin-team/go-admin-doc/tree/master/examples/ai-product-code-search)。前三个 checkout 是固定 tag；实际运行前确认文档示例适用于该版本。

## 2. 先让 AI 读取事实

把前三个业务仓库作为 Codex 可读工作区。先阅读各自的 `AGENTS.md`，然后指定这些真实文件：

- 后端 [DemoProductSearch DTO](https://github.com/go-admin-team/go-admin/blob/v2.8.0/app/demo/service/dto/demo_product.go)：`form:"code"`、`search:"type:exact;column:code;table:demo_product"` 已经定义精确查询。
- 后端 [商品路由](https://github.com/go-admin-team/go-admin/blob/v2.8.0/app/demo/router/demo_product.go)：`GET /api/v1/demo-product` 使用泛型 `actions.Index`，已有 JWT、Casbin 和数据权限中间件。
- 前端 [商品 API](https://github.com/go-admin-team/go-admin-ui/blob/v3.4.0/src/api/demo/product.ts) 和 [商品页面](https://github.com/go-admin-team/go-admin-ui/blob/v3.4.0/src/views/demo/product/index.vue)：`ProductQuery` 和查询区域尚未暴露 `code`，而表格、表单与查询状态已经由项目公用组件管理。

这就是实现范围：**后端能力已经存在，只需要补前端查询字段、类型和重置行为**。

## 3. 可复制的 Codex 需求

```text
在 go-admin v2.8.0 和 go-admin-ui v3.4.0 的独立检出中工作。
先阅读两个 AGENTS.md、后端 DemoProductSearch 和商品路由、前端商品 API 和页面。
需求：商品管理查询区增加「编码」输入框；查询时向 GET /api/v1/demo-product 传 code，后端使用已有精确匹配；点击重置应清空编码，下一次请求不包含 code。
约束：复用现有 useTable、ProTable、demo.code 和 demo.codePlaceholder 翻译；只改必要文件，不重写请求层，不增加后端接口，不修改 JWT/Casbin/数据权限，不改真实数据库。
验收：用一个隔离 SQLite 测试证明 A-001 不匹配 A-001X，Chromium mock 测试断言发出的实际查询参数和重置，不仅检查输入框显示；运行类型检查及严格 API 契约检查。说明真实验证与 mock 的边界。
```

## 4. 对照参考实现

如果想直接验证已测试的最小结果，在前端仓库执行补丁（不要与 Codex 已完成的同一修改叠加）：

```bash
cd go-admin-ui
git apply --check ../go-admin-doc/examples/ai-product-code-search/frontend.patch
git apply ../go-admin-doc/examples/ai-product-code-search/frontend.patch
```

补丁只改两处：`ProductQuery` 增加 `code?: string`；商品页增加绑定 `table.query.code` 的输入框，并在 `defaultQuery` 工厂中加入 `code: undefined`。后者确保重置真正恢复初始查询，而不只是清空输入框。已有后端代码、权限和 API 路径均不变。

## 5. 用测试证明正确

后端测试在内存 SQLite 创建三个虚构商品（A-001、A-001X、B-002），通过 Gin 的 `httptest` 调用真实泛型列表 Action，对精确命中、无命中、清空条件三种情况断言返回行和总数。它使用测试上下文注入 DB 和身份，不模拟完整 JWT/Casbin 登录过程。

```bash
cd ../go-admin
cp ../go-admin-doc/examples/ai-product-code-search/demo_product_code_doc_test.go app/demo/service/dto/
go test -count=1 -v ./app/demo/service/dto -run TestDemoProductExactCode
go test -count=1 ./app/demo/... ./common/actions/...
```

前端用实际项目的 Playwright mock fixture，断言点击「搜索」后请求包含 `code=A-001`，点击「重置」后不再发送 `code`，输入框也清空。Mock 只验证浏览器与接口参数，不证明真实数据库筛选或完整权限链路；数据库行为由上面的独立测试覆盖。这里的配置把 Vite 限制在 127.0.0.1，不复用现有服务器；确保 9527 端口空闲。

```bash
cd ../go-admin-ui
pnpm install --frozen-lockfile
pnpm type-check
GO_ADMIN_PATH="$PWD/../go-admin" GO_ADMIN_CORE_PATH="$PWD/../go-admin-core" pnpm check:api -- --require-models
cp ../go-admin-doc/examples/ai-product-code-search/demo-code-search.spec.ts tests/e2e/mocked/
cp ../go-admin-doc/examples/ai-product-code-search/playwright.doc.config.ts .
pnpm exec playwright install chromium
pnpm exec playwright test --config=playwright.doc.config.ts --project=mocked tests/e2e/mocked/demo-code-search.spec.ts
```

| 验收点 | 2026-12-27 独立本机检出结果 |
| --- | --- |
| 真实后端 Action + 内存 SQLite：精确匹配、无匹配、无条件列表 | 通过 |
| 现有 DTO 与通用 Action 测试 | 通过 |
| 前端 TypeScript 类型检查 | 通过 |
| 固定前后端/core 的严格 API 契约 | 通过 |
| Chromium 模拟接口：实际发送编码、重置删除参数 | 1/1 通过 |

验证环境：macOS arm64、Go 1.27.1、Node 24.21.0、pnpm 9.15.1。未操作公共演示站或真实业务数据，未证明真实浏览器到生产后端的联调及非管理员角色权限。正式业务仍需在隔离环境按[认证与鉴权](/intro/advanced/auth)验证角色权限、数据范围以及完整业务流程。

## 6. 如何把方法迁移到客户管理？

如需开发客户管理，先从商品模块抽取**契约、查询、表单、权限、迁移、测试**这六类要求，再定义客户自己的字段、业务规则和权限范围。对于新模块，不只是复制页面，还要检查迁移、菜单/接口关联、角色权限，并以运行测试为验收。参照[标准模块开发（Beta）](/intro/advanced/standard-module)与真实 [app/demo 源码](https://github.com/go-admin-team/go-admin/tree/v2.8.0/app/demo)，不要把本例的小补丁误当成完整 CRM 已实现。
