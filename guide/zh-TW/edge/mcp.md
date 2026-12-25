# MarMesh MCP

> MarMesh MCP 是部署助手，可協助 Agent 部署 **MarMesh Edge Server**。安裝參數、下載來源和啟動參數統一見[部署與參數](./deploy.md)。

## 安全邊界

::: warning 安全提示
- MCP 不會主動登入目標伺服器，也不會自行持有 SSH 工作階段；實際部署由 Agent 的終端能力或使用者本人完成。
- 請勿將 SSH 密碼、SSH 私鑰、GitHub Token、Edge 私鑰、憑證私鑰或 Pairing Token 傳送給 MCP。
- 安裝前請審核 Agent 產生的安裝指令碼、連接埠和網域。
- MCP 不會自動修改防火牆。系統防火牆和雲端安全群組需要依實際連接埠另行放行。
- 如需讓 Agent 分析日誌，請只提供去識別化的錯誤摘要，不要上傳完整正式環境日誌。
:::

## 連接到 Agent

| 項目 | 值 |
| --- | --- |
| MCP URL | `https://api.tunnel6.com/mcp` |
| Server 名稱 | `marmesh-edge-mcp` |
| 協定 | `2026-07-28` |
| 傳輸 | 無狀態 Streamable HTTP，僅 `POST /mcp` |
| 認證 | 目前無需 API Key |

在 Agent 的 MCP 設定中新增：

```json
{
  "mcpServers": {
    "marmesh-edge": {
      "type": "http",
      "url": "https://api.tunnel6.com/mcp",
      "protocolVersion": "2026-07-28"
    }
  }
}
```
> *或者直接將本頁網址傳送給你的 Agent。*

不同 Agent 的設定欄位可能略有差異。關鍵是：

- 傳輸類型選擇 HTTP 或 Streamable HTTP。
- URL 使用 `https://api.tunnel6.com/mcp`。
- 用戶端必須支援無狀態 MCP `2026-07-28`，不要使用舊式 `initialize` 工作階段。

儲存設定後重新啟動或重新載入 Agent，確認工具清單中出現 `edge_` 開頭的 MarMesh Edge 工具。

## 直接發給 Agent 的提示詞

複製以下提示詞並依實際情況填寫：

```text
請使用已設定的 MarMesh Edge MCP，協助我部署 MarMesh Edge Server。

目標伺服器：<IP 或主機名稱>
版本：Standalone 或 Cloud
公網位址：<公網 IP 或 DNS>
HTTP 代理網域：<選填，不填則不啟用網域代理>
其他部署參數：<選填，不填則使用預設值>

Standalone 和 Cloud 的部署行為與參數相同。請先核對部署參數、連接埠佔用和防火牆要求，將結果交給我確認。
確認後產生安裝指令碼，由我審核；如果你有目標伺服器的終端權限，可以在確認後執行，否則將指令碼和命令交給我。
不要向 MCP 傳送 SSH 密碼、私鑰、GitHub Token、Edge 私鑰、憑證私鑰或 Pairing Token。

部署完成後請驗證：
1. edge version 中的 Product、Edition 和 Version
2. edge.service 是否為 active 且 enabled
3. Tunnel Address 和實際監聽連接埠
4. 如啟用 HTTP 代理或 WireGuard，對應入口是否可用

如果部署的是 Standalone，請說明伺服器端配對操作。
如果部署的是 Cloud，不要產生伺服器端配對命令，請告訴我使用 MarMesh 用戶端或 https://dash.tunnel6.com 管理。
```

更短的版本：

```text
使用 MarMesh Edge MCP 部署一台 <Standalone/Cloud> Edge Server。
目標主機：<IP>
公網位址：<IP/DNS>
先檢查參數和連接埠，確認後產生安裝指令碼並讓我審核。
部署後驗證 edge.service、Edition、Tunnel Address 和監聽連接埠；不要接收任何金鑰或 Pairing Token。
Standalone 最後說明 edge pair 配對；Cloud 引導我使用 MarMesh 用戶端或 https://dash.tunnel6.com。
```

## Standalone 與 Cloud 的差異

| 項目 | MarMesh Standalone Edge Server | MarMesh Cloud Edge Server |
| --- | --- | --- |
| 定位 | 單機私有化部署，無集中協調服務 | 集中協同版，tunnel6.com 提供帳號系統與跨裝置同步 |
| MCP 是否支援部署 | 支援 | 支援 |
| 部署行為與參數 | 相同 | 相同 |
| 預設二進位檔來源 | 與 Cloud 不同，見[部署與參數](./deploy.md) | 與 Standalone 不同，見[部署與參數](./deploy.md) |
| 伺服器端配對 | 支援產生 `edge pair` 命令 | 不支援，使用 MarMesh 用戶端或 [dash.tunnel6.com](https://dash.tunnel6.com) |
| 日常管理 | 使用者伺服器上的 Edge CLI | MarMesh 用戶端或 [dash.tunnel6.com](https://dash.tunnel6.com) |

兩個版本都是私有化部署。tunnel6.com 不託管 Edge，也無權存取使用者部署的伺服器或應用程式資料；Cloud 版本僅由 Edge 回報協調與執行狀態資料，tunnel6.com 提供帳號同步與必要的流量轉發。

MCP 的伺服器端配對工具 `edge_pair_server` 只支援 Standalone。呼叫前應提供 `edge version` 輸出、systemd 服務描述或使用者明確確認的版本；工具會優先讀取 `Edition:`，讀不到時再使用服務描述。Standalone 會回傳 `edge pair generate` 命令，具體操作見[運作與配對](./management.md#配對)。Cloud 會回傳 `supported: false` 並提供 MarMesh 用戶端與 `https://dash.tunnel6.com` 指引；這是預期行為，不代表 MCP 不支援部署 Cloud。

## 常見問題

### Agent 看不到 Edge 工具

確認設定的是 HTTP/Streamable HTTP 傳輸、URL 為 `https://api.tunnel6.com/mcp`，並支援協定 `2026-07-28`。修改設定後重新啟動 Agent。

### 連線後出現 `initialize` 錯誤

此 MCP 是無狀態服務，不支援舊式 `initialize` 工作階段。請升級用戶端，或改用支援無狀態 Streamable HTTP MCP 的 Agent。

### 為什麼 Cloud 回傳 `supported: false`

Cloud 不使用 Standalone 的伺服器端配對流程。請透過 MarMesh 用戶端或 [dash.tunnel6.com](https://dash.tunnel6.com) 管理帳號、裝置和跨裝置同步。
