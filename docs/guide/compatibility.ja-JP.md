---
title: バージョンと動作環境の互換性
order: 25
toc: content
description: go-admin のバックエンドと Vue 3 フロントエンドの対応バージョン、Go・Node.js・pnpm・データベースの要件、SQLite でのローカル検証と正式リリースの確認方法。
keywords: [go-admin 互換性, Go 1.27.1, Node.js, SQLite, 動作環境]
---

# go-admin のバージョンと動作環境

**先にバージョンを選び、環境を用意しましょう。** バックエンドと Vue 3 / Element Plus フロントエンドは別々に公開されます。`master` は開発中のコードであり、GitHub Releases の正式版と同一とは限りません。

## 検証したリリースの組み合わせ

**2026-12-27 時点**の GitHub Releases の最新正式版を参照し、次の組み合わせを検証しました。すべての過去・将来のバージョンの互換性を保証するものではありません。

| コンポーネント | バージョン・要件 | 参照 |
| --- | --- | --- |
| go-admin | [v2.8.0](https://github.com/go-admin-team/go-admin/releases/tag/v2.8.0) | [ソース](https://github.com/go-admin-team/go-admin/tree/v2.8.0) |
| go-admin-ui（Vue 3） | [v3.4.0](https://github.com/go-admin-team/go-admin-ui/releases/tag/v3.4.0) | [ソース](https://github.com/go-admin-team/go-admin-ui/tree/v3.4.0) |
| Go | 1.27.1（当該版の最低要件、検証も 1.27.1） | [go.mod](https://github.com/go-admin-team/go-admin/blob/v2.8.0/go.mod) |
| go-admin-core/v2 | v2.11.0（依存関係） | 同じ `go.mod` |
| Node.js | 22 以上、CI のビルドは 22.x・24.x | [package.json](https://github.com/go-admin-team/go-admin-ui/blob/v3.4.0/package.json)、[CI](https://github.com/go-admin-team/go-admin-ui/blob/v3.4.0/.github/workflows/nodejs.yml) |
| pnpm | 9 以上、固定バージョン 9.15.1 | `pnpm-lock.yaml`、`pnpm install --frozen-lockfile` |

別バージョンや Ant Design / Arco Design 版を使う場合は、それぞれのタグの設定と CI を確認してください。

## データベース

v2.8.0 の標準ビルドには MySQL (`mysql`)、PostgreSQL (`postgres`)、SQL Server (`sqlserver`) のドライバーが含まれます。CI では MySQL 8、PostgreSQL 15、SQL Server 2022 を利用します。SQLite (`sqlite3`) は C コンパイラと cgo、`sqlite3` ビルドタグが必要です。これは各バージョン・機能の全面的な動作保証ではありません。コードジェネレーターなど個々の機能は別途確認してください。[ドライバー](https://github.com/go-admin-team/go-admin/blob/v2.8.0/common/database/open.go)、[SQLite ドライバー](https://github.com/go-admin-team/go-admin/blob/v2.8.0/common/database/open_sqlite3.go)、[CI](https://github.com/go-admin-team/go-admin/blob/v2.8.0/.github/workflows/go.yml) を参照できます。

## SQLite でローカル検証

新しい一時ディレクトリで実行します。

```bash
git clone --depth 1 --branch v2.8.0 https://github.com/go-admin-team/go-admin.git
cd go-admin
go version
CGO_ENABLED=1 go build -tags sqlite3
```

`config/settings.sqlite.yml` を `config/settings.local.sqlite.yml` にコピーし、`settings.application.host` を `127.0.0.1` に設定します。未使用ポートと新しいローカル DB ファイルを指定し、JWT シークレットを変更してください。本番環境の DB やサンプルのシークレットを本番用に使用しないでください。

```bash
./go-admin migrate -c config/settings.local.sqlite.yml
./go-admin server -c config/settings.local.sqlite.yml
```

Windows では通常 `go-admin.exe` を使用します。フロントエンドの API 接続先については [クイックスタート](/ja-JP/guide/ksks) を参照してください。

## 検証結果と注意点

2026-12-27 に独立したローカル環境（macOS arm64、Go 1.27.1、Node 24.21.0、pnpm 9.15.1）で、デモと共通 Action のテスト、SQLite ドライバーのテスト・ビルド・空 DB へのマイグレーション（25 テーブル）、フロントエンドの型チェックと厳密な API 契約チェックが通過しました。すべての DB のローカル結合テストや本番動作を保証するものではありません。

最新リリースは [バックエンド](https://github.com/go-admin-team/go-admin/releases) と [フロントエンド](https://github.com/go-admin-team/go-admin-ui/releases) で確認できます。`master` にマージされた修正は以前の正式リリースへ自動的に反映されません。開発に AI を利用する場合でも、対象タグを明示して実際のテストと権限を確認してください。[再現可能な実践例（英語）](/en-US/intro/advanced/ai-product-code-search)も参照できます。
