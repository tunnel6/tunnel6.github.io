---
title: WireGuard relay 转发之三：不解包的会话交换机
date: 2026-12-15
author: MarMesh Team
description: 一种不解包的 WireGuard relay 实现：用 mac1 反查握手目标、receiver_index 查会话回程，中继只转发密文，不终结隧道。
excerpt: 中继不解包也能转发：mac1 决定握手发给谁，receiver_index 决定包回给谁，交换机只读报文头。成员之间的流量保持端到端加密。
tags:
  - WireGuard
  - Relay
  - 会话交换机
  - 异地组网
publish: true
layout: doc
sidebar: true
aside: false
pageClass: blog-post
---

[之一](./how-relay-wg-kernel-forward.md)与[之二](./how-relay-wg-ebpf-forward.md)里的两类中继都基于同一个前提：中继**解包**——终结 WireGuard 隧道，解密后按内层目的地址做 L3 转发，再重新加密发出去。这意味着中继能看到内层明文，需要处在可信位置；对自建、自托管的中继，节点就在部署者自己手里，这个信任前提是可控的。

本文描述的是另一种中继数据面方案：中继不解包。它不终结任何 WireGuard 隧道、不解密、不建 WG 接口、不写路由表和 nftables，只读报文头里的两个字段——`mac1` 与 `receiver_index`——把密文从一个成员**原样**递到另一个成员：

```
成员 A                                  中继节点（自建 / 自托管）                        成员 B
密文：A 用 B 的静态公钥生成 mac1
  │ UDP 58021
  ├─────────────→  交换机：mac1 反查目标 = B  ───────────────────────────→  B
  │                查表后原样写出，不解密、不改写
  └←────────────  交换机：receiver_index 查会话 = A  ←───────────────────  回包
```

`mac1` 只出现在握手报文里，是以接收方静态公钥派生的密钥对报文前缀做的 keyed BLAKE2s-128；`receiver_index` 是收方在本地选择的会话索引，出现在响应、cookie 和数据报文里。mac1 回答"这个握手要发给谁"，receiver_index 回答"这个包该回给谁"；NAT 只要求回包从发送时的同一个端口出去，这两个字段刚好补上它需要的信息。

范围先说清楚：本文只描述中继数据面本身，不绑定特定的控制面、客户端或部署方式——控制面如何下发成员、如何决定直连还是中继，都不影响这套转发逻辑；它只要求客户端满足第三节的几条配置契约。

阅读本文需要知道 WireGuard 的 peer、AllowedIPs 和握手的大致流程，不需要读过前两篇的实现细节。

## 一、交换机要认识的四类报文

WireGuard 报文类型由前 4 字节（小端）给出；交换机只处理握手与数据四类，其余一律丢弃（`unknown_type`）：

| 类型 | 名称 | 长度 | 关键字段偏移（字节） |
|---|---|---|---|
| 1 | Handshake Initiation | 148 | `sender_index`[4:8]、`mac1`[116:132] |
| 2 | Handshake Response | 92 | `sender_index`[4:8]、`receiver_index`[8:12]、`mac1`[60:76] |
| 3 | Cookie Reply | 80 | `receiver_index`[4:8]、`mac1`[64:80] |
| 4 | Transport Data | ≥32 | `receiver_index`[4:8] |

对每一类的处理，等价伪代码（真实实现是一张按类型分支的 switch，全程一把交换锁）：

```text
onPacket(src, b):
  case 1 握手发起:
    报文 index 属于本机观察设备，或 mac1 指向中继自己的公钥 → 交给观察设备
    dst := 按 mac1 反查（先查源地址提示，未命中再逐成员试算）
    dst == nil                    → drop("unknown_destination")
    dst 还没有已知端点            → drop("destination_without_endpoint")
    pending[sender_index] = {from: src, to: dst}
    sessions[sender_index] = {owner: 发起方, peer: dst}
    send(dst.endpoint, b)

  case 2 握手响应:
    init := pending[receiver_index]
    init == nil                   → drop("unknown_index")
    写入两条会话：sender_index 归响应方，receiver_index 归发起方（键的持有者就是 owner）
    删除 pending；send(init.fromAddr, b)

  case 3 cookie 回复 / case 4 数据:
    receiver_index 属于本机观察设备 → 交给观察设备
    sess := sessions[receiver_index]
    sess == nil                   → drop("unknown_index")
    send(sess.owner.endpoint, b)
```

