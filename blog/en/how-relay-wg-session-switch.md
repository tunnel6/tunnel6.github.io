---
title: "WireGuard relay forwarding, part 3: the session switch that forwards without decapsulation"
date: 2026-12-15
author: MarMesh Team
description: "A WireGuard relay that never decapsulates: mac1 reverse lookup picks the handshake target, receiver_index picks the return path, and the relay forwards ciphertext as-is."
excerpt: "A relay can forward without decapsulating: mac1 decides where a handshake goes, receiver_index decides where a packet goes back, and the switch only reads the packet header. Traffic between members stays end-to-end encrypted."
tags:
  - WireGuard
  - Relay
  - Session switch
  - Cross-site networking
publish: true
layout: doc
sidebar: true
aside: false
pageClass: blog-post
---

[Part 1](./how-relay-wg-kernel-forward.md) and [part 2](./how-relay-wg-ebpf-forward.md) both rest on the same premise: the relay **decapsulates**. It terminates the WireGuard tunnel, decrypts, forwards at L3 by the inner destination address, and encrypts again before sending. That means the relay can see inner plaintext and must sit in a trusted position. For a self-hosted relay, the node is in the deployer's own hands, so that trust assumption is controllable.

This article describes a different relay data-plane design: the relay does not decapsulate. It terminates no WireGuard tunnel, decrypts nothing, creates no WG interface, and writes no routing table or nftables rules. It reads just two header fields—`mac1` and `receiver_index`—and hands the ciphertext from one member to another **unchanged**:

```
Member A                                Relay node (self-hosted)                    Member B
ciphertext: A derives mac1 from B's static public key
  │ UDP 58021
  ├─────────────→  switch: mac1 reverse lookup = B  ─────────────────────────→  B
  │                forwarded unchanged after the lookup; no decryption, no rewrite
  └←────────────  switch: receiver_index session lookup = A  ←────────────────  reply
```

`mac1` appears only in handshake messages. It is a keyed BLAKE2s-128 over the message prefix, using a key derived from the receiver's static public key; `receiver_index` is the session index the receiver picks locally, and it appears in responses, cookie replies, and data messages. mac1 answers "who should get this handshake"; receiver_index answers "who should get this packet back". NAT only requires replies to come from the same port the request was sent to, and these two fields supply exactly the information that addressing needs.

Scope first: this article covers the relay data plane only. It does not bind itself to a particular control plane, client, or deployment model—how members are distributed, and how direct versus relayed paths are chosen, do not change this forwarding logic. It only requires clients to honor the few configuration contracts in section 3.

You need to know WireGuard's peer, AllowedIPs, and the rough handshake flow to follow along; you do not need the implementation details from the previous two articles.

## 1. The four message types the switch must recognize

WireGuard's message type is given by the first 4 bytes (little-endian). The switch handles only the handshake and data types; everything else is dropped (`unknown_type`):

| Type | Name | Length | Key field offsets (bytes) |
|---|---|---|---|
| 1 | Handshake Initiation | 148 | `sender_index`[4:8], `mac1`[116:132] |
| 2 | Handshake Response | 92 | `sender_index`[4:8], `receiver_index`[8:12], `mac1`[60:76] |
| 3 | Cookie Reply | 80 | `receiver_index`[4:8], `mac1`[64:80] |
| 4 | Transport Data | ≥32 | `receiver_index`[4:8] |

Handling for each type, as equivalent pseudocode (the real implementation is a switch branching on type, guarded by one exchange lock):

```text
onPacket(src, b):
  case 1 Handshake Initiation:
    the message index belongs to a local observation device, or mac1 points at the relay's own public key → deliver to observation device
    dst := mac1 reverse lookup (check the source-address hint first; on a miss, try every member)
    dst == nil                    → drop("unknown_destination")
    dst has no known endpoint yet → drop("destination_without_endpoint")
    pending[sender_index] = {from: src, to: dst}
    sessions[sender_index] = {owner: initiator, peer: dst}
    send(dst.endpoint, b)

  case 2 Handshake Response:
    init := pending[receiver_index]
    init == nil                   → drop("unknown_index")
    write two session entries: sender_index belongs to the responder, receiver_index to the initiator (the key's owner is the session's owner)
    delete pending; send(init.fromAddr, b)

  case 3 Cookie Reply / case 4 Transport Data:
    receiver_index belongs to a local observation device → deliver to observation device
    sess := sessions[receiver_index]
    sess == nil                   → drop("unknown_index")
    send(sess.owner.endpoint, b)
```

Three tables plus one cache hold the switch's entire state:

