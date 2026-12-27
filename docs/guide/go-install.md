---
title: Go 环境
order: 30
toc: content
description: go-admin 的 Go 开发环境搭建教程：在 Windows、macOS、Linux 上安装 Go，配置 GOPATH 与国内代理，验证安装结果。go-admin 要求 Go 1.27.1 及以上（v2.8.0）。
keywords: [go 环境安装, golang 安装教程, go 版本要求, goproxy 国内代理配置]
---

## 环境安装

:::info
本节说明 Go 开发环境的安装，面向初次配置 Go 的读者。IDE 的配置见 [IDE 配置](/guide/ide-env)

:::

已经配置好 Go 环境的读者可以直接前往[快速开始](/guide/ksks)。

### 1. 下载

官方下载地址 [https://golang.org/dl/](https://golang.org/dl/) ，可以选择适合自己操作系统的版本，默认下载最新版本：

<img src="https://doc-image.zhangwj.com/img/godown.png" width="400px" />

### 2. 安装

Go 官网提供了各平台的安装指引，访问 [https://golang.org/doc/install](https://golang.org/doc/install) 按指引完成安装即可。

:::info
如果不清楚下载哪一个，可以根据下图 1.Go Download 处有提示适合的安装包

:::

<img src="https://doc-image.zhangwj.com/img/go-install.png" width="400px" />

双击下载好的安装包，按照以下流程进行操作；

<img src="https://doc-image.zhangwj.com/img/go-install-step1.png" width="400px" />

<img src="https://doc-image.zhangwj.com/img/go-install-step2.png" width="400px" />

<img src="https://doc-image.zhangwj.com/img/go-install-step3.png" width="400px" />

<img src="https://doc-image.zhangwj.com/img/go-install-step4.png" width="400px" />

到这一步就说明`Golang`已经安装好了！

### 3. 验证

检查一下`Golang`版本信息，

```sh
$ go version
go version go1.27.1 darwin/arm64
```

看到以上信息说明当前工作环境已经安装成功了`go1.27.1 darwin/arm64`，当前笔者因为是 MacOS 所以提示的是`darwin`。这个信息会根据操作系统当前安装的版本提示。`windows`和`linux` 会有所不同；

:::warning
**go-admin 要求 Go 1.27.1 及以上（v2.8.0）**，以仓库 `go.mod` 中的 `go` 指令为准。
若本机工具链低于要求，Go 可能自动选择/下载所需工具链（`GOTOOLCHAIN=auto`）；否则构建会失败。在项目目录内运行 `go version` 确认实际使用的工具链。详见[版本与环境兼容性](/guide/compatibility)。
:::

:::warning
从哪里获得帮助：
如果你在阅读本教程的过程中有任何疑问，可以前往[提交建议](https://github.com/go-admin-team/go-admin/issues/new)。
:::