三张表加上一个缓存，构成交换机的全部状态：

| 表 | 键 | 值 | 寿命 |
|---|---|---|---|
| `pending` | 发起方的 `sender_index` | 源端点、目标成员 | 30s（握手每 5s 重试） |
| `sessions` | 任一方的 `sender_index` | 拥有者、对端、最近活动时间 | 180s（`REJECT_AFTER_TIME`） |
| `localIndexes` | 观察设备的 index | — | 随观察设备会话终结 |
| `hints` | 源地址 | 上次 mac1 反查的结果 | 每次成功刷新；超过成员数 4 倍时清空重建 |

### 1.1 握手目标：mac1 反查

WireGuard 的 mac1 是接收方公钥的函数：密钥 = `BLAKE2s-256("mac1----" ‖ 接收方公钥)`，mac1 = 以该密钥对报文前 116 字节做 keyed BLAKE2s-128，取 16 字节。既然 mac1 由目标成员的公钥决定，交换机就可以反过来试：对每个成员预计算密钥，把报文前 116 字节的 mac1 算出来和目标比较，命中者就是这次握手的目标。

成本（Apple M1 实测）：

- 每个成员一次试算约数百纳秒；1024 成员全表扫描最坏 232 µs/包；
- 交换机按源地址缓存上次命中结果，同一地址的重传/重协商只需一次试算：457 ns/包；
- 只有"新源地址的第一个握手"走全表扫描，而握手本身频率很低（约每对 peer 每 120s 一次）。

mac1 只用来**选路**，不是鉴权。伪造 mac1 的攻击者只能把垃圾包投给某个成员，目标成员的 WireGuard 会因认证失败丢弃；交换机再按成员限速，把这类流量压下去。

### 1.2 回程目标：receiver_index 查会话表

数据与 cookie 报文不携带 mac1，只有一个 `receiver_index`——它是**收方**在本地选择的会话索引。交换机在握手响应到达时学到两条记录：

- 响应报文的 `sender_index` 归响应方：`sessions[sender_index] = {owner: 响应方, peer: 发起方}`
- 响应报文的 `receiver_index` 归发起方：`sessions[receiver_index] = {owner: 发起方, peer: 响应方}`

之后每个包都按 `receiver_index` 找到收方并写出。发起方在握手发起时也会先写一条 `sessions`，让 cookie 回复这种"不等响应"的报文立刻可寻址。

一个自然的推论：**会话数按无序对增长。** 一对 peer 只需要一次握手、一个 keypair，两个方向各持一个 index；N 个成员最多是 N(N-1)/2 对、N(N-1) 个 index，比按"有序对"估算少一半。表项老化后，后续 transport 变为 `unknown_index` 被丢弃，客户端重新握手即可自愈。

### 1.3 交叉握手：仲裁，而不是修补

一对 peer 在同一时间窗内互相发起握手时，WireGuard 会在两边各建一套 keypair；最后轮换的一方获胜，输的一方继续用对方已经丢弃的 key 加密，这个方向会一直丢包，直到下一次 rekey（`REKEY_AFTER_TIME` = 120s）。实测最快 5.2s 恢复（撞上 5s 握手重传），也有超过 14s 不恢复的个例；同样的脚本不经交换机直连也能复现，说明这是协议行为，不是交换机的缺陷。

但中继把这个概率放大了：它让每个成员都直接可达，双方同时发起的机会远多于 NAT 后面的直连场景。交换机对此做**仲裁**：反方向已经有未应答的发起时，后到的那个不转发，单列 `Arbitrated` 计数，不混进 `Dropped`。

