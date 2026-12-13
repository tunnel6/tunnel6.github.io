# Edge 啟動引數參考

> `edge server start` 引數核對表，包含型別、預設值、可選值/參考值。

---

## 📋 概述

Edge 伺服器透過命令列引數啟動和設定。對啟動設定欄位，執行時覆蓋順序為：

```
CLI 引數 > 環境變數 > 啟動設定 JSON > YAML 設定檔 > 預設值
```

未傳入 `--startup.config_b64` 或 `--startup.config_json` 時，CLI 引數仍會覆蓋 YAML 設定。啟動設定會快取到 `.edge_startup.json`，後續啟動會繼續使用，直到被新的啟動設定覆蓋。

### 基本用法

```bash
# 前景啟動
./edge server start --config config.yaml

# 後台守護程式模式
./edge server start --config config.yaml --daemon

# 指定公網地址
./edge server start --config config.yaml --public 203.0.113.1
```

---

## 引數列表

### 全域引數

| 引數 | 型別 | 預設值 | 可選值 / 參考值 | 說明 |
|------|------|--------|-----------------|------|
| `--data` | 字串 | 平台預設 | `/var/lib/edge`、`~/.edge` | 資料目錄路徑 |
| `--log-level` | 字串 | `info` | `debug` \| `info` \| `warn` \| `error` | 根日誌級別 |

### 程式與路徑

| 引數 | 縮寫 | 型別 | 預設值 | 可選值 / 參考值 | 說明 |
|------|------|------|--------|-----------------|------|
| `--config` | `-c` | 字串 | `~/.yat/config.yml` | `~/.yat/config.yml`、`~/.yat/config.yaml` | 設定檔路徑；`.yml` 不存在時可回退 `.yaml` |
| `--daemon` | `-d` | 布林 | `false` | `true` \| `false` | 後台守護程式模式 |
| `--help` | `-h` | 布林 | `false` | `true` \| `false` | 顯示說明 |
| `--pid-file` | | 字串 | 平台預設 | `/var/lib/edge/RUNNING`、`~/.edge/RUNNING` | PID 檔案路徑 |
| `--sock-file` | | 字串 | 平台預設 | `/var/lib/edge/.edge.sock`、`~/.edge/.edge.sock` | IPC socket 路徑 |

### 核心網路

| 引數 | 型別 | 預設值 | 可選值 / 參考值 | 說明 |
|------|------|--------|-----------------|------|
| `--public` | 字串 | 空 | `203.0.113.1`、`edge.example.com` | 公網 IP 或域名，不含埠 |
| `--domain` | 字串 | 空 | `apps.example.com` | HTTP 通道自訂域名 |
| `--controller.address` | 字串 | 空 | `captain.yat.io:8808`、`captain.example.com:8808` | Controller 伺服器地址 |
| `--channel.alias_domain_policy` | 字串 | 空 | `disabled` \| `optional` \| `required` | 別名域名策略 |
| `--tunnel.listen` | 字串 | 空 | `0.0.0.0:9000` | 隧道監聽地址 |
| `--tunnel.max_sessions` | 整數 | `0` | `1000` | 最大工作階段數；`0` 保留設定檔值 |

### TLS 憑證

| 引數 | 型別 | 預設值 | 可選值 / 參考值 | 說明 |
|------|------|--------|-----------------|------|
| `--tunnel.tls.ca` | 字串 | 空 | `/etc/yat/edge/ca.crt` | TLS CA 憑證路徑 |
| `--tunnel.tls.cert` | 字串 | 空 | `/etc/yat/edge/server.crt` | TLS 伺服器憑證路徑 |
| `--tunnel.tls.key` | 字串 | 空 | `/etc/yat/edge/server.key` | TLS 伺服器私鑰路徑 |

### HTTP 通道

| 引數 | 型別 | 預設值 | 可選值 / 參考值 | 說明 |
|------|------|--------|-----------------|------|
| `--channel.http.enable` | 布林 | `true` | `true` \| `false` | 啟用 HTTP 通道/代理 |
| `--channel.http.port` | uint16 | `0` | `80` | HTTP 代理埠 |
| `--channel.https.port` | uint16 | `0` | `443` | HTTPS 代理埠 |
| `--channel.http.addr` | 字串 | 空 | `:80`、`127.0.0.1:8080` | HTTP 代理監聽地址 |
| `--channel.http.timeout` | duration | `0` | `30s` | HTTP 代理請求逾時 |
| `--channel.http.buffer` | 字串 | 空 | `16K`、`1M` | HTTP 通道讀緩衝區大小，支援 K/M 字尾 |
| `--channel.http.buffer.lock` | 布林 | `false` | `true` \| `false` | 鎖定緩衝區為固定大小，停用動態視窗 |
| `--channel.http.eager_start` | 布林 | `false` | `true` \| `false` | 啟動時立即啟動 HTTP 代理 |

### TCP / UDP 通道

