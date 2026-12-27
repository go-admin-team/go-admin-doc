---
nav:
  title: Development
  order: 2
  second:
    title: Advanced
    order: 1
group:
  title: Code Generation
  order: 6
title: Codex in Practice - Product Code Search
order: 8
toc: content
description: A reproducible AI-assisted go-admin change using pinned releases, the existing API contract, a minimal Vue patch, isolated SQLite and mocked Chromium regression tests for exact code search and reset.
keywords: [Codex go-admin, reproducible AI coding, Vue 3 exact search, Playwright, Golang]
---

# Add product code search with Codex

Rather than ask an AI to build a CRUD module from scratch, use go-admin's real reference module to implement a small, complete requirement: **find products by exact code and reset the filter back to an unfiltered list**. Inspect the server contract first, so the AI does not unnecessarily rewrite APIs, SQL or permissions.

The reference patch and tests were executed against pinned releases. AI-generated output may vary; no claim is made about a particular model completing the work in one attempt.

## 1. Pin the workspace

See [Version and Environment Compatibility](/en-US/guide/compatibility). Use a fresh local directory, never a production server, real database or active worktree:

```bash
git clone --depth 1 --branch v2.8.0 https://github.com/go-admin-team/go-admin.git
git clone --depth 1 --branch v3.4.0 https://github.com/go-admin-team/go-admin-ui.git
git clone --depth 1 --branch v2.11.0 https://github.com/go-admin-team/go-admin-core.git
git clone --depth 1 https://github.com/go-admin-team/go-admin-doc.git
```

The documentation repository contains the [reference patch and executable tests](https://github.com/go-admin-team/go-admin-doc/tree/master/examples/ai-product-code-search) in `examples/ai-product-code-search/`. Verify the example targets the pinned release before applying it.

## 2. Read the source before asking the AI to edit

- Backend [DemoProductSearch DTO](https://github.com/go-admin-team/go-admin/blob/v2.8.0/app/demo/service/dto/demo_product.go): `form:"code"` and `search:"type:exact;column:code;table:demo_product"` already define exact matching.
- [Product router](https://github.com/go-admin-team/go-admin/blob/v2.8.0/app/demo/router/demo_product.go): `GET /api/v1/demo-product` uses generic `actions.Index` and keeps JWT, Casbin and data permission middleware.
- [Frontend API](https://github.com/go-admin-team/go-admin-ui/blob/v3.4.0/src/api/demo/product.ts) and [list page](https://github.com/go-admin-team/go-admin-ui/blob/v3.4.0/src/views/demo/product/index.vue): `ProductQuery` and the query area do not expose `code` yet; shared components already manage the list, forms and query state.

The server capability exists. The change is a frontend filter, its type and reset behavior, not a new API.

## 3. A copyable Codex prompt

```text
Work in isolated checkouts of go-admin v2.8.0 and go-admin-ui v3.4.0.
Read both AGENTS.md files, DemoProductSearch, its router, and the frontend product API and view.
Requirement: add a product code field to the list filters, send code to GET /api/v1/demo-product for existing exact matching, and clear it from the next request on Reset.
Reuse useTable, ProTable, and existing demo.code and demo.codePlaceholder translations. Make only necessary changes. Do not rewrite the request layer, add a backend route, change JWT/Casbin/data permissions or use real business data.
Verify exact matching vs a longer prefix match with an isolated SQLite test. Add a Chromium mock test that checks the actual outgoing query and reset. Run type-check and strict API contract checks. State which checks use mocks and which use actual backend code.
```

## 4. Apply the verified reference patch

To reproduce the tested minimal change directly (do not apply on top of an equivalent AI-generated change):

```bash
cd go-admin-ui
git apply --check ../go-admin-doc/examples/ai-product-code-search/frontend.patch
git apply ../go-admin-doc/examples/ai-product-code-search/frontend.patch
```

The patch edits only two files: add `code?: string` to `ProductQuery`, add an input bound to `table.query.code`, and add `code: undefined` to the `defaultQuery` factory. The last part ensures Reset restores the actual query rather than just the visible input. Existing backend routes and permission middleware remain unchanged.

## 5. Verify behavior

The backend test seeds three fictional products (A-001, A-001X, B-002) in memory SQLite and calls the real generic list Action through Gin `httptest`. It asserts exact match, no match and all rows after removing the filter. The test fixture injects the DB and identity; it is not a full JWT/Casbin login integration.

```bash
cd ../go-admin
cp ../go-admin-doc/examples/ai-product-code-search/demo_product_code_doc_test.go app/demo/service/dto/
go test -count=1 -v ./app/demo/service/dto -run TestDemoProductExactCode
go test -count=1 ./app/demo/... ./common/actions/...
```

The browser test uses the repository's Playwright mock fixtures to assert that Search sends `code=A-001` and Reset omits the parameter and clears the displayed input. The mock proves client request behavior, not real database filtering; the backend test provides independent filtering evidence. The example config binds Vite only to 127.0.0.1 and does not reuse an existing dev server. Ensure port 9527 is available.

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

| Verification | Isolated local checkout, 2026-12-27 |
| --- | --- |
| Actual backend Action + in-memory SQLite: exact, no match, unfiltered | Passed |
| Existing demo DTO and generic Action tests | Passed |
| Frontend type-check | Passed |
| Strict API contract against paired sources/core | Passed |
| Chromium mock query and reset test | 1/1 passed |

Environment: macOS arm64, Go 1.27.1, Node 24.21.0, pnpm 9.15.1. No public demo or real business data was used. This is not proof of an authenticated browser-to-production integration or non-admin data permissions; verify those separately in an isolated environment using [Authentication and Authorization](/en-US/intro/advanced/auth).

## 6. Applying this approach to customer management

Extract six requirements from the reference module: contract, query, form, permissions, migrations and tests. Then define customer-specific fields and business rules. A new module requires checking schema migrations, menu/API associations and role permissions as well as the page. Refer to [Standard Module Development (Beta)](/en-US/intro/advanced/standard-module) and the actual [app/demo source](https://github.com/go-admin-team/go-admin/tree/v2.8.0/app/demo). This small change is not a completed CRM implementation.
