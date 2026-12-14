---
title: WireGuard relay 轉發之二：用 eBPF 在 TC 入口重定向封包
date: 2026-11-24
author: MarMesh Team
description: 中繼節點上的 eBPF 轉發實作：TC 與 clsact 的關係、bpf_redirect 的 flags 為什麼必須是 0，以及這條路繞過了什麼、又換上了哪些前提。
excerpt: eBPF 轉發把中繼決策放進 TC ingress 程式，不依賴主機上會被其他軟體改寫的 FORWARD 鏈。它換來的是更高許可權、更窄的協定覆蓋和更難排查的失敗路徑。
tags:
  - WireGuard
  - Relay
  - eBPF
  - Linux 核心
publish: true
layout: doc
sidebar: true
aside: false
pageClass: blog-post
---

[上一篇](./how-relay-wg-kernel-forward.md)講的是讓核心自己轉發：打開 `ip_forward`、關掉 `rp_filter`、在 nftables 的 forward 鏈上放行。這一篇講另一條路：在封包進入協定堆疊更早的位置截住它，直接送回介面的出口。

路徑長這樣：

```
UDP 58021 收到密文 → 解封裝（核心 WireGuard 解密）→ 明文封包到達介面的 TC ingress
                                                    │ 我們掛載在這裡的 BPF 程式
                                                    │ bpf_redirect(ifindex, 0)
                                                    ▼
                                介面出口 qdisc → wg_xmit() → 重新封裝（核心 WireGuard 加密）→ B
```

封包沒有查路由表，沒有進 netfilter 的 FORWARD hook，沒有進 conntrack，也沒有離開核心。

範圍先說清楚：[上一篇](./how-relay-wg-kernel-forward.md)把封包在中繼上的經歷拆成解封裝、轉發決策、重新封裝三步，這條路只替換中間一步。用 A 的工作階段金鑰解密、驗 tag、查 counter，以及用 B 的工作階段金鑰重新加密，仍是核心 WireGuard 在做；`bpf_redirect` 提交後封包走的仍是同一個 `wg_xmit()`。

兩條路的區別在於轉發判斷放在哪裡。核心路徑由一個全域開關、兩處 `rp_filter` 和一條共用的 FORWARD hook 決定。這些狀態整臺機器共享；Docker 啟停容器、`ufw reload`、安全 agent 刷新規則都可能改掉它們，而且不會通知你。eBPF 路徑把判斷寫進自己的程式：不讀全域開關，也不經過 FORWARD hook。

閱讀前需要知道 TC、qdisc 這些詞大致指什麼；如果不清楚，下一節把它們定義清楚。

## 三個概念：TC、clsact、SchedCLS

**TC（Traffic Control）** 是 Linux 上管裝置收發的框架。每個網路裝置掛一棵佇列樹，出口方向由 root qdisc 決定封包怎麼排隊（這是限速功能的地方），入口方向預設幾乎不做處理。

**clsact** 是一種特殊的 qdisc，它的作用只有一個：給裝置提供 `ingress` 和 `egress` 兩個可以掛分類器的位置。它的句柄固定是 `ffff:0`，和出口方向的 root qdisc 互不影響，因此「在入口掛一個 BPF 程式」和「用 HTB 在出口限速」可以共存。要往入口掛東西，先得確保介面上有 clsact。

**`BPF_PROG_TYPE_SCHED_CLS`**（Go 裡是 `ebpf.SchedCLS`）是運行在這兩個位置上的程式類型。它的輸入是一個 `__sk_buff` 結構，返回值是 TC 的動作碼：

| 返回值 | 含義 |
|---|---|
| `TC_ACT_OK` (0) | 按原來的流程繼續處理這個封包 |
| `TC_ACT_SHOT` (2) | 丟棄 |
| `TC_ACT_REDIRECT` (7) | 已經交給 `bpf_redirect` 送到別處 |

程式以 DirectAction 模式掛載時，它的返回值直接就是 TC 的判決；否則返回值只是分類結果，還要靠 filter 上配的 Police 或 classid 決定去向。Edge 用的是 DirectAction。

`bpf_redirect(ifindex, flags)` 把封包提交到指定裝置的發送路徑，返回值是 `TC_ACT_REDIRECT`。這兩個參數後面會單獨說。

## 掛載

