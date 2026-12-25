# 部署与参数

> 在用户自有 Linux 服务器上私有化部署 **MarMesh Standalone Edge Server** 或 **MarMesh Cloud Edge Server**。两个版本使用同一个安装器、相同的部署参数、启动参数、路径、端口、配置格式和 `edge.service`，只有默认二进制来源与集中协同方式不同。

## 前置要求

- Linux 服务器，推荐具备公网 IPv4 或公网 DNS 名称。
- 可用的 `systemd`。
- `amd64` 或 `arm64` 架构。
- root 或 `sudo` 权限。
- 安装器始终需要 `ss`。
- 使用默认下载来源时需要 `curl` 和 `sha256sum`；Standalone 解析 GitHub Actions 构建物时还需要 `jq` 和 `unzip`。
- 公网地址填写 IP 或 DNS 名称，不带协议、端口和路径。

## 选择版本

- **MarMesh Standalone Edge Server**：单机私有化部署，无集中协调服务，通过 `edge pair` 手动配对；默认使用 GitHub Actions 构建物。
- **MarMesh Cloud Edge Server**：集中协同版，使用 tunnel6.com 账号体系、跨设备同步和 MarMesh 客户端或控制台管理；默认使用 GitHub Release。

两个版本都运行在用户自有服务器上，完整对比见 [版本说明](./index.md#两个版本)。

## 安装器与安装路径

两个版本都使用 Edge 仓库中的 `scripts/install-edge.sh`：

```bash
curl -fsSL https://raw.githubusercontent.com/tunnel6/edge/github/scripts/install-edge.sh \
  -o install-edge.sh
```

如果当前发布分支不同，请从对应的 Edge 仓库或构建物中获取 `install-edge.sh`。安装器会管理以下路径：

| 项目 | 路径 |
| --- | --- |
| 二进制 | `/usr/local/bin/edge` |
| 配置 | `/etc/edge/config.yaml` |
| 数据目录 | `/var/lib/edge` |
| PID 文件 | `/var/lib/edge/RUNNING` |
| IPC Socket | `/var/lib/edge/.edge.sock` |
| 日志 | `/var/log/edge.log` |
| systemd 服务 | `edge.service` |
| systemd 单元 | `/etc/systemd/system/edge.service` |

::: warning 两个版本不能并存
两个版本都占用 `edge.service`、`/usr/local/bin/edge`、`/etc/edge` 和 `/var/lib/edge`。同一台服务器只能安装一个版本；切换版本前先停止服务，备份配置和数据，并完整移除旧版本。
:::

## 安装 Standalone

```bash
sudo env \
  MAR_MESH_EDITION=standalone \
  MAR_MESH_EDGE_PUBLIC_IP=203.0.113.10 \
  bash ./install-edge.sh
```

Standalone 默认从 `tunnel6/edge` 的 GitHub Actions 中选择最新、未过期且架构匹配的构建产物：

| 架构 | Actions artifact | 解压后二进制 |
| --- | --- | --- |
| `amd64` | `dist-linux-amd64` | `edge-linux-amd64` |
| `arm64` | `dist-linux-arm64` | `edge-linux-arm64` |

安装器会使用同目录的 `.sha256` 文件校验二进制。需要认证才能下载 Actions 构建物时，在目标服务器环境中提供 `MAR_MESH_GITHUB_TOKEN` 或 `GITHUB_TOKEN`：

```bash
sudo env \
  MAR_MESH_EDITION=standalone \
  MAR_MESH_EDGE_PUBLIC_IP=203.0.113.10 \
  MAR_MESH_GITHUB_TOKEN=github_pat_xxx \
  bash ./install-edge.sh
```

不要把 GitHub Token 发送给 MCP。需要固定某个构建时，可以在目标服务器上使用 `MAR_MESH_EDGE_ARTIFACT_ID`。

安装完成后，按[运行与配对：配对](./management.md#配对)完成 Standalone 的一次性配对。

## 安装 Cloud

Cloud 与 Standalone 使用完全相同的安装命令，只把版本改为 `cloud`：

```bash
sudo env \
  MAR_MESH_EDITION=cloud \
  MAR_MESH_EDGE_PUBLIC_IP=203.0.113.10 \
  bash ./install-edge.sh
```

Cloud 默认从 [tunnel6/edge 最新 Release](https://github.com/tunnel6/edge/releases/latest) 下载并校验：

```text
https://github.com/tunnel6/edge/releases/latest/download/edge-linux-amd64
https://github.com/tunnel6/edge/releases/latest/download/edge-linux-arm64
https://github.com/tunnel6/edge/releases/latest/download/edge-linux-amd64.sha256
https://github.com/tunnel6/edge/releases/latest/download/edge-linux-arm64.sha256
```

Cloud 安装完成后，通过 MarMesh 客户端或 [dash.tunnel6.com](https://dash.tunnel6.com) 管理账号、设备和跨端同步。Cloud 不支持服务端 `edge pair generate`。

::: tip 没有独立的 Cloud 安装器
Cloud 不是由 tunnel6.com 托管，也不要求不同的安装流程。只需使用同一个 `install-edge.sh`，并设置 `MAR_MESH_EDITION=cloud`。
:::

## 离线与自定义二进制

需要离线安装或固定版本时，可以使用以下覆盖方式：

| 方式 | 安装器环境变量 | MCP 参数 |
| --- | --- | --- |
| 目标服务器上的本地二进制 | `MAR_MESH_EDGE_BIN` | `binary_path` |
| 显式 HTTP/HTTPS 下载地址 | `MAR_MESH_EDGE_URL` | `binary_url` |
| 复用已安装二进制 | `MAR_MESH_EDGE_KEEP_EXISTING=1` | — |

安装器的二进制选择顺序为：本地二进制存在时优先；否则使用显式 URL；两者都未提供且设置 `MAR_MESH_EDGE_KEEP_EXISTING=1` 时复用已安装二进制；否则使用版本默认来源。

显式 URL 或本地二进制旁存在同名 `.sha256` 文件时，安装器会校验其完整性。默认下载来源要求存在校验文件。

## 部署参数与环境变量

以下参数在 Standalone 和 Cloud 中行为相同。MCP 部署助手使用同一组参数；未列出的 MCP 参数为空时采用安装器默认值。

### 基础与下载参数

| 安装器环境变量 | MCP 参数 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `MAR_MESH_EDITION` | `edition` | `standalone` | `standalone` 或 `cloud`。 |
| `MAR_MESH_EDGE_PUBLIC_IP` | `public_ip` | 自动探测 | 公网 IP 或 DNS 名称；MCP 中为必填项。 |
| `MAR_MESH_EDGE_BASE_DOMAIN` | `base_domain` | 空 | 设置后启用 HTTP/HTTPS 域名代理；不设置时关闭。 |
| `MAR_MESH_EDGE_BIN` | `binary_path` | `/tmp/edge` | 目标服务器上的本地二进制路径；文件存在时优先使用。 |
| `MAR_MESH_EDGE_URL` | `binary_url` | 空 | 显式二进制下载地址，覆盖版本默认来源。 |
| `MAR_MESH_EDGE_KEEP_EXISTING` | — | `0` | 设为 `1` 时复用已安装的 `/usr/local/bin/edge`。 |
| `MAR_MESH_EDGE_ARTIFACT_ID` | — | 空 | 固定 Standalone 使用的 GitHub Actions artifact。 |
| `MAR_MESH_GITHUB_TOKEN` / `GITHUB_TOKEN` | — | 空 | Standalone 下载受限 Actions 构建物时使用；不要发送给 MCP。 |
| `MAR_MESH_GITHUB_REPO` | — | `tunnel6/edge` | 覆盖 GitHub 仓库；仅在需要指定镜像或测试仓库时使用。 |

### 端口与 WireGuard 参数

| 安装器环境变量 | MCP 参数 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `MAR_MESH_EDGE_TUNNEL_PORT` | `tunnel_port` | `9443` | Tunnel TCP 端口。 |
| `MAR_MESH_EDGE_HTTP_PORT` | `http_port` | `18080` | HTTP 代理端口。 |
| `MAR_MESH_EDGE_HTTPS_PORT` | `https_port` | `18443` | HTTPS 代理端口。 |
| `MAR_MESH_EDGE_TCP_PORT_MIN` | `tcp_port_min` | `41000` | TCP 通道端口范围下限。 |
| `MAR_MESH_EDGE_TCP_PORT_MAX` | `tcp_port_max` | `42000` | TCP 通道端口范围上限。 |
| `MAR_MESH_EDGE_UDP_PORT_MIN` | `udp_port_min` | `41000` | UDP 通道端口范围下限。 |
| `MAR_MESH_EDGE_UDP_PORT_MAX` | `udp_port_max` | `42000` | UDP 通道端口范围上限。 |
| `MAR_MESH_EDGE_WG_PORT_BASE` | `wg_port_base` | `59021` | WireGuard 中继起始 UDP 端口。 |
| `MAR_MESH_EDGE_WG_PORT_SPAN` | `wg_port_span` | `20` | WireGuard 中继预留端口数量。 |
| `MAR_MESH_EDGE_WG_PREFIX` | `wg_prefix` | `wg-edge0` | WireGuard 接口前缀。 |
| `MAR_MESH_EDGE_WG_SUBNET` | `wg_subnet` | `10.99.0.1/24` | WireGuard IPv4 子网。 |

## 启动参数

安装器生成的 systemd 单元使用以下命令启动：

```bash
/usr/local/bin/edge server start --config /etc/edge/config.yaml --data /var/lib/edge
```

命令行参数用于本次启动的临时覆盖。需要长期生效的修改应写入 `/etc/edge/config.yaml` 并重启 `edge.service`，不要把大量覆盖参数堆进 systemd 的 `ExecStart`。完整参数清单始终以以下命令为准：

```bash
edge server start --help
```

### 通用、日志与注入

| 参数 | 说明 |
| --- | --- |
| `--config`, `-c` | 指定 YAML 配置文件；系统服务使用 `/etc/edge/config.yaml`。 |
| `--data` | 覆盖数据目录；系统服务使用 `/var/lib/edge`。 |
| `--daemon`, `-d` | 以守护进程方式运行；生产环境推荐由 systemd 管理。 |
| `--public` | 公网 IP 或 DNS 名称，不带端口，覆盖 `node.public_address`。 |
| `--pprof-addr` | 开启 pprof HTTP 监听，例如 `127.0.0.1:6060`；为空时关闭。 |
| `--log-level` | 全局日志级别。 |
| `--log.output` | 日志输出方式：`console` 或 `file`。 |
| `--log.file` | `log.output=file` 时使用的日志文件路径。 |
| `--log.level` | 覆盖日志级别：`debug`、`info`、`warn`、`error`、`fatal` 或 `panic`。 |
| `--startup.config_json` | MCP 或自动部署使用的 JSON 启动配置注入。 |
| `--startup.config_b64` | Base64 编码的 JSON 启动配置注入；不能与 `--startup.config_json` 同时使用。 |

使用启动配置注入时，`TUNNEL_LISTEN` 和 `PUBLIC_ADDRESS` 环境变量可覆盖其中的对应字段。

### Tunnel 与域名

| 参数 | 说明 |
| --- | --- |
| `--tunnel.listen` | Tunnel 监听地址，例如 `0.0.0.0:9443`。 |
| `--tunnel.max_sessions` | 最大并发会话数。 |
| `--tunnel.limits.max_per_session` | 单个会话允许的隧道数，`0` 表示不限制。 |
| `--tunnel.limits.max_total` | 当前 Edge 的隧道总数，`0` 表示不限制。 |
| `--tunnel.tls.ca` | Tunnel TLS CA 证书路径。 |
| `--tunnel.tls.cert` | Tunnel TLS 证书路径。 |
| `--tunnel.tls.key` | Tunnel TLS 私钥路径。 |
| `--domain` | 自定义 HTTP 域名。 |
| `--channel.base_domain` | HTTP 通道基础域名；使用 HTTP 代理时必填。 |
| `--channel.alias_domain_policy` | 别名域名策略：`disabled`、`optional` 或 `required`。 |
| `--channel.https.certificate_source` | HTTPS 证书来源：`dns01` 或 `upload`。 |

### HTTP/HTTPS 与 TCP/UDP

| 参数 | 说明 |
| --- | --- |
| `--channel.http.enable` | 启用或关闭 HTTP/HTTPS 代理。 |
| `--channel.http.port` | HTTP 代理端口。 |
| `--channel.https.port` | HTTPS 代理端口。 |
| `--channel.http.addr` | HTTP 代理监听地址。 |
| `--channel.http.timeout` | HTTP 请求超时时间。 |
| `--channel.http.buffer` | HTTP 读缓冲区大小，支持 `K`、`M` 后缀。 |
| `--channel.http.buffer.lock` | 锁定缓冲区，禁用动态窗口。 |
| `--channel.http.eager_start` | 启动时立即启动 HTTP 代理。 |
| `--channel.tcp.enable` | 启用或关闭 TCP 通道。 |
| `--channel.tcp.port_min` | TCP 通道端口范围下限。 |
| `--channel.tcp.port_max` | TCP 通道端口范围上限。 |
| `--channel.udp.enable` | 启用或关闭 UDP 通道。 |
| `--channel.udp.port_min` | UDP 通道端口范围下限。 |
| `--channel.udp.port_max` | UDP 通道端口范围上限。 |

### WireGuard、P2P 与能力

| 参数 | 说明 |
| --- | --- |
| `--channel.wireguard.enable` | 启用或关闭 WireGuard 中继处理。 |
| `--channel.wireguard.relay_enabled` | 为支持 relay 的网络启用 Edge 中继运行环境。 |
| `--channel.wireguard.public_endpoint` | 向对端公布的 WireGuard 中继公网地址，不带端口。 |
| `--server.capabilities.auto_enable` | 根据客户端能力自动启用服务。 |
| `--server.capabilities.p2p` | 启用或关闭 Edge 的 P2P 能力。 |
| `--channel.p2p.udp_addr` | P2P UDP 监听地址；非空时会启用 P2P。 |

## 默认端口与防火墙

以下为**安装器生成的默认部署值**，Standalone 和 Cloud 相同：

| 用途 | 默认值 |
| --- | --- |
| Tunnel | `9443/tcp` |
| HTTP 代理 | `18080/tcp`，设置 `MAR_MESH_EDGE_BASE_DOMAIN` 后启用 |
| HTTPS 代理 | `18443/tcp`，设置 `MAR_MESH_EDGE_BASE_DOMAIN` 后启用 |
| TCP 通道 | `41000-42000/tcp` |
| UDP 通道 | `41000-42000/udp` |
| WireGuard 中继 | `59021-59040/udp` |
| WireGuard 子网 | `10.99.0.1/24` |

这些是安装器默认值，不是所有裸二进制场景下的内置 fallback。未使用安装器且未显式配置时，二进制内置默认值可能不同；实际端口始终以 `/etc/edge/config.yaml` 和启动参数为准。

安装器不会自动修改防火墙。确认系统防火墙和云安全组已按实际参数放行，例如使用 UFW：

```bash
sudo ufw allow 9443/tcp
sudo ufw allow 41000:42000/tcp
sudo ufw allow 41000:42000/udp
sudo ufw allow 59021:59040/udp
```

只有启用 HTTP/HTTPS 域名代理时，才需要额外放行 `18080/tcp` 和 `18443/tcp`。

## 验证安装

```bash
sudo /usr/local/bin/edge version
sudo systemctl status edge --no-pager
systemctl is-active edge
systemctl is-enabled edge
sudo /usr/local/bin/edge server status --config /etc/edge/config.yaml
```

`edge version` 应显示对应版本：

```text
Edition: standalone
```

或：

```text
Edition: cloud
```

服务应为 `active` 且 `enabled`。不要只比较 `Version:`；如果需要进一步判断版本，见[运行与配对：判断 Standalone 还是 Cloud](./management.md#判断-standalone-还是-cloud)。

安装完成后的管理入口：

- **Standalone**：按[配对](./management.md#配对)生成一次性 Pairing Token。
- **Cloud**：使用 MarMesh 客户端或 [dash.tunnel6.com](https://dash.tunnel6.com) 管理。

## 升级

重新运行最新 `install-edge.sh`，并使用与当前安装相同的版本和需要保留的部署参数。安装器会停止旧服务、替换二进制、备份现有 `config.yaml`、保留数据目录，然后启动新服务。

```bash
sudo env \
  MAR_MESH_EDITION=standalone \
  MAR_MESH_EDGE_PUBLIC_IP=203.0.113.10 \
  bash ./install-edge.sh
```

```bash
sudo env \
  MAR_MESH_EDITION=cloud \
  MAR_MESH_EDGE_PUBLIC_IP=203.0.113.10 \
  bash ./install-edge.sh
```

安装器会备份旧配置，但会根据本次安装参数重新生成 `config.yaml`，不会合并手工修改项。升级前记录 `MAR_MESH_EDGE_BASE_DOMAIN`、端口和 WireGuard 等自定义参数，升级后逐项核对。

## 部署故障排查

```bash
systemctl status edge --no-pager
journalctl -u edge -n 100 --no-pager
tail -n 100 /var/log/edge.log
```

使用默认下载来源时，Standalone 需要能访问 GitHub Actions artifact，Cloud 需要能访问 GitHub Release；私有仓库可能需要目标服务器环境中的 `MAR_MESH_GITHUB_TOKEN` 或 `GITHUB_TOKEN`。缺少 `jq`、`unzip`、`curl` 或 `sha256sum`，以及企业网络代理或 GitHub 访问限制，都可能导致下载失败。此时可改用经过审核的本地二进制或显式下载地址。

其他常见原因包括端口被占用、公网地址无法解析或防火墙未放行。运行期问题见[运行与配对：运行故障排查](./management.md#运行故障排查)，高频问题见[常见问题](./faq.md)。
