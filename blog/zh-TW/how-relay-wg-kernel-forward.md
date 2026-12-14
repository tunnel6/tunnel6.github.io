---
title: WireGuard relay 轉發之一：核心 ip_forward 與 nftables 的 forward 鏈
date: 2026-11-23
author: MarMesh Team
description: 中繼節點上的封包要先解封裝再重新封裝，本篇講中間那一步：ip_forward、rp_filter、netfilter FORWARD hook，以及為什麼關鍵在 nftables 那條鏈的宣告方式。
excerpt: 中繼把 A 的封包拆成明文、再重新加密傳給 B。解封裝與重新封裝都是核心 WireGuard 在做，真正需要設計的是中間那一步：Linux 能不能把一個從某介面收到的封包，再從同一個介面送出去。
tags:
  - WireGuard
  - Relay
  - Linux 核心
  - nftables
publish: true
layout: doc
sidebar: true
aside: false
pageClass: blog-post
---

網路裡有兩個成員：A（`10.24.0.2`）和 B（`10.24.0.3`）。它們分處兩個 NAT 後面，無法直連，都把中繼（`10.24.0.1`）設成 peer。A 發出的加密封包抵達中繼的 UDP 埠，核心 WireGuard 解出普通的 IPv4 封包：

```
src = 10.24.0.2    dst = 10.24.0.3    輸入介面 = wg-yat0-xxx
```

`10.24.0.3` 也掛在 `wg-yat0-xxx` 上。於是問題變成：**Linux 能不能把一個從某介面收到的封包，再從同一個介面送出去？**

能。需要滿足三個條件，其中前兩個是核心開關，第三個——防火牆放行——才是真正需要設計的地方。Edge 在這條路徑上的實作不觸碰任何一個封包，它做的全部事情是在啟動時把這三個條件設好。

閱讀本文需要知道 WireGuard 的 peer 與 AllowedIPs 是什麼，不需要 netfilter 程式設計經驗。

## 資料平面：一次解封裝，一次重新封裝

轉發之前得先弄清封包本身被做了什麼。這部分與選哪種轉發方式無關，而且它才是中繼上真正的開銷。

一個 WireGuard 封包的結構：

```
外層 IP 標頭（中繼位址 ↔ 成員位址）
  └ 外層 UDP 標頭（中繼埠 58021 ↔ 成員的 NAT 映射埠）
      └ WireGuard 資料訊息：訊息標頭(16) + 密文 + Poly1305 tag(16)
            └ 明文 IPv4 封包（沒有乙太標頭，取出就是 IP 標頭）
```

封包到了中繼之後，到它繼續上路，一共三步：

1. **解封裝**。核心用訊息裡的 receiver index 定位本端工作階段，用工作階段金鑰解密，驗證 Poly1305 tag，並檢查 counter 沒有被重放。成功後取出內層 IP 封包，按「從 `wg-yat0-xxx` 收到」交給 IP 層。
2. **轉發決策**。內層封包的目的位址不是本機，於是進入轉發路徑。這一步只改兩處：TTL 減 1，以及因 TTL 變化而要同步修正的 IP 標頭檢查和。`src` 與 `dst` 不變。
3. **重新封裝**。`wg_xmit()` 按目的位址在各 peer 的 AllowedIPs 裡查出這個封包屬於 B，用**與 B 那條獨立工作階段**的金鑰重新加密，附上新的 counter 與新的 tag，再套上外層 UDP/IP 標頭送出。來源埠仍是 58021，目的位址是核心為 B 學到的當前 endpoint。

有兩個結果值得注意。

第一，A 與 B 之間**不存在一個端對端加密的工作階段**，只有「中繼—A」和「中繼—B」兩段各自獨立的工作階段，中繼在第 1 步解密、在第 3 步重新加密。這是 WireGuard 本身的結構決定的，不是實作上的偷懶。上一篇裡的「受信中繼」就具體到這一步：誰持有中繼這臺機器，誰就能在第 1 步與第 3 步之間看到明文。

第二，開銷主要在兩次加解密，不在轉發。WireGuard 資料訊息在明文 IP 封包之外增加 32 位元組：16 位元組資料訊息標頭，加 16 位元組 Poly1305 tag；再加上外層 UDP 8 位元組、IPv4 20 位元組，線上共多 60 位元組。中繼每轉一個封包要跑兩遍 ChaCha20-Poly1305。所以兩種轉發方式的共同點是不要把封包搬到使用者空間；中間那一步是查路由還是查雜湊表，量級上不重要。[另一篇](./how-relay-wg-ebpf-forward.md)重定向的仍是同一個封包，解封裝和重新封裝不變。

本文只討論第 2 步。

## 封包經過的核心路徑