| Table | Key | Value | Lifetime |
|---|---|---|---|
| `pending` | initiator's `sender_index` | source endpoint, target member | 30s (handshakes retry every 5s) |
| `sessions` | either side's `sender_index` | owner, peer, last activity | 180s (`REJECT_AFTER_TIME`) |
| `localIndexes` | observation device indexes | — | for the life of the observation device's session |
| `hints` | source address | result of the last mac1 reverse lookup | refreshed on every hit; flushed and rebuilt when it exceeds 4× the member count |

### 1.1 Handshake target: mac1 reverse lookup

WireGuard's mac1 is a function of the receiver's public key: key = `BLAKE2s-256("mac1----" ‖ receiver public key)`, mac1 = keyed BLAKE2s-128 over the first 116 bytes with that key, yielding 16 bytes. Since mac1 is determined by the target member's public key, the switch can invert the process: precompute the key for every member, compute the mac1 over the first 116 bytes, and compare. The match is the handshake target.

Cost (measured on an Apple M1):

- roughly a few hundred nanoseconds per member per attempt; a full scan of 1024 members is 232 µs/packet in the worst case;
- the switch caches the last hit per source address, so retries and renegotiations from the same address cost one attempt: 457 ns/packet;
- only the first handshake from a new source address pays for a full scan, and handshakes are rare (roughly one per pair every 120s).

mac1 is **routing only**, not authentication. An attacker who forges mac1 can only deliver junk to some member; the target's WireGuard drops it on authentication failure, and the switch rate-limits that member to suppress the traffic.

### 1.2 Return path: receiver_index session lookup

Cookie and data messages carry no mac1, only a `receiver_index`—the session index the **receiver** chose locally. The switch learns two records when a handshake response arrives:

- the response's `sender_index` belongs to the responder: `sessions[sender_index] = {owner: responder, peer: initiator}`
- the response's `receiver_index` belongs to the initiator: `sessions[receiver_index] = {owner: initiator, peer: responder}`

Every packet afterwards is matched by `receiver_index` to find the receiver and is written out. The initiator also writes a `sessions` entry when it sends the initiation, so messages that do not wait for a response, such as cookie replies, are immediately addressable.

A natural consequence: **the session count grows with unordered pairs.** A pair of peers needs one handshake and one keypair, with one index per direction; N members are at most N(N−1)/2 pairs and N(N−1) indexes—half of what an "ordered pair" estimate would give. After an entry ages out, subsequent transport packets become `unknown_index` drops, and the client recovers by re-handshaking.

### 1.3 Crossed handshakes: arbitrate, don't patch

When two peers initiate handshakes toward each other inside the same time window, WireGuard builds a keypair on each side. The side that rekeys last wins; the loser keeps encrypting with a key the other side has already discarded, and that direction keeps dropping until the next rekey (`REKEY_AFTER_TIME` = 120s). In testing, the fastest recovery was 5.2s (running into the 5s handshake retry), and some cases stayed down for more than 14s. The same script reproduces this without the switch on a direct connection, so it is protocol behavior, not a switch defect.

But a relay amplifies the probability: it makes every member directly reachable, so both sides initiate far more often than in direct connections behind NAT. The switch **arbitrates**: when the opposite direction already has an unanswered initiation, the later one is not forwarded and is counted separately as `Arbitrated`, not mixed into `Dropped`.

Three constraints keep arbitration from becoming a problem of its own:

- the window is only 3s—it blocks genuine "simultaneous initiations" without entangling normal retries;
- each pending entry gets to veto only once (the `vetoed` flag is inherited by retries with the same index), so one side retrying continuously cannot permanently starve the other;
- first come, first forwarded—not a deterministic initiator picked by public-key byte order. The loser may send data first, and a public-key rule would still cross; since every packet passes through the same exchange lock, first-come is naturally deterministic.

The cost: when one-way traffic runs into the peer's fresh initiation, it waits at most one extra RTT, with the client's 5s retry as the backstop. Concurrent test cases went from "occasional multi-second stalls" to complete delivery in milliseconds.

### 1.4 Endpoints come only from the observation channel

A UDP source address is only as strong as "can send a packet"; anyone can forge it. If the switch updated member endpoints from transport source addresses, one forged packet could steer a session to an attacker. So the rule is: **the observation channel (plus externally persisted endpoints) is the only authority for endpoints**; source addresses on data packets are never trusted.

That also explains why a member can exist without an endpoint: a member may be registered with an empty endpoint (such members can still be resolved by mac1, so the peer can initiate), and forwarding to them is dropped as `destination_without_endpoint` until the observation channel reports their real address for the first time. The first handshake triggers one delayed re-read after 200ms, cutting the delay from "a new member comes online" to "other members can address it" from a 5s poll to hundreds of milliseconds.

## 2. The observation channel: no decapsulation, but it must know who is online

After the data plane reaches zero decryption, one question remains: who is online, where, and how long since the last handshake? The **observation channel** answers it: one user-space `wireguard-go` device per network, terminating only handshakes and keepalives addressed to the relay itself.

