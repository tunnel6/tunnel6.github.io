# Edge 启动参数参考

> `edge server start` 参数核对表，包含类型、默认值、可选值/参考值。

---

## 📋 概述

Edge 服务器通过命令行参数启动和配置。对启动配置字段，运行时覆盖顺序为：

```
CLI 参数 > 环境变量 > 启动配置 JSON > YAML 配置文件 > 默认值
```

未传入 `--startup.config_b64` 或 `--startup.config_json` 时，CLI 参数仍会覆盖 YAML 配置。启动配置会缓存到 `.edge_startup.json`，后续启动会继续使用，直到被新的启动配置覆盖。

### 基本用法

```bash
# 前台启动
./edge server start --config config.yaml

# 后台守护进程模式
./edge server start --config config.yaml --daemon

# 指定公网地址
./edge server start --config config.yaml --public 203.0.113.1
```

---

## 参数列表

### 全局参数

| 参数 | 类型 | 默认值 | 可选值 / 参考值 | 说明 |
|------|------|--------|-----------------|------|
| `--data` | 字符串 | 平台默认 | `/var/lib/edge`、`~/.edge` | 数据目录路径 |
| `--log-level` | 字符串 | `info` | `debug` \| `info` \| `warn` \| `error` | 根日志级别 |

### 进程与路径

| 参数 | 缩写 | 类型 | 默认值 | 可选值 / 参考值 | 说明 |
|------|------|------|--------|-----------------|------|
| `--config` | `-c` | 字符串 | `~/.yat/config.yml` | `~/.yat/config.yml`、`~/.yat/config.yaml` | 配置文件路径；`.yml` 不存在时可回退 `.yaml` |
| `--daemon` | `-d` | 布尔 | `false` | `true` \| `false` | 后台守护进程模式 |
| `--help` | `-h` | 布尔 | `false` | `true` \| `false` | 显示帮助 |
| `--pid-file` | | 字符串 | 平台默认 | `/var/lib/edge/RUNNING`、`~/.edge/RUNNING` | PID 文件路径 |
| `--sock-file` | | 字符串 | 平台默认 | `/var/lib/edge/.edge.sock`、`~/.edge/.edge.sock` | IPC socket 路径 |

### 核心网络

| 参数 | 类型 | 默认值 | 可选值 / 参考值 | 说明 |
|------|------|--------|-----------------|------|
| `--public` | 字符串 | 空 | `203.0.113.1`、`edge.example.com` | 公网 IP 或域名，不含端口 |
| `--domain` | 字符串 | 空 | `apps.example.com` | HTTP 通道自定义域名 |
| `--controller.address` | 字符串 | 空 | `captain.yat.io:8808`、`captain.example.com:8808` | Controller 服务器地址 |
| `--channel.alias_domain_policy` | 字符串 | 空 | `disabled` \| `optional` \| `required` | 别名域名策略 |
| `--tunnel.listen` | 字符串 | 空 | `0.0.0.0:9000` | 隧道监听地址 |
| `--tunnel.max_sessions` | 整数 | `0` | `1000` | 最大会话数；`0` 保留配置文件值 |

### TLS 证书

| 参数 | 类型 | 默认值 | 可选值 / 参考值 | 说明 |
|------|------|--------|-----------------|------|
| `--tunnel.tls.ca` | 字符串 | 空 | `/etc/yat/edge/ca.crt` | TLS CA 证书路径 |
| `--tunnel.tls.cert` | 字符串 | 空 | `/etc/yat/edge/server.crt` | TLS 服务端证书路径 |
| `--tunnel.tls.key` | 字符串 | 空 | `/etc/yat/edge/server.key` | TLS 服务端私钥路径 |

### HTTP 通道

| 参数 | 类型 | 默认值 | 可选值 / 参考值 | 说明 |
|------|------|--------|-----------------|------|
| `--channel.http.enable` | 布尔 | `true` | `true` \| `false` | 启用 HTTP 通道/代理 |
| `--channel.http.port` | uint16 | `0` | `80` | HTTP 代理端口 |
| `--channel.https.port` | uint16 | `0` | `443` | HTTPS 代理端口 |
| `--channel.http.addr` | 字符串 | 空 | `:80`、`127.0.0.1:8080` | HTTP 代理监听地址 |
| `--channel.http.timeout` | duration | `0` | `30s` | HTTP 代理请求超时 |
| `--channel.http.buffer` | 字符串 | 空 | `16K`、`1M` | HTTP 通道读缓冲区大小，支持 K/M 后缀 |
| `--channel.http.buffer.lock` | 布尔 | `false` | `true` \| `false` | 锁定缓冲区大小并禁用动态窗口 |
| `--channel.http.eager_start` | 布尔 | `false` | `true` \| `false` | 启动时立即启动 HTTP 代理 |

### TCP / UDP 通道

| 参数 | 类型 | 默认值 | 可选值 / 参考值 | 说明 |
|------|------|--------|-----------------|------|
| `--channel.tcp.enable` | 布尔 | `true` | `true` \| `false` | 启用 TCP 通道 |
| `--channel.tcp.port_min` | uint16 | `0` | `30000` | TCP 端口范围起始 |
| `--channel.tcp.port_max` | uint16 | `0` | `40000` | TCP 端口范围结束 |
| `--channel.udp.enable` | 布尔 | `true` | `true` \| `false` | 启用 UDP 通道 |
| `--channel.udp.port_min` | uint16 | `0` | `30000` | UDP 端口范围起始 |
| `--channel.udp.port_max` | uint16 | `0` | `40000` | UDP 端口范围结束 |

### WireGuard

