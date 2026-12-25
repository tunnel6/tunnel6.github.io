# 設定參考

> 本頁列出 MarMesh Edge Server 部署和維運中最常用的 `config.yaml` 設定項。完整範本以 Edge 儲存庫中的 `config.example.yaml` 為準：[tunnel6/edge](https://github.com/tunnel6/edge)。

Standalone 和 Cloud 使用同一個安裝器，預設寫入 `/etc/edge/config.yaml`，設定格式和預設部署值相同。只有二進位檔下載來源和集中協同方式不同。

## 設定載入順序

優先順序從高到低：

1. 命令列參數
2. 啟動設定注入（MCP 的 `--startup.config_json` / `--startup.config_b64`）
3. YAML 設定檔
4. 二進位檔內建預設值

使用啟動設定注入時，`TUNNEL_LISTEN` 和 `PUBLIC_ADDRESS` 環境變數可覆寫其中對應欄位。臨時疑難排解可使用命令列覆寫；需要長期生效的修改應寫入實際載入的 `config.yaml`，然後重新啟動 `edge.service`。

## 最小設定範例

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

`channel.base_domain` 留空時，安裝器預設關閉 HTTP/HTTPS 代理。

## 常用設定項

| 設定項 | 說明 |
| --- | --- |
| `node.name` | Edge 顯示名稱。 |
| `node.id` | 通常留空，由 Edge 自動產生並從資料目錄讀取。 |
| `node.zone` | 節點區域識別碼。 |
| `node.type` | 節點類型：`private`、`public` 或 `shared`。 |
| `node.public_address` | 公網 IP 或 DNS 名稱，不帶協定和連接埠。 |
| `data_dir` | 資料目錄；預設 `/var/lib/edge`。 |
| `tunnel.listen` | 用戶端連線 Edge 的 Tunnel 監聽位址。 |
| `tunnel.max_sessions` | 最大並行工作階段數。 |
| `tunnel.session_timeout` | 工作階段逾時時間。 |
| `tunnel.limits.max_per_session` | 單一工作階段允許的 Tunnel 數，`0` 表示不限制。 |
| `tunnel.limits.max_total` | 目前 Edge 的 Tunnel 總數，`0` 表示不限制。 |
| `tunnel.tls.ca/cert/key` | 留空時使用資料目錄中的 Edge CA 和 TLS 材料。 |
| `proxy.http.enabled` | 是否啟用 HTTP/HTTPS 代理。 |
| `proxy.http.port` | HTTP 監聽連接埠。 |
| `proxy.http.https_port` | HTTPS 監聽連接埠。 |
| `proxy.http.addr` | HTTP 代理監聽位址。 |
| `proxy.http.timeout` | HTTP 請求逾時時間。 |
| `proxy.http.buffer` | HTTP 讀取緩衝區大小，支援 `K`、`M` 後綴。 |
| `proxy.http.buffer_lock` | 鎖定緩衝區，停用動態視窗。 |
| `proxy.http.eager_start` | 啟動時立即啟動 HTTP 代理。 |
| `proxy.http.certificate_source` | HTTPS 憑證來源：`dns01` 或 `upload`。 |
| `proxy.tcp.enabled` | 是否啟用 TCP 通道。 |
| `proxy.tcp.port_min/max` | TCP 通道連接埠範圍。 |
| `proxy.udp.enabled` | 是否啟用 UDP 通道。 |
| `proxy.udp.port_min/max` | UDP 通道連接埠範圍。 |
| `proxy.wireguard.enabled` | 是否啟用 WireGuard 中繼。 |
| `proxy.wireguard.interface_prefix` | WireGuard 介面前綴，預設部署值為 `wg-edge0`。 |
| `proxy.wireguard.subnet` | WireGuard 子網路，預設部署值為 `10.99.0.1/24`。 |
| `proxy.wireguard.listen_port_base` | WireGuard 中繼監聽起始連接埠，預設部署值為 `59021`。 |
| `proxy.wireguard.key_dir` | WireGuard 金鑰目錄。 |
| `proxy.wireguard.public_endpoint` | 向對端公布的中繼公網位址。 |
| `proxy.wireguard.relay_enabled` | 是否為支援 relay 的網路啟用 Edge 中繼。 |
| `channel.base_domain` | HTTP 代理基礎網域；為空時安裝器預設關閉 HTTP 代理。 |
| `channel.custom_domain` | 自訂網域；依實際憑證和 DNS 方案設定。 |
| `channel.alias_domain_policy` | `disabled`、`optional` 或 `required`。 |
| `channel.p2p.enabled` | 是否啟用 P2P。 |
| `channel.p2p.udp_addr` | P2P UDP 監聽位址；非空時會啟用 P2P。 |
| `log.output` | `console` 或 `file`。 |
| `log.file` | 日誌檔案路徑。 |
| `log.level` | `debug`、`info`、`warn`、`error`、`fatal` 或 `panic`。 |

## 預設值與連接埠

安裝器寫入的預設連接埠、WireGuard 子網路和防火牆要求統一見[部署與參數：預設連接埠與防火牆](./deploy.md#預設連接埠與防火牆)。

未使用安裝器且未明確設定時，二進位檔內建 fallback 可能與安裝器預設部署值不同。正式環境一律以 `/etc/edge/config.yaml` 和啟動參數覆寫結果為準。

## 修改設定

```bash
sudo cp /etc/edge/config.yaml /etc/edge/config.yaml.bak
sudoedit /etc/edge/config.yaml
sudo systemctl restart edge
sudo /usr/local/bin/edge server status --config /etc/edge/config.yaml
```

重新執行安裝器會備份舊設定，但會依本次安裝參數重新產生 `config.yaml`。升級前請記錄自訂設定，升級後逐項核對；詳見[部署與參數：升級](./deploy.md#升級)。

## 連接埠衝突

先用 `ss` 確認連接埠佔用：

```bash
ss -H -lntu
```

Tunnel、TCP/UDP 範圍、WireGuard 範圍和啟用的 HTTP/HTTPS 連接埠都不要與其他處理程序重疊。也可以讓 MCP 的 `edge_evaluate_preflight` 依探測結果回傳無衝突的 `resolved_options`。

## 相關文件

- [部署與參數](./deploy.md)
- [運作與配對](./management.md)
- [WireGuard](./wireguard.md)
- [CLI 參考](./cli-reference.md)