```
Start():
  link = netlink.LinkByName(ifName)
  link.Type() != "wireguard"            → 返回錯誤，不猜測別的裝置類型
  cfg.IfIndex = link.Attrs().Index      ← 下面所有判斷都用它
  cfg.MTU     = link.Attrs().MTU

  statsMap = ebpf.NewMap(...)           按來源位址計數的 HashMap
  prog     = ebpf.NewProgram(...)       載入，驗證器通過才算成功

  QdiscAdd(clsact)                      已存在（EEXIST）就重用，其他錯誤中止
  FilterAdd(BpfFilter{
      Parent: HANDLE_MIN_INGRESS, Priority: 1, Handle: 1,
      Protocol: ETH_P_ALL, DirectAction: true, Name: "yat_redirect",
  })                                    CREATE|EXCL：位置被佔就失敗，不頂掉別人的 filter

Stop():
  FilterDel → prog.Close → map.Close
```

三個細節值得說明。

**介面類型要先確認。** 這套邏輯只對 WireGuard 介面成立：入口是解密後的明文 IP 封包，出口是待加密的明文 IP 封包。掛到別的裝置上，語意完全不同。

**netlink 請求要等 ack。** 下發 qdisc 和 filter 用的是帶確認的請求。用非阻塞收發時，`Recvfrom` 把 `EAGAIN` 當成成功返回，規則其實沒裝上也看不出來——這類「程式活著但沒生效」的問題非常難查。

**priority 1 而不是 100。** 同一個 hook 上按優先級從小到大執行。轉發程式佔 1，只負責計數的程式佔 10，順序是「先決定去留，再計數」。核心轉發路徑上不搬封包，因此需要一個獨立的計數程式；eBPF 路徑的轉發程式自己就把數計了。

## 程式內部的判斷

程式沒有迴圈、沒有查表，網段、遮罩、中繼位址、介面編號、MTU 都在載入時作為立即數寫進指令。判斷順序如下，「交回協定堆疊」就是返回 `TC_ACT_OK`：

| 順序 | 判斷 | 不滿足時 |
|---|---|---|
| 1 | 頭 20 位元組能否讀全 | 交回協定堆疊 |
| 2 | 首位元組是否為 `0x45`（IPv4、無選項） | 交回協定堆疊 |
| 3 | 來源與目的是否都落在本網路內 | 交回協定堆疊 |
| 4 | 目的是否就是中繼自己的位址 | 交回協定堆疊（那是給中繼的流量） |
| 5 | 目的是否多播／廣播／網路位址（`/31`、`/32` 跳過網路位址檢查） | 交回協定堆疊 |
| 6 | TTL 是否已 ≤ 1 | 交回協定堆疊（讓協定堆疊去發 ICMP time exceeded） |
| 7 | 標頭長 < 20 或總長 > `skb->len` | 丟棄 |
| 8 | 總長 ≠ `skb->len`（有多餘填充）或 > MTU | 交回協定堆疊 |
| 9 | IP 標頭反碼檢查和驗證 | 丟棄 |
| 10 | TTL 減 1 並修正檢查和，`bpf_redirect(ifindex, 0)`，按來源位址累加計數 | — |

對應的虛擬碼大致是這樣（真實實作是指令序列）：

```
data     = skb->data          // __sk_buff 偏移 76
data_end = skb->data_end      // __sk_buff 偏移 80
if data + 20 > data_end { return TC_ACT_OK }

version_ihl = *data                       // 必須是 0x45：IPv4 且標頭長 20 位元組
                                          // 解封裝之後沒有乙太標頭，偏移 0 就是 IP 標頭
src = ntohl(*(u32*)(data + 12))
dst = ntohl(*(u32*)(data + 16))
if (src & NETMASK) != NETWORK { return TC_ACT_OK }
if (dst & NETMASK) != NETWORK { return TC_ACT_OK }
if dst == RELAY_IP || dst >= 224.0.0.0 { return TC_ACT_OK }
if data[8] <= 1 { return TC_ACT_OK }

totlen = ntohs(*(u16*)(data + 2))
if totlen < 20 || totlen > skb->len { return TC_ACT_SHOT }
if totlen != skb->len || totlen > MTU { return TC_ACT_OK }

if ones_complement_sum(data[0..20]) != 0xffff { return TC_ACT_SHOT }

data[8] -= 1                              // 等價於 ip_decrease_ttl()
data[10..12] += 0x100 並折疊進 16 位      // 檢查和的增量修正
return bpf_redirect(IFINDEX, 0)
```