| 参数 | 类型 | 默认值 | 可选值 / 参考值 | 说明 |
|------|------|--------|-----------------|------|
| `--channel.wireguard.enable` | 布尔 | `true` | `true` \| `false` | 启用 WireGuard 处理器 |
| `--channel.wireguard.relay_enabled` | 布尔 | `false` | `true` \| `false` | 为支持 relay 的网络启用 Edge 托管 WireGuard relay 运行时 |
| `--channel.wireguard.public_endpoint` | 字符串 | 空 | `203.0.113.1`、`edge.example.com` | WireGuard relay 公网地址，不含端口；默认取 `--public` / `node.public_address` |

### P2P

| 参数 | 类型 | 默认值 | 可选值 / 参考值 | 说明 |
|------|------|--------|-----------------|------|
| `--channel.p2p.udp_addr` | 字符串 | 空 | `0.0.0.0:9000` | P2P UDP 监听地址；非空地址会启用 P2P |
| `--server.capabilities.auto_enable` | 布尔 | `true` | `true` \| `false` | 根据客户端能力自动启用服务 |
| `--server.capabilities.p2p` | 布尔 | `true` | `true` \| `false` | 启用 P2P 能力 |

### 隧道限制

| 参数 | 类型 | 默认值 | 可选值 / 参考值 | 说明 |
|------|------|--------|-----------------|------|
| `--tunnel.limits.max_per_session` | 整数 | `0` | `0`、`5`、`10` | 每个用户会话最大隧道定义数；`0=无限制`，负值会归一为 `0` |
| `--tunnel.limits.max_total` | 整数 | `0` | `0`、`1000` | 当前 Edge 最大隧道定义总数；`0=无限制`，负值会归一为 `0` |

<a id="edge-start-cert-algorithm"></a>

### 证书与 CSR

> ⭐ 重点参数：**`--cert.algorithm`**

| 参数 | 类型 | 默认值 | 可选值 / 参考值 | 说明 |
|------|------|--------|-----------------|------|
| **`--cert.algorithm`** | 字符串 | 空 | `rsa4096` \| `mldsa87` \| `dual` | 证书算法模式；显式传入空值会报错 |
| `--csr.forwarder.enable` | 布尔 | `true` | `true` \| `false` | 启用 CSR 转发器 |
| `--csr.forwarder.subca_serial` | 字符串 | 空 | 子 CA 序列号 | CSR 转发子 CA 序列号 |

### 日志

| 参数 | 类型 | 默认值 | 可选值 / 参考值 | 说明 |
|------|------|--------|-----------------|------|
| `--log.output` | log_output | 空 | `console` \| `file` | 日志输出模式；`edge server start` 未设置时默认使用 `file` |
| `--log.file` | 字符串 | 空 | `/var/log/edge.log` | `--log.output=file` 时的日志文件路径 |
| `--log.level` | 字符串 | 空 | `debug` \| `info` \| `warn` \| `error` \| `fatal` \| `panic` | 部署日志级别；全局默认为 `info` |

### 诊断

| 参数 | 类型 | 默认值 | 可选值 / 参考值 | 说明 |
|------|------|--------|-----------------|------|
| `--pprof-addr` | 字符串 | 空 | `127.0.0.1:6060` | pprof HTTP 监听地址；空表示禁用 |

### 启动配置注入

| 参数 | 类型 | 默认值 | 可选值 / 参考值 | 说明 |
|------|------|--------|-----------------|------|
| `--startup.config_b64` | 字符串 | 空 | Base64 编码 JSON | 启动配置；通常由 Captain 下发 |
| `--startup.config_json` | 字符串 | 空 | 原始 JSON | 启动配置 |

这两个启动配置参数互斥。

---

## 启动配置 JSON

注入的 JSON 遵循 `config.StartupParams` 结构。环境变量 `CONTROLLER_ADDRESS`、`TUNNEL_LISTEN`、`PUBLIC_ADDRESS` 会覆盖 JSON 中的对应字段；显式 CLI 参数的优先级更高。公网地址解析本身优先使用 `PUBLIC_IP`，其次 `--public`，最后 `node.public_address`。

```json
{
  "controller": { "address": "captain.yat.io:8808" },
  "node": {
    "public_address": "203.0.113.1",
    "scope": "private",
    "cert_algorithm": "rsa4096"
  },
  "tunnel": {
    "listen": "0.0.0.0:9000",
    "max_sessions": 1000,
    "limits": { "max_per_session": 5, "max_total": 1000 },
    "tls": { "ca": "", "cert": "", "key": "" }
  },
  "channel": {
    "custom_domain": "",
    "alias_domain_policy": "optional",
    "http": {
      "enable": true,
      "port": 80,
      "addr": "",
      "timeout": "30s",
      "buffer": "16K",
      "buffer_lock": false,
      "eager_start": false
    },
    "https": { "port": 443 },
    "tcp": { "enable": true, "port_min": 30000, "port_max": 40000 },
    "udp": { "enable": true, "port_min": 30000, "port_max": 40000 },
    "wireguard": {
      "enable": true,
      "relay_enabled": true,
      "public_endpoint": "203.0.113.1"
    },
    "p2p": { "udp_addr": "" }
  },
  "server": {
    "capabilities": { "auto_enable": true, "p2p": true }
  }
}
```

`node.scope` 和 `node.type` 可互相作为别名，但不能冲突。支持的取值是 `private`、`public`、`shared`。

---

## 🔗 相关文档

- [Edge 服务器管理](./management.md) - 部署和管理 Edge
- [配置参数参考](./config-reference.md) - YAML 配置文件完整参考
- [WireGuard 组网](../wireguard-networking.md) - WireGuard 详细配置

---

*MarMesh Team - 让内网穿透更简单*
