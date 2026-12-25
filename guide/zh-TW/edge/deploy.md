# 部署與參數

> 在使用者自有 Linux 伺服器上私有化部署 **MarMesh Standalone Edge Server** 或 **MarMesh Cloud Edge Server**。兩個版本使用同一個安裝器、相同的部署參數、啟動參數、路徑、連接埠、設定格式和 `edge.service`，只有預設二進位檔來源與集中協同方式不同。

## 前置條件

- Linux 伺服器，建議具備公網 IPv4 或公網 DNS 名稱。
- 可用的 `systemd`。
- `amd64` 或 `arm64` 架構。
- root 或 `sudo` 權限。
- 安裝器一律需要 `ss`。
- 使用預設下載來源時需要 `curl` 和 `sha256sum`；Standalone 解析 GitHub Actions 建置產物時還需要 `jq` 和 `unzip`。
- 公網位址填寫 IP 或 DNS 名稱，不帶協定、連接埠和路徑。

## 選擇版本

- **MarMesh Standalone Edge Server**：單機私有化部署，無集中協調服務，透過 `edge pair` 手動配對；預設使用 GitHub Actions 建置產物。
- **MarMesh Cloud Edge Server**：集中協同版，使用 tunnel6.com 帳號系統、跨裝置同步和 MarMesh 用戶端或控制台管理；預設使用 GitHub Release。

