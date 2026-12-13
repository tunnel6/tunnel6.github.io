# Edge WireGuard 配置指南

> 在 Edge 伺服器上啟用和配置 WireGuard 組網功能

---

## 📋 概述

Edge 伺服器支援 WireGuard 組網功能，可以作為中繼節點為網路成員提供流量轉發。啟用後，Edge 會自動建立 WireGuard 介面、管理 peer 並處理轉發。

> 📖 詳細的組網使用指南請參考 [WireGuard 組網指南](../wireguard-networking.md#自維護-edge-配置)

---

## 系統要求

| 專案 | 要求 | 說明 |
|------|------|------|
| **作業系統** | Linux | 僅 Linux 支援 WireGuard 中繼 |
| **許可權** | root | 需要建立網路介面和設定核心引數 |



---

## 配置引數

### YAML 配置（config.yaml）

```yaml
proxy:
  wireguard:
    enabled: true                    # 啟用 WireGuard 功能
    relay_enabled: true              # 啟用 relay 中繼
    public_endpoint: "edge.example.com"  # Edge 公網地址（不含埠）
    listen_port_base: 58021          # WG 介面監聽埠起始值
```

完整的 WireGuard 配置項請參考 [配置引數參考](config-reference.md#_4-4-wireguard-proxy-wireguard)。

### 啟動引數（CLI 標誌）

| 引數 | 預設值 | 說明 |
|------|--------|------|
| `--channel.wireguard.enable` | `true` | 啟用 WireGuard 功能 |
| `--channel.wireguard.relay_enabled` | `false` | 啟用 Edge 側 relay 中繼 |
| `--channel.wireguard.public_endpoint` | 同 `--public` | WireGuard relay 公網地址 |

::: warning 注意
CLI 引數優先順序最高，會依次覆蓋環境變數、快取的啟動設定和 YAML 設定。
:::

---

## 防火牆與埠

Edge WireGuard 需要放行以下 UDP 埠：

| 埠範圍 | 用途 | 說明 |
|----------|------|------|
| `58021+` | WG 介面監聽埠 | 每個網路佔用一個埠 |

::: tip 說明
無需額外的 per-peer relay 埠。只需放行 WG 介面埠即可。
:::

```bash
# UFW 方式
sudo ufw allow 58021:58100/udp   # WG 介面埠

# iptables 方式
sudo iptables -A INPUT -p udp --dport 58021:58100 -j ACCEPT
```

---

## 🔗 相關檔案

- [Edge 伺服器管理](management.md) - 部署和管理 Edge
- [WireGuard 組網指南](../wireguard-networking.md) - 完整的 WireGuard 組網使用指南
- [配置引數參考](config-reference.md) - YAML 配置項完整參考
- [啟動引數參考](startup-params.md) - 命令列引數完整列表

---

*MarMesh Team - 讓內網穿透更簡單*
