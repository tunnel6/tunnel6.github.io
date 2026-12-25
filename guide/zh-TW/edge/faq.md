# 常見問題

## Standalone 和 Cloud 應該選哪個？

需要無集中協調服務的單機私有化部署和手動配對，選擇 **MarMesh Standalone Edge Server**；需要 tunnel6.com 帳號系統、跨裝置同步以及 MarMesh 用戶端或控制台管理，選擇 **MarMesh Cloud Edge Server**。兩個版本都是私有化部署，完整比較見[版本說明](./index.md#兩個版本)。

## 從哪裡下載二進位檔？

Standalone 和 Cloud 使用同一個安裝器，預設二進位檔來源不同。下載位址、安裝命令和參數見[部署與參數](./deploy.md)。

## `edge version` 的版本號一樣，是同一個版本嗎？

不一定。兩個版本可以使用相同的版本號和協定版本，不能只看 `Version:`。請查看 `Edition: standalone|cloud`，舊版本可讀取 `edge.service` 的服務描述。詳見[判斷 Standalone 還是 Cloud](./management.md#判斷-standalone-還是-cloud)。

## 為什麼 Cloud 不能產生伺服器端配對命令？

Cloud 的帳號、配對和跨裝置同步由 tunnel6.com 帳號系統負責，請使用 MarMesh 用戶端或 [dash.tunnel6.com](https://dash.tunnel6.com) 管理。MCP 回傳 `supported: false` 屬於預期行為。

## 為什麼執行 `edge pair generate` 沒有 Pairing Token？

只有 MarMesh Standalone Edge Server 支援伺服器端配對，並且 `edge.service` 必須正在執行。請依序檢查：

```bash
sudo /usr/local/bin/edge version
systemctl is-active edge
```

配對操作和 Pairing Token 有效期限見[運作與配對](./management.md#配對)。

## 服務顯示 active，但用戶端無法連線怎麼辦？

依[運作故障排除](./management.md#運作故障排除)檢查服務狀態、日誌和監聽連接埠，並確認[預設連接埠與防火牆](./deploy.md#預設連接埠與防火牆)已依實際設定放行。

## 連接埠被佔用怎麼辦？

先用 `ss -H -lntu` 找到佔用處理程序，再停止衝突服務或調整 Edge 連接埠。詳見[設定參考：連接埠衝突](./config-reference.md#連接埠衝突)。

## 兩個版本可以裝在同一台機器上嗎？

不可以。兩個版本都使用 `edge.service`、`/usr/local/bin/edge` 和 `/var/lib/edge`。切換版本前先停止服務、備份設定和資料，並完整移除舊版本。

## 如何升級？

兩個版本都重新執行最新 `install-edge.sh`，並傳入相同版本及需要保留的部署參數。詳見[部署與參數：升級](./deploy.md#升級)。

## MCP 會自動登入伺服器並安裝嗎？

不會。MCP 負責提供部署參數、產生安裝指令碼和驗證結果；實際執行由具備終端權限的 Agent 經使用者確認後完成，或由使用者在目標伺服器上執行。詳見 [MCP 安全邊界](./mcp.md#安全邊界)。
