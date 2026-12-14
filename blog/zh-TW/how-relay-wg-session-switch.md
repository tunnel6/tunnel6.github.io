---
title: WireGuard relay 轉發之三：不解封裝的工作階段交換器
date: 2026-12-15
author: MarMesh Team
description: 一種不解封裝的 WireGuard relay 實作：用 mac1 反查握手目標、receiver_index 查工作階段回程，中繼只轉發密文，不終結隧道。
excerpt: 中繼不解封裝也能轉發：mac1 決定握手發給誰，receiver_index 決定封包回給誰，交換器只讀訊息標頭。成員之間的流量保持端對端加密。
tags:
  - WireGuard
  - Relay
  - 工作階段交換器
  - 跨站點組網
publish: true
layout: doc
sidebar: true
aside: false
pageClass: blog-post
---

[之一](./how-relay-wg-kernel-forward.md)與[之二](./how-relay-wg-ebpf-forward.md)裡的兩類中繼都基於同一個前提：中繼**解封裝**——終結 WireGuard 隧道，解密後依內層目的位址做 L3 轉發，再重新加密送出。這意味著中繼能看到內層明文，需要位在可信任的位置；對自行架設、自行託管的中繼，節點就在部署者自己手上，這個信任前提是可控的。

本文描述的是另一種中繼資料平面方案：中繼不解封裝。它不終結任何 WireGuard 隧道、不解密、不建立 WG 介面、不寫路由表和 nftables，只讀取封包標頭裡的兩個欄位——`mac1` 與 `receiver_index`——把密文從一個成員**原封不動**地交給另一個成員：

```
成員 A                                  中繼節點（自行架設 / 自行託管）            成員 B
密文：A 用 B 的靜態公鑰產生 mac1
  │ UDP 58021
  ├─────────────→  交換器：mac1 反查目標 = B  ───────────────────────────→  B
  │                查表後原封不動寫出，不解密、不改寫
  └←────────────  交換器：receiver_index 查工作階段 = A  ←─────────────────  回包
```

`mac1` 只出現在握手訊息裡，是以接收方靜態公鑰衍生的金鑰對訊息前綴計算的 keyed BLAKE2s-128；`receiver_index` 是收方在本機選擇的工作階段索引，出現在回應、cookie 和資料訊息裡。mac1 回答「這個握手要發給誰」，receiver_index 回答「這個封包該回給誰」；NAT 只要求回包從送出時的同一個埠出去，這兩個欄位剛好補上它需要的資訊。

範圍先說清楚：本文只描述中繼資料平面本身，不綁定特定控制平面、用戶端或部署方式——控制平面如何下發成員、如何決定直連還是中繼，都不影響這套轉發邏輯；它只要求用戶端滿足第 3 節的幾條設定約定。

閱讀本文需要知道 WireGuard 的 peer、AllowedIPs 和握手的大致流程，不需要讀過前兩篇的實作細節。

## 一、交換器需要辨識的四種訊息

WireGuard 的訊息類型由前 4 個位元組（小端序）給出；交換器只處理握手與資料四種，其餘一律丟棄（`unknown_type`）：

| 類型 | 名稱 | 長度 | 關鍵欄位偏移（位元組） |
|---|---|---|---|
| 1 | Handshake Initiation | 148 | `sender_index`[4:8]、`mac1`[116:132] |
| 2 | Handshake Response | 92 | `sender_index`[4:8]、`receiver_index`[8:12]、`mac1`[60:76] |
| 3 | Cookie Reply | 80 | `receiver_index`[4:8]、`mac1`[64:80] |
| 4 | Transport Data | ≥32 | `receiver_index`[4:8] |

每一類的處理，等價虛擬碼（真實實作是一個依類型分支的 switch，全程由一把交換鎖保護）：