這段程式碼裡有三件事容易被忽略。

**標頭檢查和必須自己驗。** 走 `ip_rcv` 的話這一步由協定堆疊做。既然繞過了入口，非法標頭就會一路送到 B 那裡，由 B 的 WireGuard 或 IP 層丟棄——排查時會變成一個「看起來在轉發但不通」的謎。

**TTL 必須自己減，檢查和必須自己改。** 中繼是一個路由器角色，不減 TTL 就可能出現迴圈。而 TTL 變了檢查和必須跟著變，否則對端收到的是非法封包。因為改動只是 TTL 那一個位元組，檢查和可以用增量修正而不必整段重算。

**邊界檢查必須重新做。** BPF 驗證器要求每一次指標移動之後都重新和 `data_end` 比較，否則拒絕載入。`data` 和 `data_end` 是 `__sk_buff` 裡固定偏移的欄位（76 和 80），`skb->len` 在偏移 0，包含非線性資料。

## `bpf_redirect` 的第二個參數必須是 0

`flags = 0` 表示把封包送到目標裝置的**出口**路徑，也就是走 `dev_queue_xmit`，進入出口 qdisc，再交給裝置的 `ndo_start_xmit`——對 WireGuard 介面就是 `wg_xmit`，正好是要的效果。

`flags = BPF_F_INGRESS` 表示送到目標裝置的**入口**。目標裝置就是自己，於是封包回到自己掛著的這個程式上，形成迴圈。

有兩個看起來更合適的選擇，實際都不對：

- **`bpf_redirect_peer`**：語意前提是目標裝置是另一個網路命名空間裡的 peer 裝置（典型場景是 veth 兩端分居 netns）。我們的 WireGuard 介面兩端都在同一個 netns 裡，沒有這樣的「對端裝置」。它的返回值也要在程式裡檢查，而且即使提交成功，也不代表 WireGuard 發送和對端接收一定成功。
- **`bpf_clone_redirect`**：複製一份封包再重定向，原封包繼續走協定堆疊。我們要的不是複製，而是讓這個封包換條路走，而且還要修改它（TTL 和檢查和），複製反而多此一舉。

因此最終選擇是 `bpf_redirect(ifindex, 0)`，配合程式自己完成簿記。

## 這條路繞過了什麼，代價是什麼

把兩篇的內容並到一張封包路徑上看：

```
核心路徑：解密 → ip_rcv → 路由與 rp_filter → ip_forward → FORWARD(nftables) → ip_output → qdisc → wg_xmit
eBPF 路徑：解密 → TC ingress → bpf_redirect → qdisc → wg_xmit
```

eBPF 省掉了 `ip_forward`、`rp_filter`、路由查找和 FORWARD hook。主機上的 Docker、`ufw`、`firewalld` 或安全 agent 改 FORWARD 鏈，影響不到這條已匹配的流量。每個封包少的那點協定堆疊開銷相對 WireGuard 加解密不是主要矛盾；更重要的收益是依賴邊界變窄。

被繞過的另一面是可觀測性。netfilter 相關的這些工具在這條路徑上什麼都看不到：

- `nft list table ip yat_relay`：只屬於 kernel 路徑。eBPF 路徑下沒有這張表，這是正常的。
- `conntrack -E`：eBPF 路徑不進 conntrack，沒有連線記錄。
- 基於 netfilter 的流量統計與告警：統計不到這部分流量。
- `tc -s filter show dev <介面> ingress` 能證明 filter 在執行；程式缺少分支計數，不能單靠它證明某個封包被重定向了。

程式只接管它判定合格的流量。IPv6、帶 IP 選項的封包、分片和跨網段目的位址都會交回協定堆疊；這些封包如果確實要轉發，仍走上一篇那套核心路徑。`ebpf` 策略不等於機器不需要 `ip_forward`，只表示主要中繼流量不再依賴它。

按成員的流量統計還有一個坑：轉發程式重定向後只查找已有 key，不會建立新條目。當前實作也沒有另一段程式碼預先建立這些 key，所以這張按來源位址的雜湊表會一直是空的，Edge 彙總出的 `Forwarded` 也因此不可用。確認有沒有轉發，要在成員 B 上測連通性，並看 `wg show wg-yat0-xxx transfer` 的接收計數。

