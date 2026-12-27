---
title: Version and Environment Compatibility
order: 25
toc: content
description: Versioned prerequisites for the go-admin backend and Vue 3 frontend, Go, Node.js, pnpm and database drivers; released vs master code, local SQLite and API contract verification.
keywords: [go-admin compatibility, Go 1.27.1, Node.js, SQLite, go-admin prerequisites]
---

# go-admin version and environment compatibility

**Choose versions before configuring your environment.** The backend and the Vue 3 / Element Plus frontend are released independently. Cloning both `master` branches gives you development code, not necessarily the code published in GitHub Releases.

## A verified release pair

As of **2026-12-27**, these were the latest formal GitHub releases and the reference pair tested for this page. This is not a compatibility guarantee for all past or future releases.

| Component | Version or requirement | Source |
| --- | --- | --- |
| go-admin backend | [v2.8.0](https://github.com/go-admin-team/go-admin/releases/tag/v2.8.0) | [Tagged source](https://github.com/go-admin-team/go-admin/tree/v2.8.0) |
| go-admin-ui (Vue 3) | [v3.4.0](https://github.com/go-admin-team/go-admin-ui/releases/tag/v3.4.0) | [Tagged source](https://github.com/go-admin-team/go-admin-ui/tree/v3.4.0) |
| Go | 1.27.1 (minimum declared by the selected `go.mod`; tested with 1.27.1) | [go.mod](https://github.com/go-admin-team/go-admin/blob/v2.8.0/go.mod) |
| go-admin-core/v2 | v2.11.0 (backend module dependency) | Same `go.mod` |
| Node.js | >=22; release build matrix 22.x and 24.x | [package.json](https://github.com/go-admin-team/go-admin-ui/blob/v3.4.0/package.json), [build workflow](https://github.com/go-admin-team/go-admin-ui/blob/v3.4.0/.github/workflows/nodejs.yml) |
| pnpm | >=9; pinned package manager 9.15.1; install with `--frozen-lockfile` | Same `package.json` and `pnpm-lock.yaml` |

For another version, consult its own tag's manifests and workflows. Do not assume the Ant Design and Arco Design editions have the same compatibility requirements as the Element Plus frontend.

## Selecting a database

The v2.8.0 backend's default build includes MySQL, PostgreSQL and SQL Server drivers. SQLite requires cgo, a C compiler, and the `sqlite3` build tag.

| Database | `driver` | Reference |
| --- | --- | --- |
| MySQL | `mysql` | v2.8.0 CI uses MySQL 8 |
| PostgreSQL | `postgres` | CI uses PostgreSQL 15 |
| SQL Server | `sqlserver` | CI uses SQL Server 2022 |
| SQLite | `sqlite3` | `CGO_ENABLED=1 go build -tags sqlite3`; convenient local evaluation |

These are CI environment references, not certification of every database version or optional feature. Verify visual code generation, metadata introspection, cross-database transactions and other specific capabilities separately. See the [default drivers](https://github.com/go-admin-team/go-admin/blob/v2.8.0/common/database/open.go), [SQLite drivers](https://github.com/go-admin-team/go-admin/blob/v2.8.0/common/database/open_sqlite3.go) and [backend CI](https://github.com/go-admin-team/go-admin/blob/v2.8.0/.github/workflows/go.yml).

## Try SQLite without a database server

Clone the pinned release in a fresh temporary directory:

```bash
git clone --depth 1 --branch v2.8.0 https://github.com/go-admin-team/go-admin.git
cd go-admin
go version
CGO_ENABLED=1 go build -tags sqlite3
```

Copy `config/settings.sqlite.yml` to a local-only configuration. Set `settings.application.host` to `127.0.0.1`, choose an unused port, set `settings.database.source` to a new local database file, and replace the JWT secret. Never reuse a production database or the example secret for production. Then run:

```bash
./go-admin migrate -c config/settings.local.sqlite.yml
./go-admin server -c config/settings.local.sqlite.yml
```

On Windows the executable is typically `go-admin.exe`, and cgo also needs a C compiler. The commands tested for this page used macOS arm64. Match the frontend API address to your backend port, following [Quick Start](/en-US/guide/ksks). SQLite is a quick evaluation path, not a universal production recommendation.

## Confirm the pair before coding

Run `go test -count=1 ./app/demo/... ./common/actions/...` in the v2.8.0 backend. Install the v3.4.0 frontend with the frozen lockfile and run `pnpm type-check`. For a strict source-level API contract check with the matching core dependency, follow the [reproducible coding example](/en-US/intro/advanced/ai-product-code-search).

On **2026-12-27** this page was checked against isolated local release checkouts: Go 1.27.1 on macOS arm64, demo and generic Action tests, SQLite driver tests, SQLite build and fresh database migration passed (25 tables, including `demo_product` and `sys_migration`). With Node 24.21.0 and pnpm 9.15.1, frontend type-check and the strict API contract check passed. This does not establish full local integration across all supported databases, a security certification or a production deployment guarantee.

## master, releases and Beta

- [Backend releases](https://github.com/go-admin-team/go-admin/releases) and [frontend releases](https://github.com/go-admin-team/go-admin-ui/releases) are the authoritative published versions. A master fix is not automatically included in a previously published binary, image or frontend bundle.
- [Standard module development](/en-US/intro/advanced/standard-module) is marked Beta. The visual generator has its own applicable scenarios; choose using the implementation and examples in your selected version.
- When using Codex or another AI coding tool, specify the tags, repository boundaries and project conventions first. Check compilation, tests and permissions instead of guessing APIs based on another version.