```text
onPacket(src, b):
  case 1 握手發起:
    封包的 index 屬於本機觀察裝置，或 mac1 指向中繼自己的公鑰 → 交給觀察裝置
    dst := 依 mac1 反查（先查來源位址提示，未命中再逐一成員試算）
    dst == nil                    → drop("unknown_destination")
    dst 還沒有已知端點            → drop("destination_without_endpoint")
    pending[sender_index] = {from: src, to: dst}
    sessions[sender_index] = {owner: 發起方, peer: dst}
    send(dst.endpoint, b)

  case 2 握手回應:
    init := pending[receiver_index]
    init == nil                   → drop("unknown_index")
    寫入兩筆工作階段：sender_index 歸回應方，receiver_index 歸發起方（鍵的持有者就是 owner）
    刪除 pending；send(init.fromAddr, b)

  case 3 cookie 回應 / case 4 資料:
    receiver_index 屬於本機觀察裝置 → 交給觀察裝置
    sess := sessions[receiver_index]
    sess == nil                   → drop("unknown_index")
    send(sess.owner.endpoint, b)
```

三張表加上一份快取，構成交換器的全部狀態：

| 表 | 鍵 | 值 | 存續時間 |
|---|---|---|---|
| `pending` | 發起方的 `sender_index` | 來源端點、目標成員 | 30s（握手每 5s 重試） |
| `sessions` | 任一方的 `sender_index` | 擁有者、對端、最近活動時間 | 180s（`REJECT_AFTER_TIME`） |
| `localIndexes` | 觀察裝置的 index | — | 隨觀察裝置工作階段終結 |
| `hints` | 來源位址 | 上次 mac1 反查的結果 | 每次成功重新整理；超過成員數 4 倍時清空重建 |

### 1.1 握手目標：mac1 反查

WireGuard 的 mac1 是接收方公鑰的函式：金鑰 = `BLAKE2s-256("mac1----" ‖ 接收方公鑰)`，mac1 = 以該金鑰對訊息前 116 個位元組計算 keyed BLAKE2s-128，取 16 個位元組。既然 mac1 由目標成員的公鑰決定，交換器就可以反向試算：對每個成員預先計算金鑰，算出訊息前 116 個位元組的 mac1 再與目標比對，命中者就是這次握手的目標。

成本（Apple M1 實測）：

- 每個成員試算一次約需數百奈秒；1024 名成員整表掃描最壞 232 µs/封包；
- 交換器依來源位址快取上次命中結果，同一來源的重傳／重新協商只需試算一次：457 ns/封包；
- 只有「新來源位址的第一個握手」會走整表掃描，而握手本身頻率很低（約每對 peer 每 120s 一次）。

mac1 只用於**選路**，不是認證。偽造 mac1 的攻擊者只能把垃圾封包投給某個成員，目標成員的 WireGuard 會因認證失敗而丟棄；交換器再對成員進行速率限制，把這類流量壓下來。

### 1.2 回程目標：receiver_index 查工作階段表

資料與 cookie 訊息不攜帶 mac1，只有一個 `receiver_index`——它是**收方**在本機選擇的工作階段索引。交換器在握手回應送達時記下兩筆記錄：

- 回應訊息的 `sender_index` 歸回應方：`sessions[sender_index] = {owner: 回應方, peer: 發起方}`
- 回應訊息的 `receiver_index` 歸發起方：`sessions[receiver_index] = {owner: 發起方, peer: 回應方}`

之後每個封包都依 `receiver_index` 找到收方並寫出。發起方在握手發起時也會先寫入一筆 `sessions`，讓 cookie 回應這類「不等回應」的訊息能立刻被尋址。

一個自然的推論：**工作階段數依無序對成長。** 一對 peer 只需要一次握手、一組 keypair，兩個方向各持有自己的 index；N 名成員最多是 N(N-1)/2 對、N(N-1) 個 index，比依「有序對」估算少一半。表格項目逾時後，後續 transport 會變成 `unknown_index` 而被丟棄，用戶端重新握手即可自行恢復。

### 1.3 交叉握手：仲裁，而不是修補

一對 peer 在同一個時間窗內互相發起握手時，WireGuard 會在兩端各自建立一組 keypair；最後輪替的一方勝出，輸的一方會繼續用對方已丟棄的金鑰加密，這個方向會持續丟包，直到下一次 rekey（`REKEY_AFTER_TIME` = 120s）。實測最快 5.2s 恢復（碰上 5s 握手重傳），也有超過 14s 未恢復的個案；同樣的腳本不經交換器直連也能重現，說明這是協定行為，不是交換器的缺陷。

但中繼放大了這個機率：它讓每個成員都可直接觸及，雙方同時發起的機會遠多於位於 NAT 後方的直連情境。交換器對此進行**仲裁**：當反方向已有未回應的發起時，較晚到達的那個不予轉發，單獨列入 `Arbitrated` 計數，不混入 `Dropped`。

