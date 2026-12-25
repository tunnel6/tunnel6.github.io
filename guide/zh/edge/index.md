---
title: MarMesh Edge Server
description: MarMesh Edge Server 的能力、Standalone 与 Cloud 版本差异，以及私有化部署的隐私边界
---

# MarMesh Edge Server

> **MarMesh Edge Server**（简称 **Edge**）是部署在用户自有服务器上的私有化入口与中继服务，为 HTTP、HTTPS、TCP、UDP 和 WireGuard 流量提供公网接入。

Edge 运行在你控制的 Linux 服务器上。tunnel6.com 不托管 Edge，也无权访问或管理你部署的服务器。

## Edge 做什么

```text
访问者 → MarMesh Edge Server（公网入口） → 已认证连接 → 内网服务
```

Edge 负责：

- 提供 HTTP/HTTPS、TCP、UDP 和 WireGuard 公网入口。
- 按隧道或网络规则转发流量。
- 使用 mTLS 建立客户端、对端与 Edge 之间的信任关系。
- 向客户端和控制入口提供运行状态、隧道状态与配对所需信息。
- 在 Cloud 版本中向 tunnel6 汇报协调与运行状态数据，并由 tunnel6.com 转发必要的流量。

## 两个版本

MarMesh Edge Server 有两个发行版本。两者都是**私有化部署**，安装方式、部署参数、启动参数、路径、默认端口、配置格式和 `edge.service` 相同，区别在协调方式、管理入口和默认二进制来源。

| 项目 | MarMesh Standalone Edge Server | MarMesh Cloud Edge Server |
| --- | --- | --- |
| 定位 | 单机版 | 集中协同版 |
| 协调方式 | 单机部署，无集中协调服务 | 由 tunnel6.com 提供集中协同能力 |
| 账号与同步 | 不依赖平台账号，手动与其他端配对 | tunnel6.com 提供完整账号体系和跨端数据同步 |
| 配对与管理 | 在服务器上使用 `edge pair` 手动配对 | 使用 MarMesh 客户端或 [dash.tunnel6.com](https://dash.tunnel6.com) 管理，不支持服务端 `edge pair generate` |
| 默认二进制来源 | `tunnel6/edge` GitHub Actions 中最新、未过期且架构匹配的构建产物 | [tunnel6/edge GitHub Release](https://github.com/tunnel6/edge/releases) 的最新版本 |
| 适合场景 | 希望完全自主管理、无集中协调依赖，并接受手动配对 | 希望使用统一账号、跨设备同步和集中管理入口 |

::: tip Cloud 不是托管版
**MarMesh Cloud Edge Server** 中的“Cloud”指集中协同和账号能力，不表示 Edge 由 tunnel6.com 托管。服务器仍由用户购买、部署和维护。
:::

### 两个版本相同的地方

- 使用同一个 `install-edge.sh`，通过 `MAR_MESH_EDITION=standalone|cloud` 选择版本。
- 使用相同的部署参数、启动参数、验证命令和升级方式。
- 安装到 `/usr/local/bin/edge`，配置位于 `/etc/edge/config.yaml`，数据位于 `/var/lib/edge`。
- 使用同一个 `edge.service`，因此两个版本不能同时安装在同一台服务器上。
- 使用相同的默认部署端口，详见[部署与参数：默认端口与防火墙](./deploy.md#默认端口与防火墙)。

## 判断已安装版本

不要只比较 `Version:`。Standalone 和 Cloud 可以使用相同的版本号和协议版本，应先查看 `Edition:`：

```bash
sudo /usr/local/bin/edge version
```

新构建会输出 `Edition: standalone` 或 `Edition: cloud`。如果二进制不可用，或安装的是尚未包含 `Edition:` 的旧构建，再读取服务描述：

```bash
systemctl show edge.service --property=Description --value
```

完整判断方法见[运行与配对](./management.md#判断-standalone-还是-cloud)。

## 私有化部署与安全边界

- Standalone 和 Cloud 都运行在用户控制的服务器上。
- tunnel6.com 不托管、不接管用户部署的 Edge，控制平台无权登录服务器或读取用户应用数据。
- Cloud 版本仅由 Edge 主动向 tunnel6 汇报协调与运行状态数据，并由 tunnel6.com 提供账号同步和必要的流量转发。
- 账号同步、跨端管理和流量转发不等于拥有服务器管理员权限。
- SSH 凭据、Edge 私钥、证书私钥和 Pairing Token 不应发送给 MCP、控制台或公开日志。

## 如何选择

- 选择 **MarMesh Standalone Edge Server**：不需要集中协调服务，希望由自己在服务器上完成每一次配对。
- 选择 **MarMesh Cloud Edge Server**：希望使用 tunnel6.com 账号体系、跨设备同步，并通过 MarMesh 客户端或统一控制台管理。

## 文档入口

| 文档 | 内容 |
| --- | --- |
| [部署与参数](./deploy.md) | 两个版本的安装、环境变量、启动参数、默认端口、验证、升级和部署排障 |
| [MCP 部署助手](./mcp.md) | 将 Edge MCP 配置到 Agent，并直接发起部署 |
| [运行与配对](./management.md) | 服务状态、版本判断、Standalone 配对、Cloud 管理入口和运行排障 |
| [配置参考](./config-reference.md) | 常用 `config.yaml` 配置项、加载顺序和端口冲突 |
| [WireGuard](./wireguard.md) | Edge 侧 WireGuard 中继配置 |
| [CLI 参考](./cli-reference.md) | 常用 Edge CLI 命令 |
| [常见问题](./faq.md) | 部署、版本识别与管理中的高频问题 |