兩個版本都執行於使用者自有伺服器上，完整比較見[版本說明](./index.md#兩個版本)。

## 安裝器與安裝路徑

兩個版本都使用 Edge 儲存庫中的 `scripts/install-edge.sh`：

```bash
curl -fsSL https://raw.githubusercontent.com/tunnel6/edge/github/scripts/install-edge.sh \
  -o install-edge.sh
```

如果目前發布分支不同，請從對應的 Edge 儲存庫或建置產物中取得 `install-edge.sh`。安裝器會管理以下路徑：

| 項目 | 路徑 |
| --- | --- |
| 二進位檔 | `/usr/local/bin/edge` |
| 設定 | `/etc/edge/config.yaml` |
| 資料目錄 | `/var/lib/edge` |
| PID 檔案 | `/var/lib/edge/RUNNING` |
| IPC Socket | `/var/lib/edge/.edge.sock` |
| 日誌 | `/var/log/edge.log` |
| systemd 服務 | `edge.service` |
| systemd 單元 | `/etc/systemd/system/edge.service` |

::: warning 兩個版本不能並存
兩個版本都佔用 `edge.service`、`/usr/local/bin/edge`、`/etc/edge` 和 `/var/lib/edge`。同一台伺服器只能安裝一個版本；切換版本前先停止服務，備份設定和資料，並完整移除舊版本。
:::

## 安裝 Standalone

```bash
sudo env \
  MAR_MESH_EDITION=standalone \
  MAR_MESH_EDGE_PUBLIC_IP=203.0.113.10 \
  bash ./install-edge.sh
```

Standalone 預設從 `tunnel6/edge` 的 GitHub Actions 中選擇最新、未過期且架構相符的建置產物：

| 架構 | Actions artifact | 解壓縮後的二進位檔 |
| --- | --- | --- |
| `amd64` | `dist-linux-amd64` | `edge-linux-amd64` |
| `arm64` | `dist-linux-arm64` | `edge-linux-arm64` |

安裝器會使用同一目錄的 `.sha256` 檔案驗證二進位檔。需要認證才能下載 Actions 建置產物時，在目標伺服器環境中提供 `MAR_MESH_GITHUB_TOKEN` 或 `GITHUB_TOKEN`：

```bash
sudo env \
  MAR_MESH_EDITION=standalone \
  MAR_MESH_EDGE_PUBLIC_IP=203.0.113.10 \
  MAR_MESH_GITHUB_TOKEN=github_pat_xxx \
  bash ./install-edge.sh
```

請勿將 GitHub Token 傳送給 MCP。需要固定特定建置時，可以在目標伺服器上使用 `MAR_MESH_EDGE_ARTIFACT_ID`。

安裝完成後，依[運作與配對：配對](./management.md#配對)完成 Standalone 的一次性配對。

## 安裝 Cloud

Cloud 與 Standalone 使用完全相同的安裝命令，只把版本改為 `cloud`：

```bash
sudo env \
  MAR_MESH_EDITION=cloud \
  MAR_MESH_EDGE_PUBLIC_IP=203.0.113.10 \
  bash ./install-edge.sh
```

Cloud 預設從 [tunnel6/edge 最新 Release](https://github.com/tunnel6/edge/releases/latest) 下載並驗證：

```text
https://github.com/tunnel6/edge/releases/latest/download/edge-linux-amd64
https://github.com/tunnel6/edge/releases/latest/download/edge-linux-arm64
https://github.com/tunnel6/edge/releases/latest/download/edge-linux-amd64.sha256
https://github.com/tunnel6/edge/releases/latest/download/edge-linux-arm64.sha256
```

Cloud 安裝完成後，透過 MarMesh 用戶端或 [dash.tunnel6.com](https://dash.tunnel6.com) 管理帳號、裝置和跨裝置同步。Cloud 不支援伺服器端 `edge pair generate`。

::: tip 沒有獨立的 Cloud 安裝器
Cloud 不是由 tunnel6.com 託管，也不要求不同的安裝流程。只需使用同一個 `install-edge.sh`，並設定 `MAR_MESH_EDITION=cloud`。
:::

## 離線與自訂二進位檔

需要離線安裝或固定版本時，可以使用以下覆寫方式：

| 方式 | 安裝器環境變數 | MCP 參數 |
| --- | --- | --- |
| 目標伺服器上的本機二進位檔 | `MAR_MESH_EDGE_BIN` | `binary_path` |
| 明確的 HTTP/HTTPS 下載位址 | `MAR_MESH_EDGE_URL` | `binary_url` |
| 重複使用已安裝的二進位檔 | `MAR_MESH_EDGE_KEEP_EXISTING=1` | — |

安裝器選擇二進位檔的順序為：本機二進位檔存在時優先；否則使用明確 URL；兩者都未提供且設定 `MAR_MESH_EDGE_KEEP_EXISTING=1` 時，重複使用已安裝的二進位檔；否則使用版本預設來源。

明確 URL 或本機二進位檔旁存在同名 `.sha256` 檔案時，安裝器會驗證其完整性。預設下載來源要求存在驗證檔案。

## 部署參數與環境變數

以下參數在 Standalone 和 Cloud 中行為相同。MCP 部署助手使用同一組參數；未列出的 MCP 參數為空時採用安裝器預設值。

### 基礎與下載參數

| 安裝器環境變數 | MCP 參數 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `MAR_MESH_EDITION` | `edition` | `standalone` | `standalone` 或 `cloud`。 |
| `MAR_MESH_EDGE_PUBLIC_IP` | `public_ip` | 自動偵測 | 公網 IP 或 DNS 名稱；MCP 中為必填。 |
| `MAR_MESH_EDGE_BASE_DOMAIN` | `base_domain` | 空 | 設定後啟用 HTTP/HTTPS 網域代理；不設定時關閉。 |
| `MAR_MESH_EDGE_BIN` | `binary_path` | `/tmp/edge` | 目標伺服器上的本機二進位檔路徑；檔案存在時優先使用。 |
| `MAR_MESH_EDGE_URL` | `binary_url` | 空 | 明確的二進位檔下載位址，覆寫版本預設來源。 |
| `MAR_MESH_EDGE_KEEP_EXISTING` | — | `0` | 設為 `1` 時重複使用已安裝的 `/usr/local/bin/edge`。 |
| `MAR_MESH_EDGE_ARTIFACT_ID` | — | 空 | 鎖定 Standalone 使用的 GitHub Actions artifact。 |
| `MAR_MESH_GITHUB_TOKEN` / `GITHUB_TOKEN` | — | 空 | Standalone 下載受限 Actions 建置產物時使用；請勿傳送給 MCP。 |
| `MAR_MESH_GITHUB_REPO` | — | `tunnel6/edge` | 覆寫 GitHub 儲存庫；僅在需要指定鏡像或測試儲存庫時使用。 |

### 連接埠與 WireGuard 參數

| 安裝器環境變數 | MCP 參數 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `MAR_MESH_EDGE_TUNNEL_PORT` | `tunnel_port` | `9443` | Tunnel TCP 連接埠。 |
| `MAR_MESH_EDGE_HTTP_PORT` | `http_port` | `18080` | HTTP 代理連接埠。 |
| `MAR_MESH_EDGE_HTTPS_PORT` | `https_port` | `18443` | HTTPS 代理連接埠。 |
| `MAR_MESH_EDGE_TCP_PORT_MIN` | `tcp_port_min` | `41000` | TCP 通道連接埠範圍下限。 |
| `MAR_MESH_EDGE_TCP_PORT_MAX` | `tcp_port_max` | `42000` | TCP 通道連接埠範圍上限。 |
| `MAR_MESH_EDGE_UDP_PORT_MIN` | `udp_port_min` | `41000` | UDP 通道連接埠範圍下限。 |
| `MAR_MESH_EDGE_UDP_PORT_MAX` | `udp_port_max` | `42000` | UDP 通道連接埠範圍上限。 |
| `MAR_MESH_EDGE_WG_PORT_BASE` | `wg_port_base` | `59021` | WireGuard 中繼起始 UDP 連接埠。 |
| `MAR_MESH_EDGE_WG_PORT_SPAN` | `wg_port_span` | `20` | WireGuard 中繼預留連接埠數量。 |
| `MAR_MESH_EDGE_WG_PREFIX` | `wg_prefix` | `wg-edge0` | WireGuard 介面前綴。 |
| `MAR_MESH_EDGE_WG_SUBNET` | `wg_subnet` | `10.99.0.1/24` | WireGuard IPv4 子網路。 |

## 啟動參數

安裝器產生的 systemd 單元使用以下命令啟動：

```bash
/usr/local/bin/edge server start --config /etc/edge/config.yaml --data /var/lib/edge
```

命令列參數用於本次啟動的暫時覆寫。需要長期生效的修改應寫入 `/etc/edge/config.yaml` 並重新啟動 `edge.service`，不要把大量覆寫參數堆進 systemd 的 `ExecStart`。完整參數清單一律以以下命令為準：

```bash
edge server start --help
```

### 通用、日誌與注入

| 參數 | 說明 |
| --- | --- |
| `--config`, `-c` | 指定 YAML 設定檔；系統服務使用 `/etc/edge/config.yaml`。 |
| `--data` | 覆寫資料目錄；系統服務使用 `/var/lib/edge`。 |
| `--daemon`, `-d` | 以背景服務方式執行；正式環境建議由 systemd 管理。 |
| `--public` | 公網 IP 或 DNS 名稱，不帶連接埠，覆寫 `node.public_address`。 |
| `--pprof-addr` | 開啟 pprof HTTP 監聽，例如 `127.0.0.1:6060`；為空時關閉。 |
| `--log-level` | 全域日誌層級。 |
| `--log.output` | 日誌輸出方式：`console` 或 `file`。 |
| `--log.file` | `log.output=file` 時使用的日誌檔案路徑。 |
| `--log.level` | 覆寫日誌層級：`debug`、`info`、`warn`、`error`、`fatal` 或 `panic`。 |
| `--startup.config_json` | MCP 或自動部署使用的 JSON 啟動設定注入。 |
| `--startup.config_b64` | Base64 編碼的 JSON 啟動設定注入；不能與 `--startup.config_json` 同時使用。 |

使用啟動設定注入時，`TUNNEL_LISTEN` 和 `PUBLIC_ADDRESS` 環境變數可覆寫其中對應欄位。

### Tunnel 與網域

| 參數 | 說明 |
| --- | --- |
| `--tunnel.listen` | Tunnel 監聽位址，例如 `0.0.0.0:9443`。 |
| `--tunnel.max_sessions` | 最大並行工作階段數。 |
| `--tunnel.limits.max_per_session` | 單一工作階段允許的 Tunnel 數，`0` 表示不限制。 |
| `--tunnel.limits.max_total` | 目前 Edge 的 Tunnel 總數，`0` 表示不限制。 |
| `--tunnel.tls.ca` | Tunnel TLS CA 憑證路徑。 |
| `--tunnel.tls.cert` | Tunnel TLS 憑證路徑。 |
| `--tunnel.tls.key` | Tunnel TLS 私鑰路徑。 |
| `--domain` | 自訂 HTTP 網域。 |
| `--channel.base_domain` | HTTP 通道基礎網域；使用 HTTP 代理時必填。 |
| `--channel.alias_domain_policy` | 別名網域策略：`disabled`、`optional` 或 `required`。 |
| `--channel.https.certificate_source` | HTTPS 憑證來源：`dns01` 或 `upload`。 |

### HTTP/HTTPS 與 TCP/UDP

| 參數 | 說明 |
| --- | --- |
| `--channel.http.enable` | 啟用或關閉 HTTP/HTTPS 代理。 |
| `--channel.http.port` | HTTP 代理連接埠。 |
| `--channel.https.port` | HTTPS 代理連接埠。 |
| `--channel.http.addr` | HTTP 代理監聽位址。 |
| `--channel.http.timeout` | HTTP 請求逾時時間。 |
| `--channel.http.buffer` | HTTP 讀取緩衝區大小，支援 `K`、`M` 後綴。 |
| `--channel.http.buffer.lock` | 鎖定緩衝區，停用動態視窗。 |
| `--channel.http.eager_start` | 啟動時立即啟動 HTTP 代理。 |
| `--channel.tcp.enable` | 啟用或關閉 TCP 通道。 |
| `--channel.tcp.port_min` | TCP 通道連接埠範圍下限。 |
| `--channel.tcp.port_max` | TCP 通道連接埠範圍上限。 |
| `--channel.udp.enable` | 啟用或關閉 UDP 通道。 |
| `--channel.udp.port_min` | UDP 通道連接埠範圍下限。 |
| `--channel.udp.port_max` | UDP 通道連接埠範圍上限。 |

### WireGuard、P2P 與能力

| 參數 | 說明 |
| --- | --- |
| `--channel.wireguard.enable` | 啟用或關閉 WireGuard 中繼處理。 |
| `--channel.wireguard.relay_enabled` | 為支援 relay 的網路啟用 Edge 中繼執行環境。 |
| `--channel.wireguard.public_endpoint` | 向對端公布的中繼公網位址，不帶連接埠。 |
| `--server.capabilities.auto_enable` | 依用戶端能力自動啟用服務。 |
| `--server.capabilities.p2p` | 啟用或關閉 Edge 的 P2P 能力。 |
| `--channel.p2p.udp_addr` | P2P UDP 監聽位址；非空時會啟用 P2P。 |

## 預設連接埠與防火牆

以下為**安裝器產生的預設部署值**，Standalone 和 Cloud 相同：

| 用途 | 預設值 |
| --- | --- |
| Tunnel | `9443/tcp` |
| HTTP 代理 | `18080/tcp`，設定 `MAR_MESH_EDGE_BASE_DOMAIN` 後啟用 |
| HTTPS 代理 | `18443/tcp`，設定 `MAR_MESH_EDGE_BASE_DOMAIN` 後啟用 |
| TCP 通道 | `41000-42000/tcp` |
| UDP 通道 | `41000-42000/udp` |
| WireGuard 中繼 | `59021-59040/udp` |
| WireGuard 子網路 | `10.99.0.1/24` |

這些是安裝器預設值，不是所有直接使用裸 binary 情境下的內建 fallback。未使用安裝器且未明確設定時，二進位檔內建預設值可能不同；實際連接埠一律以 `/etc/edge/config.yaml` 和啟動參數為準。

安裝器不會自動修改防火牆。請確認系統防火牆和雲端安全群組已依實際參數放行，例如使用 UFW：

```bash
sudo ufw allow 9443/tcp
sudo ufw allow 41000:42000/tcp
sudo ufw allow 41000:42000/udp
sudo ufw allow 59021:59040/udp
```

只有啟用 HTTP/HTTPS 網域代理時，才需要額外放行 `18080/tcp` 和 `18443/tcp`。

## 驗證安裝

```bash
sudo /usr/local/bin/edge version
sudo systemctl status edge --no-pager
systemctl is-active edge
systemctl is-enabled edge
sudo /usr/local/bin/edge server status --config /etc/edge/config.yaml
```

`edge version` 應顯示對應版本：

```text
Edition: standalone
```

或：

```text
Edition: cloud
```

服務應為 `active` 且 `enabled`。不要只比較 `Version:`；如需進一步判斷版本，見[運作與配對：判斷 Standalone 還是 Cloud](./management.md#判斷-standalone-還是-cloud)。

安裝完成後的管理入口：

- **Standalone**：依[配對](./management.md#配對)產生一次性 Pairing Token。
- **Cloud**：使用 MarMesh 用戶端或 [dash.tunnel6.com](https://dash.tunnel6.com) 管理。

## 升級

重新執行最新 `install-edge.sh`，並使用與目前安裝相同的版本和需要保留的部署參數。安裝器會停止舊服務、替換二進位檔、備份現有 `config.yaml`、保留資料目錄，然後啟動新服務。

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

安裝器會備份舊設定，但會依本次安裝參數重新產生 `config.yaml`，不會合併手動修改項目。升級前請記錄 `MAR_MESH_EDGE_BASE_DOMAIN`、連接埠和 WireGuard 等自訂參數，升級後逐項核對。

## 部署疑難排解

```bash
systemctl status edge --no-pager
journalctl -u edge -n 100 --no-pager
tail -n 100 /var/log/edge.log
```

使用預設下載來源時，Standalone 需要能存取 GitHub Actions artifact，Cloud 需要能存取 GitHub Release；私有儲存庫可能需要目標伺服器環境中的 `MAR_MESH_GITHUB_TOKEN` 或 `GITHUB_TOKEN`。缺少 `jq`、`unzip`、`curl` 或 `sha256sum`，以及企業網路代理或 GitHub 存取限制，都可能導致下載失敗。此時可改用經過審核的本機二進位檔或明確下載位址。

其他常見原因包括連接埠被佔用、公網位址無法解析或防火牆未放行。執行期問題見[運作與配對：運作故障排除](./management.md#運作故障排除)，高頻問題見[常見問題](./faq.md)。