三個約束確保仲裁不會變成新的問題：

- 視窗只有 3s，只攔下真正的「同時發起」，不與正常重傳糾纏；
- 每個 pending 只行使一次否決權（`vetoed` 標記會由同 index 的重傳繼承），一方持續重試也不會把另一方永久餓死；
- 先到先得，而不是依公鑰位元組順序選出一個固定的發起方——落後的一方可能先送出封包，依公鑰選擇照樣會交叉，而所有訊息都會經過同一把交換鎖，先到先得自然具決定性。

代價是：單向業務碰上對方剛發起的握手時，最多多等一個 RTT，由用戶端 5s 的重傳兜底。並行測試案例因此從「偶發的秒級卡頓」變成毫秒級全數送達。

### 1.4 端點只來自觀察通道

UDP 來源位址只有「能送出封包」這個強度，任何人都能偽造。如果交換器用 transport 訊息的來源位址更新成員端點，一個偽造訊息就能把工作階段導向攻擊者。所以規則是：**端點的唯一權威是觀察通道（以及外部持久化的 endpoint）**，資料封包的來源位址一律不予採信。

這也解釋了為什麼成員可以一開始沒有端點：註冊成員時允許端點為空（這類成員仍能透過 mac1 被解析，供對方主動建立連線），要轉發時則以 `destination_without_endpoint` 丟棄；直到觀察通道第一次回報它的真實位址。首次握手會觸發一次 200ms 的延遲重新讀取，把「新成員上線」到「可被其他成員尋址」的延遲從 5s 輪詢壓低到百毫秒等級。

## 二、觀察通道：不解封裝，但要知道誰在線上

資料平面完全不解密之後，還有一個問題要回答：誰在線上、在哪裡、上次握手距今多久。這由**觀察通道**負責：每個網路一個使用者空間 `wireguard-go` 裝置，只終結「發給中繼自己」的握手和 keepalive。

```
成員 ── 發給中繼的握手 / keepalive ──→ 觀察裝置
                                        │ 自訂 conn.Bind：封包由交換器饋入（保留真實來源端點）
                                        │ 自訂 no-op tun.Device：Read 永遠阻塞，Write 丟棄並計數
                                        └─ UAPI 匯出：成員 endpoint、最後一次握手時間
```

四個細節：

- **裝置不建立核心物件。** `conn.Bind` 不監聽（埠由交換器掌控），`tun.Device` 不需要 IP、不讀也不寫；它只是在記憶體中執行的 WireGuard 狀態機。
- **它不持有成員私鑰。** 成員之間的工作階段為端對端加密，中繼沒有、也不需要任何一方的私鑰；觀察裝置只處理成員與中繼之間的工作階段。
- **線上狀態與 endpoint 都來自這裡。** 超過 300s 沒有握手即判定為離線；endpoint 經由 UAPI（文字格式與核心一致）匯出，線上狀態、觀察到的 endpoint、共用 NAT 判定等都從這份資料彙出。
- **NAT 對應靠它維持。** 用戶端只在觀察 peer 設定 `PersistentKeepalive = 25`，資料 peer 一律為 `0`。所有資料 peer 的目的地都是同一個中繼位址，對應只有一份；閒置時每名成員約 0.04 pps，100 名成員的網路約 4 pps——額外負擔是 O(N)，沒有成員兩兩心跳的 O(N²)。

有一個行為必須事先知道：**中繼位址不是可供 ping 的成員位址。** 用戶端把「中繼位址/32」放進觀察 peer 的 AllowedIPs，只是為了讓 keepalive 有地方可送；任何送往中繼位址的封包都會在 no-op TUN 上被丟棄，不會有回包，健康檢查請改用成員之間的位址。同樣地，中繼節點上的 `ip link`、`wg show` 看不到任何介面，這是設計使然，不是故障。

## 三、用戶端配合：AllowedIPs 固定不變，只有 endpoint 會變

交換器把「目標識別」與「回程識別」收進了封包本身，用戶端的設定因此可以維持最普通的 WireGuard 形式：每個遠端成員一個普通 peer，再加一個只指向中繼的觀察 peer。

