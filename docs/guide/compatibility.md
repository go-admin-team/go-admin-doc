---
title: 版本与环境兼容性
order: 25
toc: content
description: go-admin 开源版的后端、Vue 3 前端、Go、Node.js、pnpm 和数据库版本要求，以及发布版与 master 的区别、SQLite 体验和版本配对验证方法。
keywords: [go-admin 版本兼容性, Go 1.27.1, Node.js, SQLite, go-admin 安装环境]
---

# go-admin 版本与环境兼容性

**先选版本，再搭环境。** go-admin 后端与 Vue 3（Element Plus）前端独立发布。若直接克隆两个 `master` 分支，得到的是开发中的代码，不一定等于 GitHub Releases 中的正式版本。

## 已核对的发布版组合

截至 **2026-12-27**，下面是 GitHub Releases 中的最新正式发布版，也是本页实测的参考组合。不是所有历史或未来版本的兼容性承诺。

| 组件 | 版本或要求 | 依据 |
| --- | --- | --- |
| go-admin 后端 | [v2.8.0](https://github.com/go-admin-team/go-admin/releases/tag/v2.8.0) | [版本源码](https://github.com/go-admin-team/go-admin/tree/v2.8.0) |
| go-admin-ui（Vue 3） | [v3.4.0](https://github.com/go-admin-team/go-admin-ui/releases/tag/v3.4.0) | [版本源码](https://github.com/go-admin-team/go-admin-ui/tree/v3.4.0) |
| Go | 1.27.1（所选版本的 `go.mod` 最低要求；本页用 1.27.1 验证） | [go.mod](https://github.com/go-admin-team/go-admin/blob/v2.8.0/go.mod) |
| go-admin-core/v2 | v2.11.0（后端模块依赖） | 同一份 `go.mod` |
| Node.js | >=22；发布版构建矩阵为 22.x、24.x | [package.json](https://github.com/go-admin-team/go-admin-ui/blob/v3.4.0/package.json)、[构建工作流](https://github.com/go-admin-team/go-admin-ui/blob/v3.4.0/.github/workflows/nodejs.yml) |
| pnpm | >=9；项目锁定工具版本 9.15.1，安装应使用 `--frozen-lockfile` | 同一份 `package.json` 与 `pnpm-lock.yaml` |

如果你使用其他版本，请以该标签下的 `go.mod`、`package.json` 和构建工作流为准；不要将本页的版本号套用到任意历史分支。也不要仅凭相同的 Vue 主版本推断 Ant Design 或 Arco Design 前端版本兼容。

## 数据库如何选择？

后端 v2.8.0 的默认构建包含 MySQL、PostgreSQL、SQL Server 驱动；SQLite 需要启用 cgo、安装 C 编译器，并添加 `sqlite3` 构建标签。

| 数据库 | driver 配置值 | 参考 |
| --- | --- | --- |
| MySQL | `mysql` | v2.8.0 的 CI 使用 MySQL 8 |
| PostgreSQL | `postgres` | CI 使用 PostgreSQL 15 |
| SQL Server | `sqlserver` | CI 使用 SQL Server 2022 |
| SQLite | `sqlite3` | `CGO_ENABLED=1 go build -tags sqlite3`；适合本地快速体验 |

以上 CI 版本是测试环境参考，不表示对每个数据库版本或所有可选功能均做了认证。特别是可视化代码生成、数据库元数据读取、跨库事务等能力，应按对应功能文档和所选数据库分别验证。驱动清单及构建标签见 [默认驱动](https://github.com/go-admin-team/go-admin/blob/v2.8.0/common/database/open.go)、[SQLite 驱动](https://github.com/go-admin-team/go-admin/blob/v2.8.0/common/database/open_sqlite3.go) 和 [后端 CI](https://github.com/go-admin-team/go-admin/blob/v2.8.0/.github/workflows/go.yml)。

## 无数据库服务时，用 SQLite 在本机体验

在全新的临时目录克隆固定版本：

```bash
git clone --depth 1 --branch v2.8.0 https://github.com/go-admin-team/go-admin.git
cd go-admin
go version
CGO_ENABLED=1 go build -tags sqlite3
```

复制 `config/settings.sqlite.yml` 为本地专用配置，修改 `settings.application.host` 为 `127.0.0.1`、端口为未占用端口，`settings.database.source` 为新建的本地数据库文件，并修改 JWT 密钥。不要使用生产数据库和默认秘密作为生产配置。执行：

```bash
./go-admin migrate -c config/settings.local.sqlite.yml
./go-admin server -c config/settings.local.sqlite.yml
```

Windows 的可执行文件通常为 `go-admin.exe`，cgo 还需可用的 C 编译器；这组命令在本页使用的是 macOS arm64。前端 API 地址应与本地后端端口一致，按[快速开始](/guide/ksks)配置。SQLite 是快速体验路径，不是对生产负载的统一建议。

## 如何确认前后端配套

在 v2.8.0 后端目录运行 `go test -count=1 ./app/demo/... ./common/actions/...`。在 v3.4.0 前端目录按锁文件安装并运行 `pnpm type-check`。若需要核验 API 字段契约，参见[可复现实战](/intro/advanced/ai-product-code-search)，其中给出了与对应 core 版本配套的完整命令。

本页在 **2026-12-27** 的独立本机检出实测：Go 1.27.1 / macOS arm64 的示例及通用 Action 测试、SQLite 驱动测试、SQLite 构建和空库迁移通过（25 张表，含 `demo_product` 和 `sys_migration`）；Node 24.21.0 / pnpm 9.15.1 的前端类型检查及严格 API 契约检查通过。没有把这些结果当作所有数据库的本机联调、正式安全认证或生产部署保证。

## master、正式版与 Beta 有什么区别？

- [后端 Releases](https://github.com/go-admin-team/go-admin/releases) 和 [前端 Releases](https://github.com/go-admin-team/go-admin-ui/releases) 是正式发布版本的权威来源。master 合入的修复不自动进入此前发布的二进制、镜像或前端包。
- [标准模块开发](/intro/advanced/standard-module)目前标注 Beta。现有可视化代码生成器仍有自己的适用范围；按所选版本的实际实现和对应示例决定开发方式。
- 使用 Codex 等 AI 编程工具时，先明确分支或 tag、前后端仓库和项目约定；让它用实际编译、测试和权限检查验证结果，而不是根据其他版本的经验猜测 API。