```
UDP 58021 收到密文
  └─ 解封裝（上一節第 1 步）→ 明文封包以「鏈路層收到」的形式進入 IP 層
       ip_rcv()
         └─ ip_rcv_finish()
              ├─ ip_route_input()
              │    ├─ 查目的網段路由
              │    └─ fib_validate_source() ← rp_filter 在這裡生效
              ├─ 目的位址是本機 → 投遞給本機 socket
              └─ 目的位址不是本機 → ip_forward()
                   ├─ TTL > 1，減 1 並修正檢查和
                   ├─ NF_INET_FORWARD ← 防火牆在這裡生效
                   └─ ip_output() → dev_queue_xmit()
                        └─ 出口 qdisc → wg_xmit() ← 重新封裝：按 AllowedIPs 選中 B 並送出
```

三個條件對應圖中的三個點：核心得願意轉發（`ip_forward`）、不得在反查時把封包判成偽造（`rp_filter`）、不得被防火牆丟掉（FORWARD 鏈）。

## 條件一：開啟 ip_forward

`net.ipv4.ip_forward` 為 0 時，核心在 `ip_rcv` 之後就把非本機位址的封包丟棄，轉發路徑根本不會進入。這個開關在多數發行版的雲端映像上是關的。

[Edge](/zh-TW/guide/edge/#什麼是-edge) 在啟動轉發器時直接寫入 1，寫不進去就報錯退出：這個條件不成立，後面所有設定都沒有意義，與其讓中繼靜默丟包，不如啟動失敗。

```bash
sysctl net.ipv4.ip_forward          # 期望 1
```

```bash
nstat -az | grep -E '^Ip(InReceives|ForwDatagrams)'
```

排查時看這兩個計數：`IpInReceives` 在漲而 `IpForwDatagrams` 不動，說明封包沒有進入轉發路徑，問題在 `ip_forward` 或路由判斷，不在 FORWARD 鏈。

## 條件二：關閉 rp_filter

反向路徑過濾（reverse path filtering）是一種反欺騙檢查：核心拿**來源位址**做一次路由查詢，如果「要發給這個來源位址」的最佳路由不是剛才的入介面，就認為這個封包是偽造的，丟棄。

它有兩個鍵，核心取兩者中較大的值生效：

```
net.ipv4.conf.all.rp_filter
net.ipv4.conf.wg-yat0-xxx.rp_filter
```

只改介面那一個、或者只改 `all` 那一個，都不會生效。取值含義是 `0` 關閉、`1` 嚴格模式（最佳路由必須正好是入介面）、`2` 寬鬆模式（存在任意路由即可）。

中繼場景容易撞上它：成員網段的路由可能同時出現在多個地方，例如另一條隧道聲稱覆蓋同一網段、機器有多張網路卡，或者成員已經直連並可從其他路徑到達。嚴格模式下這些都會讓最佳路由不再是中繼介面，封包被丟掉。寬鬆模式在多數拓撲裡能過，但排錯時要額外推理「到 A 究竟走哪條路由」。Edge 直接設為 0；兩個鍵寫失敗都只告警，不中止。

注意 `accept_local` 是另一條獨立的檢查（是否接受來源位址屬於本機位址集的封包），打開它不能替代關閉 `rp_filter`。

## 條件三：FORWARD 鏈

前兩個條件是核心自己的判斷，第三個是防火牆。netfilter 在 Linux 上有兩套使用者空間介面：舊的 `iptables` 和新的 `nftables`。先分清 nftables 的三個概念。

netfilter 在協定堆疊的固定位置開放掛載點，稱為 hook，轉發路徑上的是 `NF_INET_FORWARD`。一個 hook 上可以掛多條鏈，按優先級數字從小到大依序執行。nftables 裡：

- **table**：一個命名空間，同時決定協定族（`ip`、`ip6`、`inet`、`bridge`）。表名互不衝突，刪表即刪除其中全部內容。
- **chain**：宣告自己的 `type` 與掛在哪個 `hook`、`priority` 多少，以及沒有任何規則命中時的預設動作 `policy`。
- **rule**：匹配條件加一個 verdict（`accept`、`drop`、`continue`……）。

[Edge](/zh-TW/guide/edge/#什麼是-edge) 裝的是一條這樣的鏈：

```nft
table ip yat_relay {
  chain forward {
    type filter hook forward priority mangle; policy accept;
    iifname "wg-yat0-xxx" oifname "wg-yat0-xxx" ip daddr 10.24.0.0/24 accept
  }
}
```

看這條鏈的宣告：

`type filter hook forward`：註冊在上面呼叫堆疊裡的 `NF_INET_FORWARD` hook。

`priority mangle`（`-150`）讓它排在 `conntrack`（`-200`）之後、常見 filter 鏈（`0`）之前。但 nftables 的 `accept` 只結束當前 base chain 的評估，不會阻止同一個 hook 上優先級更靠後的鏈繼續看封包；`drop` 才會立刻終止。因此這條鏈不能「覆蓋」Docker、`ufw`、`firewalld` 或其他安全軟體後來設置的規則。它先放行自己匹配的中繼流量，再由主機上其他 FORWARD 規則決定是否仍放行。

Docker 的 `DOCKER-USER` 通常在 iptables 的 `FORWARD` 鏈裡。用 `iptables -I FORWARD ...` 把同一條匹配規則插到該鏈前面，能避免它被同一鏈內的 Docker 規則攔掉；後續如果有獨立的 nftables 表繼續 drop，這條流量仍然會被攔。更多 hook 和 priority 可以看[Netfilter 相關文件](https://wiki.nftables.org/wiki-nftables/index.php/Netfilter_hooks)。
![netfilter](/blog/images/nf-hooks.png)

同時可以看到，`conntrack`（-200）排在前面，已經執行完了。所以走核心轉發的流量仍然被連線追蹤記錄，主機上用 `conntrack -E` 或基於狀態的防火牆規則依然能看到這條連線。這一點在[第二篇](./how-relay-wg-ebpf-forward.md)裡正好相反，是兩條路徑最實質的區別之一。

`policy accept`：沒有規則命中時，當前鏈返回 accept。其餘轉發不該由這條鏈裁決，所以不在鏈內 drop；後續 base chain 仍會繼續評估。

`iifname "wg-yat0-xxx" oifname "wg-yat0-xxx"`：入介面和出介面必須是同一個，而且必須是這個中繼介面。這兩個條件同時寫，是「同介面轉發」這件事在規則語言裡的精確表達。

`ip daddr 10.24.0.0/24`：只放行目的地在這個網路內的封包。中繼不參與其他網段的轉發決策。

一臺 Edge 上多個網路有多條規則，放在同一張表裡。Edge 會保存規則 handle；卸載時先用 handle 刪除，handle 失效後再按介面名、網段和 verdict 掃描匹配。規則裡還存了內部 `UserData`（`yat-relay:<介面名>`），但它不是 `nft list` 中顯示的一般註解，當前的刪除邏輯也不依賴它。

## iptables

`iptables` 和 nftables 操作的是同一個核心防火牆，上面的效果也可以用 iptables 實現：

```bash
# 安裝（等價於上面那條 nft 規則）
iptables -I FORWARD -i wg-yat0-xxx -o wg-yat0-xxx -d 10.24.0.0/24 -j ACCEPT

# 卸載
iptables -D FORWARD -i wg-yat0-xxx -o wg-yat0-xxx -d 10.24.0.0/24 -j ACCEPT
```

注意事項：

- **用 `-I` 插到鏈首，不要用 `-A` 追加**。Docker 常把 `DOCKER-USER` 跳轉放在 `FORWARD` 鏈前面，追加的規則可能輪不到執行。鏈內順序就是 iptables 能控制的順序。
- **先看後端類型**：`iptables -V` 輸出括號裡是 `nf_tables` 還是 `legacy`。`nf_tables` 後端會把規則放進 iptables 相容層；插到 `FORWARD` 鏈前面後，可以先於鏈內 Docker 規則生效。`legacy` 後端走獨立的 `x_tables` 路徑，`nft list ruleset` 看不到它；只有 iptables fallback rule 才能在這類主機上放行同一條流量。所以 Edge 不區分後端，總會裝上，失敗只告警。
- **卸載要重述整條規則**：`-D` 一次只刪一條匹配規則。處理程序重啟多次可能留下重複副本，Edge 因此反覆執行 `-D`，直到命令回報「規則不存在」為止。

## 相關閱讀

- [異地組網：為什麼我們用 Edge 做 WireGuard peer relay](./how-relay-wg.md)
- [WireGuard relay 轉發之二：用 eBPF 在 TC 入口重定向封包](./how-relay-wg-ebpf-forward.md)
- [WireGuard relay 轉發之三：不解封裝的工作階段交換器](./how-relay-wg-session-switch.md)
- [Edge WireGuard 設定](/zh-TW/guide/edge/wireguard)

## 參考

- [nftables Wiki：Netfilter hooks](https://wiki.nftables.org/wiki-nftables/index.php/Netfilter_hooks) — hook 與優先級的權威清單
- [Linux kernel docs：ip-sysctl](https://www.kernel.org/doc/Documentation/networking/ip-sysctl.txt) — `ip_forward`、`rp_filter`、`accept_local` 的原始定義
- [WireGuard：Whitelisting](https://www.wireguard.com/whitelisting/) — AllowedIPs 的路由語意