```
peers = 成員清單（排除自己）
  每個成員：AllowedIPs = [成員 IP/32] + 該成員宣告的內網前綴
            endpoint   = 直連位址或中繼位址
            PersistentKeepalive = 0

observationPeer = 中繼可用時：
  PublicKey   = 中繼公鑰
  AllowedIPs  = [中繼位址/32]
  Endpoint    = 中繼位址
  PersistentKeepalive = 25
```

兩條不變量應貫穿用戶端與路徑管理：

- 同一個前綴永遠只屬於一個 peer；
- peer 的 AllowedIPs 在工作階段期間不變，路徑切換只會改變 `endpoint`——前綴永遠跟著宣告它的成員，不會在直連與中繼之間搬來搬去。

需要強制走中繼時，路徑管理可以只下發中繼 endpoint、不揭露對端的真實位址，用戶端在實體上就無法直連；允許直連優先時，把中繼位址作為 fallback endpoint，直連失敗時再切換過去。

一個通用提醒：隧道 MTU 要統一（參考實作取 1400、MSS clamp 到 1360），否則鏈路上 MTU 不一致時，很容易出現「ping 得通、大檔案卻傳不動」。

## 四、特性與代價

三種路徑的單一封包處理放在一起看：

```
核心轉發（需解封裝）：解密 → ip_rcv → 路由與 rp_filter → ip_forward → FORWARD(nftables) → ip_output → qdisc → wg_xmit（重新封裝）
eBPF 轉發（需解封裝）：解密 → 明文到達 TC ingress → bpf_redirect → 介面出口 qdisc → wg_xmit（重新封裝）
工作階段交換（不解封裝）：收到密文 → 讀取類型 → 查詢 mac1 / receiver_index → 由同一個 socket 寫出（原封不動）
```

特性：

- **成員之間保持端對端加密。** 中繼只轉送密文，看不到內層明文；「可信任的中繼」不再是轉發的前提。
- **中繼不持有成員網路的 L3 狀態。** 沒有 WG 介面、沒有成員路由、沒有 `ip rule`、沒有 nftables，也不寫 sysctl；成員網路可以互相重疊，也不會與中繼主機衝突。
- **主機上的網路軟體影響不到它。** 沒有 FORWARD 鏈、沒有 conntrack 項目、沒有 sysctl 相依性；Docker / ufw / firewalld / EDR 的規則變更不會影響中繼流量。
- **卸載與還原的成本很低。** 停止處理程序即釋放全部狀態；沒有需要清理的核心物件。

代價：

- **每個封包多走一次使用者空間的收發，socket 邊界上仍有複製。** 轉發決策本身是零複製、零記憶體配置：熱路徑重複使用同一塊 buffer，從 `ReadFromUDP` 讀入到 `WriteToUDP` 寫出，全程不做複製（效能基準中為 0 次記憶體配置）；只有握手路徑會複製來源位址這類小型物件，觀察通道的遞送也只發生在握手和 keepalive 上。真正無法避免的是 socket 邊界的收發複製（核心緩衝區與使用者空間緩衝區之間各一次）與兩次系統呼叫；要做到核心層級的零複製，必須改用 AF_XDP 這類資料平面後端，代價是自行處理 UDP/IP 層、重新引入核心相依性。交換器邏輯本身只需 26 ns/封包，瓶頸不在查表。
- **可觀測性在別處。** 中繼上沒有核心介面，`tcpdump` 和 `wg show` 看不到中繼流量；取而代之的是 per-network pcap（合成 Ethernet/IPv4/UDP 標頭，Wireshark 可依 WireGuard 協定解析）、丟棄原因計數和工作階段統計。擷取封包預設關閉，出問題時再依網路開啟。
- **容量有明確邊界。** 每個網路一個 UDP socket，埠範圍 58021–65535，每個中繼處理程序最多約 7515 個網路；每個網路的成員上限為 1024，工作階段數依 N(N-1) 個 index 成長。
- **中繼不做流量層面的維運。** 稽核、DPI、公網出口閘道都不在其能力範圍——它看不到內層 IP，這是設計結果而不是疏漏。

幾項實測數字（Apple M1，來自參考實作的效能基準與驗收測試）：

