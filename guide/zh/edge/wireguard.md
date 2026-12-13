# Edge WireGuard 配置指南

> 在 Edge 服务器上启用和配置 WireGuard 组网功能

---

## 📋 概述

> 📖 详细的组网使用指南请参考 [WireGuard 组网指南](../wireguard-networking.md#自维护-edge-配置)

---

## 系统要求

| 项目 | 要求 | 说明 |
|------|------|------|
| **操作系统** | Linux | 仅 Linux 支持 WireGuard 中继 |



---

## 配置参数

### YAML 配置（config.yaml）

```yaml
proxy:
  wireguard:
    enabled: true                    # 启用 WireGuard 功能
    relay_enabled: true              # 启用 relay 中继
    public_endpoint: "edge.example.com"  # Edge 公网地址（不含端口）
    listen_port_base: 58021          # WG 接口监听端口起始值
```

完整的 WireGuard 配置项请参考 [配置参数参考](./config-reference.md#_4-4-wireguard-proxy-wireguard)。

### 启动参数（CLI 标志）

| 参数 | 默认值 | 说明 |
|------|--------|------|
| `--channel.wireguard.enable` | `true` | 启用 WireGuard 功能 |
| `--channel.wireguard.relay_enabled` | `false` | 启用 Edge 侧 relay 中继 |
| `--channel.wireguard.public_endpoint` | 同 `--public` | WireGuard relay 公网地址 |

::: warning 注意
CLI 参数优先级最高，会依次覆盖环境变量、缓存的启动配置和 YAML 配置。
:::

---

## 防火墙与端口

Edge WireGuard 需要放行以下 UDP 端口：

| 端口范围 | 用途 | 说明 |
|----------|------|------|
| `58021+` | WG 接口监听端口 | 每个网络占用一个端口 |

::: tip 说明
无需额外的 per-peer relay 端口。只需放行 WG 接口端口即可。
:::

```bash
# UFW 方式
sudo ufw allow 58021:58100/udp   # WG 接口端口

# iptables 方式
sudo iptables -A INPUT -p udp --dport 58021:58100 -j ACCEPT
```

---

## 🔗 相关文档

- [Edge 服务器管理](./management.md) - 部署和管理 Edge
- [WireGuard 组网指南](../wireguard-networking.md) - 完整的 WireGuard 组网使用指南
- [配置参数参考](./config-reference.md) - YAML 配置项完整参考
- [启动参数参考](./startup-params.md) - 命令行参数完整列表

---

*MarMesh Team - 让内网穿透更简单*