三个约束保证仲裁不会变成新的问题：

- 窗口只有 3s，只挡住真正的"同时发起"，不与正常重传纠缠；
- 每个 pending 只行使一次否决权（`vetoed` 标记由同 index 的重传继承），一方持续重试不会把另一方永久饿死；
- 先到先得，而不是按公钥字节序选一个确定发起方——落后者可能先发包，按公钥选照样会交叉，而所有报文都过同一把交换锁，先到先得天然确定。

代价是：单向业务撞上对方刚发起的握手时，最多多等一个 RTT，客户端 5s 的重传兜底。并发用例因此从"偶发秒级卡顿"变为毫秒级全达。

### 1.4 端点只来自观察通道

UDP 源地址只有"能发包"这个强度，谁都能伪造。如果交换机用 transport 报文的源地址更新成员端点，一个伪造报文就能把会话引到攻击者那里。所以规则是：**端点的唯一权威是观察通道（以及外部持久化的 endpoint）**，数据包的源地址一律不采信。

这也解释了为什么成员可以先没有端点：注册成员时允许端点为空（这样的成员仍能被 mac1 解析，供对方主动建连），要转发时以 `destination_without_endpoint` 丢弃；直到观察通道第一次报告它的真实地址。首次握手触发一次 200ms 的延迟重读，把"新成员上线"到"可被其他成员寻址"的延迟从 5s 轮询压到百毫秒级。

## 二、观察通道：不解包，但要知道谁在线

数据面零解密之后，还有一个问题要回答：谁在线、在哪、握手多久了。这由**观察通道**承担：每网络一个用户态 `wireguard-go` 设备，只终结"发给中继自己"的握手和 keepalive。

```
成员 ── 发给中继的握手 / keepalive ──→ 观察设备
                                        │ 自定义 conn.Bind：收包由交换机喂入（保留真实源端点）
                                        │ 自定义 no-op tun.Device：Read 永久阻塞，Write 丢弃并计数
                                        └─ UAPI 导出：成员 endpoint、最后一次握手时间
```

四个细节：

- **设备不建内核对象。** `conn.Bind` 不监听（端口在交换机手上），`tun.Device` 不需要 IP、不读不写；它只是一个跑在内存里的 WireGuard 状态机。
- **它不持有成员私钥。** 成员之间的会话端到端加密，中继没有、也不需要任何一方的私钥；观察设备只处理成员与中继之间的会话。
- **在线状态与 endpoint 都从这里来。** 超过 300s 无握手判定离线；endpoint 经由 UAPI（文本格式与内核一致）导出，在线状态、观测 endpoint、同 NAT 判定等都从这一份数据导出。
- **NAT 映射靠它维持。** 客户端只给观察 peer 配 `PersistentKeepalive = 25`，数据 peer 一律 `0`。所有数据 peer 的目的地都是同一个中继地址，映射只有一份；空闲时每成员约 0.04 pps，100 成员网络约 4 pps——开销是 O(N)，没有成员两两心跳的 O(N²)。

有一个行为必须提前知道：**中继地址不是可 ping 的成员地址。** 客户端把 `中继地址/32` 放进观察 peer 的 AllowedIPs，只是为了让 keepalive 有地方可发；任何交给中继地址的包会在 no-op TUN 上被丢弃，不会有回包，健康检查请用成员之间的地址。同理，中继节点上的 `ip link`、`wg show` 里看不到任何接口，是设计如此，不是故障。

## 三、客户端配合：AllowedIPs 恒定，只有 endpoint 会变

交换机把"目标识别"和"回程识别"收进了报文本身，客户端的配置因此可以保持最普通的 WireGuard 形态：每个远端成员一个普通 peer，加一个只指向中继的观察 peer。

