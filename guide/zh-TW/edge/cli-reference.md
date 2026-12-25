# CLI 參考

> MarMesh Edge Server 的常用命令列操作。所有命令都使用同一個 `edge` 二進位檔。

## 基本用法

```bash
edge <command> [subcommand] [flags]
```

常用全域參數：

| 參數 | 說明 |
| --- | --- |
| `--config`, `-c` | 指定 `config.yaml`。 |
| `--data` | 覆寫資料目錄。 |
| `--log-level` | `debug`、`info`、`warn` 或 `error`。 |
| `--help` | 查看命令說明。 |

正式環境路徑通常需要 `sudo`。

## 版本

```bash
edge version
```

Standalone 輸出包含：

```text
Product: MarMesh Edge Server
Edition: standalone
Version: 1.5.0
Build:   -
Commit:  -
Runtime:  go1.27.0
```

不要只比較 `Version:`。需要判斷版本時使用 `Edition:` 或：

```bash
systemctl show edge.service --property=Description --value
```

## 服務管理

```bash
edge server start --config /etc/edge/config.yaml
edge server stop
edge server restart --config /etc/edge/config.yaml
edge server status --config /etc/edge/config.yaml
edge server online --config /etc/edge/config.yaml
edge server offline --config /etc/edge/config.yaml
```

- `start` 在前景執行；正式環境通常由 `edge.service` 管理。
- `stop` 和 `restart` 作用於本機處理程序。
- `online` / `offline` 恢復或暫停本機通道服務，不會啟動或停止 `edge.service`。
- 需要背景常駐模式時可使用 `edge server start --daemon`，但建議使用 systemd。

完整的啟動覆寫參數見[部署與參數：啟動參數](./deploy.md#啟動參數)。

日常服務操作：

```bash
sudo systemctl status edge --no-pager
sudo systemctl restart edge
journalctl -u edge -f
```

## 配對

```bash
edge pair generate --owner --config /etc/edge/config.yaml
edge pair generate --config /etc/edge/config.yaml
edge pair generate --qr --config /etc/edge/config.yaml
edge pair status --config /etc/edge/config.yaml
```

- `--owner`：授予管理權限。
- 不加 `--owner`：產生一般裝置配對命令。
- `--qr`：同時顯示 QR Code。
- Pairing Token 有效期為 1 小時且只能使用一次。
- `edge.service` 必須正在執行。
- Cloud 版本不支援伺服器端配對命令，請使用 MarMesh 用戶端或 [dash.tunnel6.com](https://dash.tunnel6.com)。

## Tunnel 與通道

```bash
edge tunnel list --all
edge tunnel info <tunnel-id>
edge tunnel remove <tunnel-id>
edge tunnel clean --days 7

edge channel list --all
edge channel info <channel-id>
```

`tunnel remove` 是軟刪除；`tunnel clean` 會永久清理超過指定天數的已刪除 Tunnel。執行清理前請先確認範圍。

## WireGuard 網路

```bash
edge networks list
edge networks info <network-id>
edge networks members <network-id>
edge networks remove <network-id>
edge networks rate-limit <network-id> query
edge networks rate-limit <network-id> query <peer-ip>
edge networks rate-limit <network-id> set <peer-ip> 125000
edge networks rate-limit <network-id> set <peer-ip> 125000 500000
edge networks rate-limit <network-id> remove <peer-ip>
```

限速值單位為 bytes/sec。以上範例分別表示約 1 Mbps 的保證速率，以及 1 Mbps 保證、4 Mbps 峰值。

## 憑證遷移

`edge cert migrate` 會輪替本機 CA，所有用戶端都必須重新配對。只有在明確理解影響並完成備份後才能執行：

```bash
edge cert migrate --acknowledge-repairing
```

執行前請先停止 Edge：

```bash
sudo systemctl stop edge
sudo edge cert migrate --acknowledge-repairing
sudo systemctl start edge
```

## 疑難排解

```bash
edge --help
edge server --help
edge server start --help
edge pair --help
edge networks --help
edge networks rate-limit --help
```

啟動參數見[部署與參數](./deploy.md#啟動參數)，設定項見[設定參考](./config-reference.md)，服務狀態和配對見[運作與配對](./management.md)。
