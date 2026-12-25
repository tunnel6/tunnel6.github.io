# 配置参考

> 本页列出 MarMesh Edge Server 部署和运维中最常用的 `config.yaml` 配置项。完整模板以 Edge 仓库中的 `config.example.yaml` 为准：[tunnel6/edge](https://github.com/tunnel6/edge)。

Standalone 和 Cloud 使用同一个安装器，默认写入 `/etc/edge/config.yaml`，配置格式和默认部署值相同。只有二进制下载来源和集中协同方式不同。

## 配置加载顺序

优先级从高到低：

1. 命令行参数
2. 启动配置注入（MCP 的 `--startup.config_json` / `--startup.config_b64`）
3. YAML 配置文件
4. 二进制内置默认值

使用启动配置注入时，`TUNNEL_LISTEN` 和 `PUBLIC_ADDRESS` 环境变量可覆盖其中的对应字段。临时排障可用命令行覆盖；需要长期生效的修改应写入实际加载的 `config.yaml`，然后重启 `edge.service`。

## 最小配置示例

```yaml
node:
  name: "edge"
  public_address: "203.0.113.10"

data_dir: "/var/lib/edge"

tunnel:
  listen: "0.0.0.0:9443"
  max_sessions: 1000
  session_timeout: 5m
  limits:
    max_per_session: 5
    max_total: 1000
  tls:
    enabled: true
    ca: ""
    cert: ""
    key: ""

log:
  output: "file"
  level: "info"
  file: "/var/log/edge.log"

proxy:
  http:
    enabled: true
    port: 18080
    https_port: 18443
    certificate_source: "upload"
    addr: "0.0.0.0:18080"
    timeout: 30s
    buffer: "16K"
    buffer_lock: false
    eager_start: false
  tcp:
    enabled: true
    port_min: 41000
    port_max: 42000
  udp:
    enabled: true
    port_min: 41000
    port_max: 42000
  wireguard:
    enabled: true
    interface_prefix: "wg-edge0"
    subnet: "10.99.0.1/24"
    listen_port_base: 59021
    key_dir: "/var/lib/edge/wireguard/keys"
    public_endpoint: "203.0.113.10"
    relay_enabled: true

channel:
  base_domain: "apps.example.com"
  custom_domain: ""
  alias_domain_policy: "disabled"
  p2p:
    enabled: false
    udp_addr: ""
```

`channel.base_domain` 留空时，安装器默认关闭 HTTP/HTTPS 代理。

## 常用配置项

| 配置项 | 说明 |
| --- | --- |
| `node.name` | Edge 显示名称。 |
| `node.id` | 通常留空，由 Edge 自动生成并从数据目录读取。 |
| `node.zone` | 节点区域标识。 |
| `node.type` | 节点类型：`private`、`public` 或 `shared`。 |
| `node.public_address` | 公网 IP 或 DNS 名称，不带协议和端口。 |
| `data_dir` | 数据目录；默认 `/var/lib/edge`。 |
| `tunnel.listen` | 客户端连接 Edge 的 Tunnel 监听地址。 |
| `tunnel.max_sessions` | 最大并发会话数。 |
| `tunnel.session_timeout` | 会话超时时间。 |
| `tunnel.limits.max_per_session` | 单个会话允许的隧道数，`0` 表示不限制。 |
| `tunnel.limits.max_total` | 当前 Edge 的隧道总数，`0` 表示不限制。 |
| `tunnel.tls.ca/cert/key` | 留空时使用数据目录中的 Edge CA 和 TLS 材料。 |
| `proxy.http.enabled` | 是否启用 HTTP/HTTPS 代理。 |
| `proxy.http.port` | HTTP 监听端口。 |
| `proxy.http.https_port` | HTTPS 监听端口。 |
| `proxy.http.addr` | HTTP 代理监听地址。 |
| `proxy.http.timeout` | HTTP 请求超时时间。 |
| `proxy.http.buffer` | HTTP 读缓冲区大小，支持 `K`、`M` 后缀。 |
| `proxy.http.buffer_lock` | 锁定缓冲区，禁用动态窗口。 |
| `proxy.http.eager_start` | 启动时立即启动 HTTP 代理。 |
| `proxy.http.certificate_source` | HTTPS 证书来源：`dns01` 或 `upload`。 |
| `proxy.tcp.enabled` | 是否启用 TCP 通道。 |
| `proxy.tcp.port_min/max` | TCP 通道端口范围。 |
| `proxy.udp.enabled` | 是否启用 UDP 通道。 |
| `proxy.udp.port_min/max` | UDP 通道端口范围。 |
| `proxy.wireguard.enabled` | 是否启用 WireGuard 中继。 |
| `proxy.wireguard.interface_prefix` | WireGuard 接口前缀，默认部署值为 `wg-edge0`。 |
| `proxy.wireguard.subnet` | WireGuard 子网，默认部署值为 `10.99.0.1/24`。 |
| `proxy.wireguard.listen_port_base` | WireGuard 中继监听起始端口，默认部署值为 `59021`。 |
| `proxy.wireguard.key_dir` | WireGuard 密钥目录。 |
| `proxy.wireguard.public_endpoint` | 向对端公布的中继公网地址。 |
| `proxy.wireguard.relay_enabled` | 是否为支持 relay 的网络启用 Edge 中继。 |
| `channel.base_domain` | HTTP 代理基础域名；为空时安装器默认关闭 HTTP 代理。 |
| `channel.custom_domain` | 自定义域名；按实际证书和 DNS 方案配置。 |
| `channel.alias_domain_policy` | `disabled`、`optional` 或 `required`。 |
| `channel.p2p.enabled` | 是否启用 P2P。 |
| `channel.p2p.udp_addr` | P2P UDP 监听地址；非空时会启用 P2P。 |
| `log.output` | `console` 或 `file`。 |
| `log.file` | 日志文件路径。 |
| `log.level` | `debug`、`info`、`warn`、`error`、`fatal` 或 `panic`。 |

## 默认值与端口

安装器写入的默认端口、WireGuard 子网和防火墙要求统一见[部署与参数：默认端口与防火墙](./deploy.md#默认端口与防火墙)。

未使用安装器且未显式配置时，二进制内置 fallback 可能与安装器默认部署值不同。生产环境始终以 `/etc/edge/config.yaml` 和启动参数覆盖结果为准。

## 修改配置

```bash
sudo cp /etc/edge/config.yaml /etc/edge/config.yaml.bak
sudoedit /etc/edge/config.yaml
sudo systemctl restart edge
sudo /usr/local/bin/edge server status --config /etc/edge/config.yaml
```

重新运行安装器会备份旧配置，但会根据本次安装参数重新生成 `config.yaml`。升级前记录自定义配置，升级后逐项核对；详见[部署与参数：升级](./deploy.md#升级)。

## 端口冲突

先用 `ss` 确认端口占用：

```bash
ss -H -lntu
```

Tunnel、TCP/UDP 范围、WireGuard 范围和启用的 HTTP/HTTPS 端口都不要与其他进程重叠。也可以让 MCP 的 `edge_evaluate_preflight` 根据探测结果返回无冲突的 `resolved_options`。

## 相关文档

- [部署与参数](./deploy.md)
- [运行与配对](./management.md)
- [WireGuard](./wireguard.md)
- [CLI 参考](./cli-reference.md)