```
member ── handshake / keepalive to the relay ──→ observation device
                                                  │ custom conn.Bind: packets are fed in by the switch (real source endpoint preserved)
                                                  │ custom no-op tun.Device: Read blocks forever, Write drops and counts
                                                  └─ UAPI export: member endpoint, time of last handshake
```

Four details:

- **The device creates no kernel objects.** `conn.Bind` does not listen (the switch owns the port), and `tun.Device` needs no IP and never reads or writes; it is just a WireGuard state machine running in memory.
- **It holds no member private keys.** Sessions between members are end-to-end encrypted; the relay has no private key for either side and needs none. The observation device only handles sessions between members and the relay.
- **Online status and endpoints both come from here.** No handshake for 300s marks a member offline; endpoints are exported through UAPI (text format, same as the kernel), and online status, observed endpoints, and same-NAT detection are all derived from this one source.
- **NAT mappings are kept alive here.** Clients set `PersistentKeepalive = 25` only on the observation peer; data peers use `0`. Every data peer targets the same relay address, so there is exactly one mapping; idle traffic is about 0.04 pps per member, about 4 pps for a 100-member network—O(N) cost, with no O(N²) pairwise heartbeats between members.

One behavior to know up front: **the relay address is not a pingable member address.** Clients put `relay address/32` in the observation peer's AllowedIPs only so that keepalives have somewhere to go; any packet sent to the relay address is discarded on the no-op TUN and gets no reply. Use member addresses for health checks. Likewise, `ip link` and `wg show` on the relay node show no interface—by design, not a failure.

## 3. Client cooperation: AllowedIPs stay fixed; only endpoints move

The switch folds "target identification" and "return identification" into the packets themselves, so client configuration can stay plain WireGuard: one ordinary peer per remote member, plus one observation peer that points only at the relay.

```
peers = member list (excluding self)
  each member: AllowedIPs = [member IP/32] + the member's declared internal prefixes
               endpoint   = direct address or relay address
               PersistentKeepalive = 0

observationPeer = when the relay is available:
  PublicKey   = relay public key
  AllowedIPs  = [relay address/32]
  Endpoint    = relay address
  PersistentKeepalive = 25
```

Two invariants should hold across the client and path management:

- the same prefix always belongs to exactly one peer;
- a peer's AllowedIPs never change during a session; path switching only changes the `endpoint`—prefixes always follow the member that declares them and never move between direct and relayed paths.

To force traffic through the relay, path management can hand out only the relay endpoint and not disclose the peer's real address, making a direct connection physically impossible; when direct is preferred, the relay address serves as a fallback endpoint that takes over when direct fails.

One general reminder: keep the tunnel MTU consistent (the reference implementation uses 1400 and clamps MSS to 1360). Otherwise, mismatched MTUs along the path tend to produce "ping works, large transfers stall."

## 4. Properties and costs

The per-packet processing of the three paths side by side:

```
kernel forwarding (decapsulates): decrypt → ip_rcv → routing and rp_filter → ip_forward → FORWARD(nftables) → ip_output → qdisc → wg_xmit (re-encapsulate)
eBPF forwarding  (decapsulates): decrypt → plaintext reaches TC ingress → bpf_redirect → interface egress qdisc → wg_xmit (re-encapsulate)
session switch   (no decapsulation): ciphertext arrives → read type → look up mac1 / receiver_index → write out on the same socket (unchanged)
```

Properties:

- **Members stay end-to-end encrypted.** The relay only forwards ciphertext and never sees inner plaintext; "trusted relay" is no longer a precondition for forwarding.
- **The relay holds no L3 state for member networks.** No WG interface, no member routes, no `ip rule`, no nftables, no sysctl writes; member networks may overlap each other and cannot conflict with the relay host.
- **Host network software cannot affect it.** No FORWARD chain, no conntrack entries, no sysctl dependencies; rule changes from Docker / ufw / firewalld / EDR do not affect relay traffic.
- **Uninstall and rollback are cheap.** Stopping the process releases all state; there are no kernel objects to clean up.

Costs:

- **Every packet makes one extra pass through user space, and the socket boundary still copies.** The forwarding decision itself is zero-copy and zero-allocation: the hot path reuses one buffer from `ReadFromUDP` through to `WriteToUDP`, copying nothing along the way (0 allocations in the benchmarks); only the handshake path clones small objects such as source addresses, and observation delivery happens only for handshakes and keepalives. What cannot be avoided is the socket boundary copy (one each between kernel and user-space buffers, on receive and send) and the two syscalls; kernel-level zero-copy would require a different data-plane backend such as AF_XDP, at the cost of owning the UDP/IP layer again and reintroducing a kernel dependency. The switch logic itself takes only 26 ns/packet—the lookup is not the bottleneck.
- **Observability lives elsewhere.** There is no kernel interface on the relay; `tcpdump` and `wg show` cannot see relay traffic. Instead there is per-network pcap (synthesizing Ethernet/IPv4/UDP headers, parseable as WireGuard in Wireshark), drop-reason counters, and session statistics. Capture is off by default and enabled per network when debugging.
- **Capacity has hard bounds.** One UDP socket per network, ports 58021–65535, so about 7515 networks per relay process; up to 1024 members per network, with the session count growing as N(N−1) indexes.
- **The relay does no traffic-level operations.** Auditing, DPI, and public egress gateways are out of scope—it cannot see inner IP, by design rather than omission.