```
peers = 成员列表（排除自己）
  每个成员：AllowedIPs = [成员 IP/32] + 该成员声明的内网前缀
            endpoint   = 直连地址或中继地址
            PersistentKeepalive = 0

observationPeer = 中继可用时：
  PublicKey   = 中继公钥
  AllowedIPs  = [中继地址/32]
  Endpoint    = 中继地址
  PersistentKeepalive = 25
```

两条不变量应当贯穿客户端与路径管理：

- 同一个前缀永远只属于一个 peer；
- peer 的 AllowedIPs 在会话期内不变，路径切换只改 `endpoint`——前缀永远跟着声明它的成员，不会在直连和中继之间搬来搬去。

需要强制走中继时，路径管理可以只下发中继 endpoint、不披露对端真实地址，客户端在物理上就无法直连；允许直连优先时，把中继地址作为 fallback endpoint，直连不成时换过去。

一条通用提醒：隧道 MTU 要统一（参考实现取 1400、MSS clamp 到 1360），否则在链路上 MTU 不一致时容易出现"ping 得通、大文件挂"。

## 四、特性与代价

三种路径的单包处理放在一起看：

```
内核转发（需解包）：解密 → ip_rcv → 路由与 rp_filter → ip_forward → FORWARD(nftables) → ip_output → qdisc → wg_xmit（重封）
eBPF 转发（需解包）：解密 → 明文到达 TC ingress → bpf_redirect → 接口出口 qdisc → wg_xmit（重封）
会话交换（不解包）：收到密文 → 读类型 → 查 mac1 / receiver_index → 同一 socket 写出（原样）
```

特性：

- **成员之间保持端到端加密。** 中继只转密文，看不到内层明文；"受信中继"不再是转发的前提。
- **中继不持有成员网络的 L3 状态。** 没有 WG 接口、没有成员路由、没有 `ip rule`、没有 nftables、不写 sysctl；成员网络可以互相重叠，也不会和中继宿主冲突。
- **宿主上的网络软件影响不到它。** 没有 FORWARD 链、没有 conntrack 条目、没有 sysctl 依赖；Docker / ufw / firewalld / EDR 的规则变更影响不到中继流量。
- **卸载与回滚便宜。** 停止进程即释放全部状态；没有需要清理的内核对象。

代价：

- **每包多走一次用户态收发，socket 边界上仍有拷贝。** 转发决策本身是零拷贝、零分配的：热路径复用同一块 buffer，从 `ReadFromUDP` 读到 `WriteToUDP` 写出，全程不做拷贝（基准里 0 分配）；只有握手路径会克隆源地址这类小对象，观察通道的投递也只发生在握手和 keepalive 上。真正无法回避的是 socket 边界的收发拷贝（内核缓冲与用户态缓冲之间各一次）和两次系统调用；要做到内核级零拷贝必须换 AF_XDP 这类数据面后端，代价是自理 UDP/IP 层、重新引入内核依赖。交换机逻辑本身只要 26 ns/包，瓶颈不在查表。
- **可观测性在别处。** 中继上没有内核接口，`tcpdump` 和 `wg show` 看不到中继流量；取而代之的是 per-network pcap（合成 Ethernet/IPv4/UDP 头，Wireshark 可按 WireGuard 协议解析）、丢弃原因计数和会话统计。抓包默认关闭，出问题时按网络打开。
- **容量有明确边界。** 每网络一个 UDP socket，端口 58021–65535，每个中继进程最多约 7515 个网络；每网络成员上限 1024，会话数按 N(N-1) 个 index 增长。
- **中继不做流量层面的运维。** 审计、DPI、公网出口网关都不在能力范围——它看不到内层 IP，这是设计结果而不是遗漏。

几个实测数字（Apple M1，来自参考实现的基准与验收测试）：