| 情境 | 結果 |
|---|---|
| 穩態轉發（128 名成員） | 26.15 ns/封包，0 次記憶體配置 |
| mac1 命中來源位址提示（1024 名成員） | 457.5 ns/封包 |
| mac1 整表掃描（1024 名成員、新來源首個封包） | 232.4 µs/封包，一次性成本 |
| 記憶體（1024 名成員 + 1023 個工作階段 + 1023 筆 pending） | 約 974 KiB，約 974 B/成員 |
| 閒置封包率 | 每名成員約 0.04 pps；100 名成員的網路約 4 pps |
| 100 名成員同時握手（`-race`） | 38.79 ms / 100 個封包，零誤投 |

交換器重啟會清空所有工作階段，成員重新握手後即恢復；全員同時重新連線的握手風暴是這套表格結構最沉重的瞬間，部署視窗應避開。

## 五、前提與限制

- **純使用者空間，無核心相依性。** 方案只使用 UDP socket 和一個使用者空間 WireGuard 狀態機（觀察通道）；不建立核心物件，實作本身可跨平台編譯。
- **協定涵蓋範圍。** 只處理 WireGuard 握手與 transport 訊息；不解析內層 IP、不產生 ICMP，也不承擔其他協定堆疊語意的流量。
- **擷取封包只涵蓋 IPv4 端點。** IPv6 端點的流量會計入 skipped，而不是偽造一個錯誤的 IPv6 標頭。
- **mac1 反查是選路，不是認證。** 安全性最終由成員自身的 WireGuard 認證與交換器速率限制承擔。

## 六、驗證與維運

```bash
# 中繼的監聽面：每個網路一個 UDP socket，埠基底可設定（參考實作自 58021 起）
ss -lunp | grep 58021

# 本方案不建立核心物件：下列命令不應出現中繼相關項目
ip link show          # 沒有它建立的 WireGuard 介面
ip rule show          # 沒有它建立的路由規則
nft list ruleset      # 沒有它建立的 nftables 表

# 真正的證據在成員端：握手、endpoint 與 transfer 計數
wg show               # 在成員上執行
```

以上命令用來驗證「中繼不建立核心物件」這條設計邊界；若出現相關項目，請先確認來源（歷史殘留或主機上的其他軟體）。

丟棄原因每 15s 彙總成一條 debug 日誌（沒有增量就保持靜默，「靜默即無丟棄」）：

```
switch network <networkID>: dropped unknown_destination=3 ratelimit=120 ...
```

| 原因 | 意義 |
|---|---|
| `unknown_destination` | 握手的 mac1 不對應任何成員：金鑰錯誤，或成員清單未同步 |
| `destination_without_endpoint` | 目標成員尚未被觀察通道回報端點（例如剛上線、還沒握手） |
| `unknown_index` | `receiver_index` 不在工作階段表：交換器重啟、工作階段逾時，等待用戶端重新協商即可自行恢復 |
| `ratelimit` | 該成員被權杖桶速率限制 |
| `unknown_type` / `malformed_*` | 不是合法的 WireGuard 訊息 |

被仲裁否決的握手會另行計數（見 1.3），不計入 dropped。

需要信封層級證據時，開啟依網路的封包擷取（預設關閉）：把擷取目錄（`pcap_dir`）指向一個可寫入的路徑即可；每個網路寫入 `<networkID>.pcap`，達到 64 MiB 時輪替為 `<networkID>.1.pcap`，只保留兩份。檔案內容是進出交換器的 WG 封包原始位元組，搭配成員私鑰即可在 Wireshark 中解密。

## 相關閱讀

- [WireGuard relay 轉發之一：核心 ip_forward 與 nftables 的 forward 鏈](./how-relay-wg-kernel-forward.md)
- [WireGuard relay 轉發之二：用 eBPF 在 TC 入口重定向封包](./how-relay-wg-ebpf-forward.md)

## 參考

- [WireGuard protocol](https://www.wireguard.com/protocol/) — 訊息類型、mac1/mac2 與 index 欄位定義
- [WireGuard 白皮書](https://www.wireguard.com/papers/wireguard.pdf) — 握手、keypair 輪替與 `REKEY_AFTER_TIME`
- [wireguard-go](https://github.com/WireGuard/wireguard-go) — 觀察裝置的實作基礎（`conn.Bind`、`device.Device`、`tun.Device`）
- [RFC 7693](https://www.rfc-editor.org/rfc/rfc7693) — BLAKE2（mac1 的雜湊演算法）