Some measured numbers (Apple M1, from the reference implementation's benchmarks and acceptance tests):

| Scenario | Result |
|---|---|
| Steady-state forwarding (128 members) | 26.15 ns/packet, 0 allocations |
| mac1 hit on the source-address hint (1024 members) | 457.5 ns/packet |
| mac1 full scan (1024 members, first packet from a new source) | 232.4 µs/packet, one-time cost |
| Memory (1024 members + 1023 sessions + 1023 pending) | about 974 KiB, about 974 B/member |
| Idle packet rate | about 0.04 pps per member; about 4 pps for a 100-member network |
| 100 members handshaking simultaneously (`-race`) | 38.79 ms / 100 packets, no misdeliveries |

A switch restart clears every session; members recover by handshaking again. A reconnection storm where everyone reconnects at once is the heaviest moment for this table design—schedule deployment windows away from it.

## 5. Assumptions and limits

- **Pure user space, no kernel dependency.** The design uses only UDP sockets and a user-space WireGuard state machine (the observation channel); it creates no kernel objects, and the implementation itself compiles across platforms.
- **Protocol coverage.** It handles WireGuard handshake and transport messages only; it does not parse inner IP, generate ICMP, or carry traffic with other protocol-stack semantics.
- **Capture covers IPv4 endpoints only.** Traffic for IPv6 endpoints is counted as skipped instead of fabricating an incorrect IPv6 header.
- **mac1 reverse lookup is routing, not authentication.** Security ultimately rests on each member's WireGuard authentication and the switch's rate limiting.

## 6. Verification and operations

```bash
# The relay's listening surface: one UDP socket per network, configurable base port (58021 in the reference implementation)
ss -lunp | grep 58021

# This design creates no kernel objects: none of the commands below should show relay-related entries
ip link show          # no WireGuard interface created by it
ip rule show          # no routing rules created by it
nft list ruleset      # no nftables tables created by it

# The real evidence is on the members: handshakes, endpoints, and transfer counters
wg show               # run on a member
```

These commands verify the design boundary "the relay creates no kernel objects"; if related entries appear, check their source first (leftovers from earlier setups, or other software on the host).

Drop reasons are summarized into one debug log line every 15s (silent when there is no change—"silence means no drops"):

```
switch network <networkID>: dropped unknown_destination=3 ratelimit=120 ...
```

| Reason | Meaning |
|---|---|
| `unknown_destination` | the handshake's mac1 matches no member: wrong key, or the member list is out of sync |
| `destination_without_endpoint` | the target member has not been reported by the observation channel yet (for example, it is online but has not handshaked) |
| `unknown_index` | `receiver_index` is not in the session table: switch restart, session aging; the client recovers by renegotiating |
| `ratelimit` | the member is rate-limited by its token bucket |
| `unknown_type` / `malformed_*` | not a valid WireGuard message |

Handshakes vetoed by arbitration are counted separately (see 1.3) and not included in dropped.

When you need envelope-level evidence, turn on per-network capture (off by default): point the capture directory (`pcap_dir`) at a writable path. Each network writes `<networkID>.pcap`, rotating to `<networkID>.1.pcap` at 64 MiB, keeping only two files. The files hold the raw WG bytes entering and leaving the switch, and Wireshark can decrypt them given member private keys.

## Related reading

- [WireGuard relay forwarding, part 1: kernel ip_forward and the nftables forward chain](./how-relay-wg-kernel-forward.md)
- [WireGuard relay forwarding, part 2: redirecting packets at TC ingress with eBPF](./how-relay-wg-ebpf-forward.md)

## References

- [WireGuard protocol](https://www.wireguard.com/protocol/) — message types, mac1/mac2, and index field definitions
- [WireGuard paper](https://www.wireguard.com/papers/wireguard.pdf) — handshakes, keypair rotation, and `REKEY_AFTER_TIME`
- [wireguard-go](https://github.com/WireGuard/wireguard-go) — the basis for the observation device (`conn.Bind`, `device.Device`, `tun.Device`)
- [RFC 7693](https://www.rfc-editor.org/rfc/rfc7693) — BLAKE2 (the hash behind mac1)