| 场景 | 结果 |
|---|---|
| 稳态转发（128 成员） | 26.15 ns/包，0 分配 |
| mac1 命中源地址提示（1024 成员） | 457.5 ns/包 |
| mac1 全表扫描（1024 成员、新源首包） | 232.4 µs/包，一次性成本 |
| 内存（1024 成员 + 1023 会话 + 1023 pending） | 约 974 KiB，约 974 B/成员 |
| 空闲包率 | 每成员约 0.04 pps；100 成员网络约 4 pps |
| 100 成员同时握手（`-race`） | 38.79 ms / 100 包，零错投 |

交换机重启会让所有会话清空，成员重新握手后恢复；全员同时重连的握手风暴是这套表结构最重的瞬间，部署窗口应避开。

## 五、前提与限制

- **纯用户态，无内核依赖。** 方案只用到 UDP socket 和一个用户态 WireGuard 状态机（观察通道）；不创建内核对象，实现本身可跨平台编译。
- **协议覆盖。** 只处理 WireGuard 握手与 transport 报文；不解析内层 IP，不生成 ICMP，不承担其它协议栈语义的流量。
- **抓包只覆盖 IPv4 端点。** IPv6 端点的流量会被计入 skipped，而不是伪造一个错误的 IPv6 头。
- **mac1 反查是选路，不是鉴权。** 安全性最终由成员自身的 WireGuard 认证与交换机限速承担。

## 六、验证与运维

```bash
# 中继的监听面：每网络一个 UDP socket，端口基址可配置（参考实现从 58021 起）
ss -lunp | grep 58021

# 本方案不创建内核对象：以下命令不应出现中继相关条目
ip link show          # 没有它创建的 WireGuard 接口
ip rule show          # 没有它创建的路由规则
nft list ruleset      # 没有它创建的 nftables 表

# 真正的证据在成员侧：握手、endpoint 与 transfer 计数
wg show               # 在成员上执行
```

以上命令用来验证"中继不创建内核对象"这条设计边界；若出现相关条目，先确认来源（历史残留或宿主机上的其它软件）。

丢弃原因每 15s 汇总成一条 debug 日志（无增量则静默，"静默即无丢弃"）：

```
switch network <networkID>: dropped unknown_destination=3 ratelimit=120 ...
```

| 原因 | 含义 |
|---|---|
| `unknown_destination` | 握手的 mac1 不对应任何成员：key 错误，或成员列表未同步 |
| `destination_without_endpoint` | 目标成员还没被观察通道报告端点（如刚上线尚未握手） |
| `unknown_index` | `receiver_index` 不在会话表：交换机重启、会话老化，等客户端重协商即可自愈 |
| `ratelimit` | 该成员被令牌桶限速 |
| `unknown_type` / `malformed_*` | 不是合法的 WireGuard 报文 |

仲裁否决的握手单列计数（见 1.3），不计入 dropped。

需要信封级证据时，打开按网络抓包（默认关闭）：把抓包目录（`pcap_dir`）指向一个可写路径即可；每网络写入 `<networkID>.pcap`，满 64 MiB 轮转到 `<networkID>.1.pcap`，只保留两份。文件里是进出交换机的 WG 报文原始字节，带成员私钥时可在 Wireshark 中解密。

## 相关阅读

- [WireGuard relay 转发之一：内核 ip_forward 与 nftables 的 forward 链](./how-relay-wg-kernel-forward.md)
- [WireGuard relay 转发之二：用 eBPF 在 TC 入口重定向数据包](./how-relay-wg-ebpf-forward.md)

## 参考

- [WireGuard protocol](https://www.wireguard.com/protocol/) — 消息类型、mac1/mac2 与 index 字段定义
- [WireGuard 白皮书](https://www.wireguard.com/papers/wireguard.pdf) — 握手、keypair 轮换与 `REKEY_AFTER_TIME`
- [wireguard-go](https://github.com/WireGuard/wireguard-go) — 观察设备的实现基础（`conn.Bind`、`device.Device`、`tun.Device`）
- [RFC 7693](https://www.rfc-editor.org/rfc/rfc7693) — BLAKE2（mac1 的哈希算法）