## 前提與限制

- 需要 root 與 `CAP_BPF`、`CAP_NET_ADMIN`。注意這比核心路徑所需的許可權更多，不是更少。
- 最低核心 5.8。這個下限與核心能力有關：`CAP_BPF` 從 5.8 起才從 `CAP_SYS_ADMIN` 裡獨立出來。
- 二進位檔必須用 `go build -tags ebpf` 編譯。預設建置裡這套程式碼不參與編譯，設定成 `ebpf` 會直接返回「不可用」，而不是靜默退化——這是刻意的，避免維運以為在用另一條路。
- 只處理 IPv4 且標頭無選項的封包，不處理分片與多播，不產生 ICMP 差錯訊息。
- 用 `cilium/ebpf/asm` 在 Go 裡直接生成指令，不需要 clang/LLVM，也不需要預編譯的 `.o`。代價是這段程式碼的可讀性接近組合語言，任何改動都要清楚驗證器的規則。
- 與限速不衝突：HTB 掛在 root qdisc（`1:`）上，`bpf_redirect` 的封包會經過出口 qdisc，所以按成員的出向限速照常生效。
- 除錯與調優比核心路徑難。程式被驗證器拒絕載入時只有一個錯誤碼，沒有訊息可看；想確認判定分支走到哪一步，要麼讀 `bpftool prog dump xlated` 的指令，要麼重新生成一版帶額外計數的程式。任何匹配條件的改動都是一次重新載入，而不是改一條規則。

## 什麼時候用它

eBPF 的許可權更高，選它通常不是為了省許可權，而是為了隔離主機防火牆狀態：

- 主機的 FORWARD 鏈會不會被反覆重寫。裝了 Docker 的機器上，容器啟停和 daemon 重啟都會重排規則；`ufw`、`firewalld`、EDR 類 agent 也會。核心路徑要求所有相關防火牆都放行這條流量；eBPF 路徑不依賴 FORWARD 鏈。
- 是否介意轉發的流量進 conntrack。核心轉發會給每條流建一個連線追蹤條目，成員多、長連線多的時候這張表持續膨脹，表滿時新流會被直接丟棄。eBPF 路徑不產生條目。
- 可觀測性值多少。核心路徑能用 `nft` 計數器、`conntrack -E` 和 `tcpdump` 查每個環節。eBPF 路徑仍可在介面上抓包，但 nft 和 conntrack 看不到它；程式內部分支主要靠 `tc -s filter` 和 `bpftool`。

預設仍是 kernel。保留 ebpf 作為可選項，用在前兩條確實成立的機器上，而不是把它當成「更快的那個」。

## 驗證

```bash
# 程式與 filter 是否掛上，命中了多少封包
tc -s filter show dev wg-yat0-xxx ingress

# 核心裡登記的 BPF 程式
bpftool prog list | grep yat_

# 有沒有真的送達對端：在中繼上看介面計數，在成員 B 上看收到的來源位址
ip -s link show wg-yat0-xxx
wg show wg-yat0-xxx
```

`tc` 輸出裡 `bpf` 那行帶著程式名和 run 次數，是 filter 掛載後最直接的存活證據。它統計的是程式被呼叫的次數，不區分放行、丟棄和重定向，也不等於對端收到。最終要以成員側連通性和 WireGuard transfer 計數為準。

## 相關閱讀

- [異地組網：為什麼我們用 Edge 做 WireGuard peer relay](./how-relay-wg.md)
- [WireGuard relay 轉發之一：核心 ip_forward 與 nftables 的 forward 鏈](./how-relay-wg-kernel-forward.md)
- [WireGuard relay 轉發之三：不解封裝的工作階段交換器](./how-relay-wg-session-switch.md)
- [Edge WireGuard 設定](/zh-TW/guide/edge/wireguard)

## 參考

- [Cilium ebpf](https://github.com/cilium/ebpf) — Go 載入器與 `asm` 指令構造
- [eBPF helper：`bpf_redirect`](https://docs.ebpf.io/linux/helper-function/bpf_redirect/) — flags 語意
- [lartc：Traffic Control filters](https://lartc.org/howto/lartc.qdisc.filters.html) — qdisc / class / filter 的關係