| 引數 | 型別 | 預設值 | 可選值 / 參考值 | 說明 |
|------|------|--------|-----------------|------|
| `--channel.tcp.enable` | 布林 | `true` | `true` \| `false` | 啟用 TCP 通道 |
| `--channel.tcp.port_min` | uint16 | `0` | `30000` | TCP 埠範圍起始 |
| `--channel.tcp.port_max` | uint16 | `0` | `40000` | TCP 埠範圍結束 |
| `--channel.udp.enable` | 布林 | `true` | `true` \| `false` | 啟用 UDP 通道 |
| `--channel.udp.port_min` | uint16 | `0` | `30000` | UDP 埠範圍起始 |
| `--channel.udp.port_max` | uint16 | `0` | `40000` | UDP 埠範圍結束 |

### WireGuard

| 引數 | 型別 | 預設值 | 可選值 / 參考值 | 說明 |
|------|------|--------|-----------------|------|
| `--channel.wireguard.enable` | 布林 | `true` | `true` \| `false` | 啟用 WireGuard 處理器 |
| `--channel.wireguard.relay_enabled` | 布林 | `false` | `true` \| `false` | 為支援 relay 的網路啟用 Edge 代管 WireGuard relay 執行時 |
| `--channel.wireguard.public_endpoint` | 字串 | 空 | `203.0.113.1`、`edge.example.com` | WireGuard relay 公網地址，不含埠；預設取 `--public` / `node.public_address` |

### P2P

| 引數 | 型別 | 預設值 | 可選值 / 參考值 | 說明 |
|------|------|--------|-----------------|------|
| `--channel.p2p.udp_addr` | 字串 | 空 | `0.0.0.0:9000` | P2P UDP 監聽地址；非空地址會啟用 P2P |
| `--server.capabilities.auto_enable` | 布林 | `true` | `true` \| `false` | 依用戶端能力自動啟用服務 |
| `--server.capabilities.p2p` | 布林 | `true` | `true` \| `false` | 啟用 P2P 能力 |

### 隧道限制

| 引數 | 型別 | 預設值 | 可選值 / 參考值 | 說明 |
|------|------|--------|-----------------|------|
| `--tunnel.limits.max_per_session` | 整數 | `0` | `0`、`5`、`10` | 每個使用者工作階段最大隧道定義數；`0=無限制`，負值會正規化為 `0` |
| `--tunnel.limits.max_total` | 整數 | `0` | `0`、`1000` | 目前 Edge 最大隧道定義總數；`0=無限制`，負值會正規化為 `0` |

<a id="edge-start-cert-algorithm"></a>

### 憑證與 CSR

> ⭐ 重點引數：**`--cert.algorithm`**

| 引數 | 型別 | 預設值 | 可選值 / 參考值 | 說明 |
|------|------|--------|-----------------|------|
| **`--cert.algorithm`** | 字串 | 空 | `rsa4096` \| `mldsa87` \| `dual` | 憑證演算法模式；明確傳入空值會報錯 |
| `--csr.forwarder.enable` | 布林 | `true` | `true` \| `false` | 啟用 CSR 轉發器 |
| `--csr.forwarder.subca_serial` | 字串 | 空 | 子 CA 序號 | CSR 轉發子 CA 序號 |

### 日誌

| 引數 | 型別 | 預設值 | 可選值 / 參考值 | 說明 |
|------|------|--------|-----------------|------|
| `--log.output` | log_output | 空 | `console` \| `file` | 日誌輸出模式；`edge server start` 未設定時預設使用 `file` |
| `--log.file` | 字串 | 空 | `/var/log/edge.log` | `--log.output=file` 時的日誌檔案路徑 |
| `--log.level` | 字串 | 空 | `debug` \| `info` \| `warn` \| `error` \| `fatal` \| `panic` | 部署日誌級別；全域預設為 `info` |

### 診斷

| 引數 | 型別 | 預設值 | 可選值 / 參考值 | 說明 |
|------|------|--------|-----------------|------|
| `--pprof-addr` | 字串 | 空 | `127.0.0.1:6060` | pprof HTTP 監聽地址；空表示停用 |

### 啟動設定注入

| 引數 | 型別 | 預設值 | 可選值 / 參考值 | 說明 |
|------|------|--------|-----------------|------|
| `--startup.config_b64` | 字串 | 空 | Base64 編碼 JSON | 啟動設定；通常由 Captain 下發 |
| `--startup.config_json` | 字串 | 空 | 原始 JSON | 啟動設定 |

這兩個啟動設定引數互斥。

---

## 啟動設定 JSON

注入的 JSON 遵循 `config.StartupParams` 結構。環境變數 `CONTROLLER_ADDRESS`、`TUNNEL_LISTEN`、`PUBLIC_ADDRESS` 會覆蓋 JSON 中的對應欄位；明確 CLI 引數的優先順序更高。公網地址解析本身優先使用 `PUBLIC_IP`，其次 `--public`，最後 `node.public_address`。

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

`node.scope` 和 `node.type` 可互為別名，但不能衝突。支援的取值是 `private`、`public`、`shared`。

---

## 🔗 相關檔案

- [Edge 伺服器管理](./management.md) - 部署和管理 Edge
- [配置引數參考](./config-reference.md) - YAML 設定檔完整參考
- [WireGuard 組網](../wireguard-networking.md) - WireGuard 詳細設定

---

*MarMesh Team - 讓內網穿透更簡單*
