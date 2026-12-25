---
title: MarMesh Edge Server
description: MarMesh Edge Server 的功能、Standalone 與 Cloud 版本差異，以及私有化部署的隱私邊界
---

# MarMesh Edge Server

> **MarMesh Edge Server**（簡稱 **Edge**）是部署在使用者自有伺服器上的私有化入口與中繼服務，為 HTTP、HTTPS、TCP、UDP 和 WireGuard 流量提供公網接入。

Edge 執行於你控制的 Linux 伺服器上。tunnel6.com 不託管 Edge，也無權存取或管理你部署的伺服器。

## Edge 的功能

```text
訪客 → MarMesh Edge Server（公網入口） → 已認證連線 → 內網服務
```

Edge 負責：

- 提供 HTTP/HTTPS、TCP、UDP 和 WireGuard 公網入口。
- 依 Tunnel 或網路規則轉發流量。
- 使用 mTLS 建立用戶端、對端與 Edge 之間的信任關係。
- 向用戶端和管理入口提供執行狀態、Tunnel 狀態與配對所需資訊。
- 在 Cloud 版本中向 tunnel6 回報協調與執行狀態資料，並由 tunnel6.com 轉發必要流量。

## 兩個版本

MarMesh Edge Server 有兩個發行版本。兩者都是**私有化部署**，安裝方式、部署參數、啟動參數、路徑、預設連接埠、設定格式和 `edge.service` 相同，差別在協調方式、管理入口和預設二進位檔來源。

| 項目 | MarMesh Standalone Edge Server | MarMesh Cloud Edge Server |
| --- | --- | --- |
| 定位 | 單機版 | 集中協同版 |
| 協調方式 | 單機部署，無集中協調服務 | 由 tunnel6.com 提供集中協同能力 |
| 帳號與同步 | 不依賴平台帳號，手動與其他端配對 | tunnel6.com 提供完整帳號系統與跨裝置資料同步 |
| 配對與管理 | 在伺服器上使用 `edge pair` 手動配對 | 使用 MarMesh 用戶端或 [dash.tunnel6.com](https://dash.tunnel6.com) 管理，不支援伺服器端 `edge pair generate` |
| 預設二進位檔來源 | `tunnel6/edge` GitHub Actions 中最新、未過期且架構相符的建置產物 | [tunnel6/edge GitHub Release](https://github.com/tunnel6/edge/releases) 的最新版本 |
| 適合情境 | 希望完全自主管理、無集中協調依賴，並接受手動配對 | 希望使用統一帳號、跨裝置同步和集中管理入口 |

::: tip Cloud 不是託管版
**MarMesh Cloud Edge Server** 中的「Cloud」指集中協同和帳號能力，不表示 Edge 由 tunnel6.com 託管。伺服器仍由使用者購買、部署和維護。
:::

### 兩個版本的共同點

- 使用同一個 `install-edge.sh`，透過 `MAR_MESH_EDITION=standalone|cloud` 選擇版本。
- 使用相同的部署參數、啟動參數、驗證命令和升級方式。
- 安裝到 `/usr/local/bin/edge`，設定位於 `/etc/edge/config.yaml`，資料位於 `/var/lib/edge`。
- 使用同一個 `edge.service`，因此兩個版本不能同時安裝在同一台伺服器上。
- 使用相同的預設部署連接埠，詳見[部署與參數：預設連接埠與防火牆](./deploy.md#預設連接埠與防火牆)。

## 判斷已安裝版本

不要只比較 `Version:`。Standalone 和 Cloud 可以使用相同的版本號和協定版本，應先查看 `Edition:`：

```bash
sudo /usr/local/bin/edge version
```

新版本會輸出 `Edition: standalone` 或 `Edition: cloud`。如果無法使用二進位檔，或安裝的是尚未包含 `Edition:` 的舊版本，再讀取服務描述：

```bash
systemctl show edge.service --property=Description --value
```

完整判斷方法見[運作與配對](./management.md#判斷-standalone-還是-cloud)。

## 私有化部署與安全邊界

- Standalone 和 Cloud 都執行於使用者控制的伺服器上。
- tunnel6.com 不託管、不接管使用者部署的 Edge，控制平台無權登入伺服器或讀取使用者應用程式資料。
- Cloud 版本僅由 Edge 主動向 tunnel6 回報協調與執行狀態資料，並由 tunnel6.com 提供帳號同步和必要的流量轉發。
- 帳號同步、跨裝置管理和流量轉發不等於擁有伺服器管理員權限。
- SSH 憑證、Edge 私鑰、憑證私鑰和 Pairing Token 不應傳送給 MCP、控制台或公開日誌。

## 如何選擇

- 選擇 **MarMesh Standalone Edge Server**：不需要集中協調服務，希望由自己在伺服器上完成每一次配對。
- 選擇 **MarMesh Cloud Edge Server**：希望使用 tunnel6.com 帳號系統、跨裝置同步，並透過 MarMesh 用戶端或統一控制台管理。

## 文件入口

| 文件 | 內容 |
| --- | --- |
| [部署與參數](./deploy.md) | 兩個版本的安裝、環境變數、啟動參數、預設連接埠、驗證、升級和部署疑難排解 |
| [MCP 部署助手](./mcp.md) | 將 Edge MCP 設定到 Agent，並直接發起部署 |
| [運作與配對](./management.md) | 服務狀態、版本判斷、Standalone 配對、Cloud 管理入口和執行疑難排解 |
| [設定參考](./config-reference.md) | 常用 `config.yaml` 設定項、載入順序和連接埠衝突 |
| [WireGuard](./wireguard.md) | Edge 端 WireGuard 中繼設定 |
| [CLI 參考](./cli-reference.md) | 常用 Edge CLI 命令 |
| [常見問題](./faq.md) | 部署、版本識別與管理中的高頻問題 |
