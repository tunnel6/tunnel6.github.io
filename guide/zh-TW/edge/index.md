---
title: Edge 節點
description: Edge 是什麼、負責什麼，以及 Edge 相關檔案的閱讀順序
---

# Edge 節點

> Edge 就是 MarMesh 裡那臺跑在公網上的中轉伺服器。本頁說明它負責什麼，並給出 Edge 各篇檔案的閱讀順序。

---


## 檔案目錄


| 檔案 | 講什麼 | 什麼時候看 |
|------|--------|-----------|
| [Edge 伺服器管理](management.md) | 概念、元件結構、啟動流程、日常管理、域名與健康檢查 | 第一次接觸 Edge |
| [部署 Edge 伺服器](deploy.md) | 客戶端生成部署指令碼、手動部署與驗證 | 要在一臺新伺服器上跑 Edge |
| [WireGuard 配置](wireguard.md) | 啟用 WireGuard 組網、轉發依賴與核心要求 | 拿 Edge 當中轉節點組虛擬區域網 |
| [配置引數參考](config-reference.md) | `config.yaml` 全部配置項及預設值 | 需要改 Edge 的預設行為 |
| [啟動引數參考](startup-params.md) | `edge server start` 的命令列引數 | 寫啟動指令碼、systemd unit |
| [CLI 命令參考](cli-reference.md) | 命令列工具完整手冊 | 日常運維、批次操作 |
| [Edge 市場與共享](market.md) | 訂閱與共享 Edge | 使用別人共享的節點 |
| [常見問題](faq.md) | 部署和執行中的報錯與排查思路 | 出問題的時候 |

::: tip 只想快速跑起來
直接看 [部署 Edge 伺服器](deploy.md)：客戶端生成的部署指令碼已經帶好註冊金鑰，複製到有公網 IP 的機器上執行即可。
:::

---

## 什麼是 Edge

您的 NAS、資料庫、本地開發服務都躲在內網裡，公網訪問不到。Edge 補的就是這一環：它部署在一臺有公網地址的機器上，與您本地的 MarMesh 客戶端之間保持一條經過 mTLS 雙向認證的長連線。外部訪問先到達 Edge，再順著這條連線交給內網服務 —— 您不用給內網機器開埠，也不用去路由器上做埠轉發。

```
沒有 Edge：  訪問者 ✗ —— 路由器沒有做埠對映，請求進不來
有 Edge：    訪問者 → Edge（公網入口） → 已認證的連線 → 內網服務
```

## Edge 負責什麼

| 職責 | 說明 |
|------|------|
| **對外入口** | 監聽 HTTP/HTTPS、TCP、UDP、WireGuard 等協議埠，接收外部訪問 |
| **流量轉發** | 按域名或埠把請求路由到對應的隧道，回程流量走同一條連線返回 |
| **身份與加密** | 與 Captain 控制面、客戶端之間全程雙向認證，信任基於身份而不是網路位置 |
| **域名分配** | 隧道自動獲得系統分配的域名（如 `abc123.edge.myroxy.dev`），也可以繫結您自己的域名 |
| **狀態上報** | 上報線上狀態、隧道列表和流量統計，控制台據此做健康檢查 |

## Edge 從哪來

| 來源 | 說明 | 適合 |
|------|------|------|
| **官方節點** | MarMesh 提供的多地域節點，註冊賬號後即可就近接入 | 大多數個人和團隊場景 |
| **自建 Edge** | 部署在您自己的 VPS 上，獨佔頻寬、埠和證書 | 生產環境、要求出口可控 |
| **共享 Edge** | 訂閱您自己其他裝置或他人共享出來的 Edge | 測試、臨時使用 |

自建和共享都在客戶端的 **Edges** 頁面裡管理，具體步驟見 [部署 Edge 伺服器](deploy.md) 與 [Edge 市場與共享](market.md)。


---

## 相關檔案

- [MarMesh 是什麼](../what-is-yat.md) — Edge 在整個平臺中的位置
- [隧道管理](../tunnel-management.md) — 隧道如何繫結到 Edge
- [WireGuard 組網](../wireguard-networking.md) — 客戶端側的組網用法
- [傳輸模式與協議](../transport-modes.md) — HTTP / TCP / UDP / WireGuard 的差別
- [自定義域名](../custom-domains.md) — 給 Edge 或隧道繫結自己的域名

---

*MarMesh Team - 讓內網穿透更簡單*
