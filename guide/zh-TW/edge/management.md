# 運作與配對

> 管理 MarMesh Edge Server 的服務狀態、版本識別、配對和日常運作。安裝、參數和升級見[部署與參數](./deploy.md)。

## 服務與常用路徑

| 項目 | 路徑或名稱 |
| --- | --- |
| 二進位檔 | `/usr/local/bin/edge` |
| 設定 | `/etc/edge/config.yaml` |
| 資料目錄 | `/var/lib/edge` |
| PID 檔案 | `/var/lib/edge/RUNNING` |
| IPC Socket | `/var/lib/edge/.edge.sock` |
| 日誌 | `/var/log/edge.log` |
| systemd 服務 | `edge.service` |
| systemd 單元 | `/etc/systemd/system/edge.service` |

Standalone 和 Cloud 都使用 `edge.service`，因此不能在同一台主機上並存。

## 查看狀態

```bash
systemctl status edge --no-pager
systemctl is-active edge
systemctl is-enabled edge
sudo /usr/local/bin/edge server status --config /etc/edge/config.yaml
```

查看日誌：

```bash
journalctl -u edge -f
tail -f /var/log/edge.log
```

重新啟動或重新載入服務：

```bash
sudo systemctl restart edge
sudo systemctl daemon-reload
```

`daemon-reload` 只在修改過 systemd 單元檔案後需要執行。

## 判斷 Standalone 還是 Cloud

不要只比較 `Version:`。Standalone 和 Cloud 可以使用相同的版本號，先執行：

```bash
sudo /usr/local/bin/edge version
```

Standalone 輸出 `Edition: standalone`，Cloud 輸出 `Edition: cloud`：

```text
Product: MarMesh Edge Server
Edition: standalone
Version: 1.5.0
Build:   -
Commit:  -
Runtime:  go1.27.0
```

如果舊版本沒有 `Edition:`，或無法使用二進位檔，再讀取服務描述：

```bash
systemctl show edge.service --property=Description --value
```

- `MarMesh Standalone Edge Server` 對應 Standalone。
- `MarMesh Cloud Edge Server` 對應 Cloud。

MCP 的 `edge_pair_server` 使用相同的偵測順序：優先讀取 `Edition:`，無法讀取時再使用服務描述。

## 配對

### MarMesh Standalone Edge Server

Standalone 需要手動配對。服務啟動後，在伺服器上產生一次性 Pairing Token：

```bash
sudo /usr/local/bin/edge pair generate \
  --owner \
  --config /etc/edge/config.yaml
```

配對一般裝置時去掉 `--owner`：

```bash
sudo /usr/local/bin/edge pair generate \
  --config /etc/edge/config.yaml
```

需要 QR Code 時追加 `--qr`。輸出內容包括：

- Edge ID
- Tunnel Address
- 一次性 Pairing Token
- 憑證角色

Pairing Token 有效期限為 1 小時且只能使用一次。只將它展示給實際配對的使用者，不要傳送給 MCP、寫入工單或公開日誌。

查看本機配對狀態：

```bash
sudo /usr/local/bin/edge pair status --config /etc/edge/config.yaml
```

### MarMesh Cloud Edge Server

Cloud 是集中協同版，不支援伺服器端 `edge pair generate`。請使用 MarMesh 用戶端或 [dash.tunnel6.com](https://dash.tunnel6.com) 管理伺服器。帳號、配對和跨裝置同步由 tunnel6.com 的帳號系統負責。

如果 MCP 回傳 `supported: false` 並提供 `https://dash.tunnel6.com`，這是 Cloud 版本的預期行為。

## 上線與離線

```bash
sudo /usr/local/bin/edge server online --config /etc/edge/config.yaml
sudo /usr/local/bin/edge server offline --config /etc/edge/config.yaml
```

這兩個命令用於恢復或暫停本機通道服務，不會啟動或停止 `edge.service`。

## 升級

升級步驟、參數保留和設定備份統一見[部署與參數：升級](./deploy.md#升級)。

## 運作故障排除

| 現象 | 先檢查 |
| --- | --- |
| 服務無法啟動 | `systemctl status edge --no-pager`、`journalctl -u edge -n 100 --no-pager`、`/var/log/edge.log` |
| 服務為 active，但用戶端無法連線 | `ss -H -lntu`、`edge server status`，以及 Tunnel 和代理連接埠是否已在防火牆及雲端安全群組放行 |
| 狀態顯示未執行 | 確認 `edge.service` 為 active，並檢查 `/var/log/edge.log` |
| 無法產生 Pairing Token | 確認是 Standalone，且 `edge.service` 正在執行 |
| Cloud 配對命令被拒絕 | Cloud 不支援伺服器端配對，改用 MarMesh 用戶端或 dash.tunnel6.com |
| 修改設定沒有生效 | 重新啟動 `edge.service`，並確認修改的是實際載入的 `--config` 檔案 |
| 主機上曾安裝另一個版本 | 兩個版本都佔用 `edge.service`，先完整備份並移除舊版本 |

部署階段的問題見[部署與參數：部署疑難排解](./deploy.md#部署疑難排解)，更多問題見[常見問題](./faq.md)。
