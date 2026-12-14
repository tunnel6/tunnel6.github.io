---
title: "WireGuard relay 転送 その3: デカプセル化せずに転送するセッションスイッチ"
date: 2026-12-15
author: MarMesh Team
description: "デカプセル化しない WireGuard relay の実装。mac1 の逆引きで handshake の宛先を決め、receiver_index で復路を決め、relay は暗号文をそのまま転送します。"
excerpt: "relay はデカプセル化しなくても転送できます。mac1 が handshake の宛先を決め、receiver_index がパケットの戻り先を決め、スイッチはヘッダーだけを読みます。メンバー間のトラフィックはエンドツーエンドで暗号化されたままです。"
tags:
  - WireGuard
  - Relay
  - セッションスイッチ
  - 拠点間接続
publish: true
layout: doc
sidebar: true
aside: false
pageClass: blog-post
---

[その1](./how-relay-wg-kernel-forward.md)と[その2](./how-relay-wg-ebpf-forward.md)は同じ前提に立っています。relay は**デカプセル化**します。WireGuard トンネルを終端し、復号し、内側の宛先アドレスで L3 転送し、再び暗号化して送り出します。つまり relay は内側の平文を見ることができ、信頼できる位置にいる必要があります。自前でホストする relay では、ノードはデプロイした本人の管理下にあり、この信頼前提は制御可能です。

この記事で扱うのは別の relay データプレーン設計です。relay はデカプセル化しません。WireGuard トンネルを一切終端せず、復号もせず、WG インターフェースも作らず、ルーティングテーブルも nftables も書かず、ヘッダー内の 2 つのフィールド —— `mac1` と `receiver_index` —— だけを読み、暗号文を**そのまま**あるメンバーから別のメンバーへ渡します:

```
メンバー A                               relay ノード（自前ホスト）                     メンバー B
暗号文: A が B の静的な公開鍵で mac1 を導出
  │ UDP 58021
  ├─────────────→  スイッチ: mac1 の逆引き = B  ───────────────────────────────→  B
  │                参照後もそのまま書き出し。復号なし、書き換えなし
  └←────────────  スイッチ: receiver_index のセッション検索 = A  ←───────────────  応答
```

`mac1` は handshake メッセージにだけ現れます。受信側の静的公開鍵から導いた鍵でメッセージ先頭部分に計算する keyed BLAKE2s-128 です。`receiver_index` は受信側がローカルに選ぶセッションインデックスで、応答、cookie reply、データメッセージに現れます。mac1 は「この handshake を誰に送るか」、receiver_index は「このパケットを誰に返すか」に答えます。NAT が要求するのは、要求を送ったのと同じポートから応答が出ることだけで、この 2 つのフィールドがアドレス指定に必要な情報をちょうど補います。

スコープを先に明確にします。この記事は relay のデータプレーンだけを扱います。特定のコントロールプレーン、クライアント、デプロイ方式には依存しません —— メンバーをどう配布するか、直接接続と relay のどちらを使うかをどう決めるかは、この転送ロジックに影響しません。クライアントが第 3 節の設定契約を満たすことだけを要求します。

読むには WireGuard の peer、AllowedIPs、handshake の流れをざっくり知っていれば十分で、前の 2 記事の実装詳細は不要です。

## 1. スイッチが扱う四つのメッセージ種別

WireGuard のメッセージ種別は先頭 4 バイト（リトルエンディアン）にあります。スイッチが処理するのは handshake とデータの 4 種だけで、それ以外はすべて破棄します（`unknown_type`）:

| 種別 | 名称 | 長さ | 主要フィールドのオフセット（バイト） |
|---|---|---|---|
| 1 | Handshake Initiation | 148 | `sender_index`[4:8]、`mac1`[116:132] |
| 2 | Handshake Response | 92 | `sender_index`[4:8]、`receiver_index`[8:12]、`mac1`[60:76] |
| 3 | Cookie Reply | 80 | `receiver_index`[4:8]、`mac1`[64:80] |
| 4 | Transport Data | ≥32 | `receiver_index`[4:8] |

各処理の等価な擬似コード（実装は種別で分岐する switch で、全体を 1 つのロックで保護します）:

```text
onPacket(src, b):
  case 1 Handshake Initiation:
    メッセージの index がローカルの観察デバイスに属する、または mac1 が relay 自身の公開鍵を指す → 観察デバイスへ渡す
    dst := mac1 の逆引き（まず送信元アドレスのヒントを検索し、外れたら全メンバーを試す）
    dst == nil                     → drop("unknown_destination")
    dst にまだ endpoint がない    → drop("destination_without_endpoint")
    pending[sender_index] = {from: src, to: dst}
    sessions[sender_index] = {owner: 開始側, peer: dst}
    send(dst.endpoint, b)

  case 2 Handshake Response:
    init := pending[receiver_index]
    init == nil                    → drop("unknown_index")
    セッションを 2 件書く: sender_index は応答側、receiver_index は開始側に属する（鍵の持ち主がセッションの owner）
    pending を削除; send(init.fromAddr, b)

  case 3 Cookie Reply / case 4 Transport Data:
    receiver_index がローカルの観察デバイスに属する → 観察デバイスへ渡す
    sess := sessions[receiver_index]
    sess == nil                    → drop("unknown_index")
    send(sess.owner.endpoint, b)
```

3 つのテーブルと 1 つのキャッシュがスイッチの全状態です:

| テーブル | キー | 値 | 寿命 |
|---|---|---|---|
| `pending` | 開始側の `sender_index` | 送信元 endpoint、宛先メンバー | 30s（handshake は 5s ごとに再試行） |
| `sessions` | どちらかの `sender_index` | owner、peer、最終アクティビティ | 180s（`REJECT_AFTER_TIME`） |
| `localIndexes` | 観察デバイスの index | — | 観察デバイスのセッションが続く間 |
| `hints` | 送信元アドレス | 直近の mac1 逆引きの結果 | ヒットのたびに更新。メンバー数の 4 倍を超えたらクリアして再構築 |

### 1.1 handshake の宛先: mac1 の逆引き

WireGuard の mac1 は受信側の公開鍵の関数です。鍵 = `BLAKE2s-256("mac1----" ‖ 受信側公開鍵)`、mac1 = その鍵で先頭 116 バイトに計算した keyed BLAKE2s-128（出力 16 バイト）。mac1 が宛先メンバーの公開鍵で決まる以上、スイッチは逆にたどれます。各メンバーの鍵を事前計算し、先頭 116 バイトの mac1 を計算して比較し、一致した相手が handshake の宛先です。

コスト（Apple M1 実測）:

- メンバー 1 件あたり 1 回の試算に数百ナノ秒。1024 メンバーの全走査は最悪 232 µs/パケット。
- スイッチは送信元アドレスごとに直近のヒットをキャッシュするので、同じアドレスからの再送や再ネゴシエーションは 1 回の試算で済みます: 457 ns/パケット。
- 全走査を払うのは新しい送信元アドレスの最初の handshake だけで、handshake 自体の頻度は低い（peer ペアあたり約 120s に 1 回）。

mac1 は**経路選択**のためだけに使い、認証には使いません。mac1 を偽造した攻撃者ができるのは、いずれかのメンバーにごみを届けることだけです。宛先の WireGuard は認証失敗で破棄し、スイッチはそのメンバーへのレート制限で抑え込みます。

### 1.2 復路の宛先: receiver_index のセッション検索

cookie とデータのメッセージは mac1 を運ばず、`receiver_index` だけを持ちます —— **受信側**がローカルに選んだセッションインデックスです。スイッチは handshake 応答が届いたときに 2 件のレコードを学びます:

- 応答の `sender_index` は応答側に属する: `sessions[sender_index] = {owner: 応答側, peer: 開始側}`
- 応答の `receiver_index` は開始側に属する: `sessions[receiver_index] = {owner: 開始側, peer: 応答側}`

以降のパケットはすべて `receiver_index` で検索して受信側を見つけ、書き出します。開始側も initiation 送信時に `sessions` のエントリを先に書くので、cookie reply のような「応答を待たない」メッセージも即座に宛先指定できます。

自然な帰結として、**セッション数は順序のないペア数で増えます。** peer ペアは handshake 1 回と keypair 1 組だけを必要とし、方向ごとに index を 1 つ持ちます。N メンバーなら最大で N(N−1)/2 ペア、N(N−1) index で、「順序付きペア」で見積もった場合の半分です。エントリが古くなると、その後の transport は `unknown_index` として破棄され、クライアントが再 handshake して自然に回復します。

### 1.3 クロス handshake: 修正ではなくアービトレーション

同じ時間窓で 2 つの peer が互いに handshake を開始すると、WireGuard は両側にそれぞれ keypair を作ります。最後に rekey した側が勝ち、負けた側は相手がすでに捨てた鍵で暗号化し続け、その方向は次の rekey（`REKEY_AFTER_TIME` = 120s）まで落ち続けます。実測では最短 5.2s で回復（5s の handshake 再送と衝突）、14s 以上回復しない例もありました。同じスクリプトはスイッチなしの直接接続でも再現するので、これはプロトコルの挙動であり、スイッチの欠陥ではありません。

しかし relay はこの確率を増幅します。全メンバーが直接到達可能になり、NAT 背後の直接接続よりはるかに頻繁に双方が同時に開始するからです。スイッチはこれに対して**アービトレーション**を行います。逆方向に未応答の initiation がすでにある場合、後から来た方は転送せず、`Arbitrated` として別に数え、`Dropped` には混ぜません。

3 つの制約が、アービトレーション自体を新しい問題にしないようにします:

- 窓は 3s だけ。本当の「同時開始」だけを止め、通常の再送とは絡まない。
- 各 pending が拒否権を行使できるのは 1 回だけ（`vetoed` フラグは同じ index の再送が引き継ぐ）。片側が再試行し続けても、もう片側を永久に締め出すことはない。
- 公開鍵のバイト順で決まった開始側を選ぶのではなく、先着順。負ける側が先にデータを送ることもあり、公開鍵の規則でも結局はクロスする。すべてのパケットが同じロックを通るので、先着順は自然に決定的です。

代償は、単方向のトラフィックが相手の開始直後の handshake とぶつかったとき、最大で RTT 1 つ分余計に待つことです。クライアントの 5s 再送が最後の支えになります。これにより同時実行のケースは「たまに数秒止まる」から「ミリ秒で全数到達」になりました。

### 1.4 endpoint は観察チャネルからのみ

UDP の送信元アドレスが示せるのは「パケットを送れる」という強度だけです。誰でも偽造できます。スイッチが transport の送信元アドレスでメンバーの endpoint を更新するなら、偽造パケット 1 つでセッションを攻撃者へ誘導できてしまいます。したがって原則はこうです。**endpoint の唯一の権威は観察チャネル（および外部に永続化された endpoint）**で、データパケットの送信元アドレスは一切採用しません。

これは、メンバーが最初から endpoint を持たないことを許す理由にもなります。登録時に endpoint を空にでき（そのメンバーも mac1 で解決でき、相手から開始できます）、転送時は `destination_without_endpoint` として破棄します。観察チャネルが初めて実際のアドレスを報告するまで続きます。最初の handshake が 200ms の遅延再読み込みを 1 回だけ発火させ、「新しいメンバーがオンラインになる」から「他のメンバーから宛先指定できる」までの遅延を 5s ポーリングから数百ミリ秒に短縮します。

## 2. 観察チャネル: デカプセル化せずに、誰がオンラインかを知る

データプレーンの復号がゼロになったあと、残る問いは「誰が、どこで、最後の handshake からどれだけ経ったか」です。これを担うのが**観察チャネル**です。ネットワークごとに 1 つのユーザー空間 `wireguard-go` デバイスで、relay 自身宛ての handshake と keepalive だけを終端します。

```
メンバー ── relay 宛ての handshake / keepalive ──→ 観察デバイス
                                                   │ 独自 conn.Bind: パケットはスイッチが渡す（実際の送信元 endpoint を保持）
                                                   │ 独自 no-op tun.Device: Read は永久にブロック、Write は破棄してカウント
                                                   └─ UAPI エクスポート: メンバーの endpoint、最終 handshake 時刻
```

4 つのポイント:

- **デバイスはカーネルオブジェクトを作りません。** `conn.Bind` は listen しない（ポートはスイッチが持つ）。`tun.Device` は IP を必要とせず、読み書きもしない。メモリ上で動く WireGuard ステートマシンにすぎない。
- **メンバーの秘密鍵を保持しません。** メンバー間のセッションはエンドツーエンドで暗号化されており、relay はどちらの秘密鍵も持たず、必要ともしない。観察デバイスが扱うのはメンバーと relay の間のセッションだけ。
- **オンライン状態と endpoint はどちらもここから来ます。** 300s を超えて handshake がないとオフライン判定。endpoint は UAPI（カーネルと同じテキスト形式）でエクスポートされ、オンライン状態、観測 endpoint、同一 NAT 判定などはすべてこの 1 つのソースから導出されます。
- **NAT マッピングはここで維持されます。** クライアントは観察 peer にのみ `PersistentKeepalive = 25` を設定し、データ peer はすべて `0`。データ peer の宛先はすべて同じ relay アドレスなので、マッピングは 1 つだけ。アイドル時の流量はメンバーあたり約 0.04 pps、100 メンバーのネットワークで約 4 pps —— コストは O(N) で、メンバー間の O(N²) の相互ハートビートはありません。

ひとつ先に知っておくべき挙動があります。**relay アドレスは ping できるメンバーアドレスではありません。** クライアントが観察 peer の AllowedIPs に `relay アドレス/32` を入れるのは、keepalive の送り先を作るためだけです。relay アドレス宛てのパケットは no-op TUN で破棄され、応答はありません。ヘルスチェックにはメンバー間のアドレスを使ってください。同様に、relay ノード上の `ip link` や `wg show` にインターフェースが見えないのは設計どおりで、故障ではありません。

## 3. クライアント側の協力: AllowedIPs は固定、変わるのは endpoint だけ

スイッチは「宛先の識別」と「復路の識別」をパケット自体に畳み込んだので、クライアント設定はごく普通の WireGuard の形のままで済みます。リモートメンバーごとに通常の peer を 1 つ、そして relay だけを向く観察 peer を 1 つです。

```
peers = メンバー一覧（自分を除く）
  各メンバー: AllowedIPs = [メンバー IP/32] + そのメンバーが宣言した内部プレフィックス
              endpoint   = 直接接続先アドレスまたは relay アドレス
              PersistentKeepalive = 0

observationPeer = relay が利用可能なとき:
  PublicKey   = relay の公開鍵
  AllowedIPs  = [relay アドレス/32]
  Endpoint    = relay アドレス
  PersistentKeepalive = 25
```

クライアントと経路管理を通じて守るべき 2 つの不変条件:

- 同じプレフィックスは常に 1 つの peer だけに属する。
- peer の AllowedIPs はセッション中に変わらない。経路の切り替えが変えるのは `endpoint` だけ —— プレフィックスは常にそれを宣言するメンバーに従い、直接接続と relay の間を移動しない。

強制的に relay 経由にする場合、経路管理は relay の endpoint だけを配布し、相手の実アドレスを開示しなければ、クライアントは物理的に直接接続できません。直接接続を優先する場合は、relay アドレスを fallback endpoint として、直接接続が失敗したときに切り替えます。

一般的な注意: トンネルの MTU は統一してください（参考実装は 1400、MSS は 1360 に clamp）。経路上で MTU が食い違うと、「ping は通るのに大きな転送が止まる」状態になりがちです。

## 4. 特性と代償

3 つの経路の 1 パケットあたりの処理を並べます:

```
カーネル転送（デカプセル化が必要）: 復号 → ip_rcv → ルーティングと rp_filter → ip_forward → FORWARD(nftables) → ip_output → qdisc → wg_xmit（再カプセル化）
eBPF 転送  （デカプセル化が必要）: 復号 → 平文が TC ingress に到着 → bpf_redirect → インターフェース出口 qdisc → wg_xmit（再カプセル化）
セッションスイッチ（デカプセル化なし）: 暗号文が到着 → 種別を読む → mac1 / receiver_index を検索 → 同じ socket から書き出す（そのまま）
```

特性:

- **メンバー間はエンドツーエンドで暗号化されたまま。** relay は暗号文を運ぶだけで、内側の平文は見えません。「信頼できる relay」は転送の前提ではなくなりました。
- **relay はメンバーネットワークの L3 状態を持ちません。** WG インターフェースなし、メンバーのルートなし、`ip rule` なし、nftables なし、sysctl の書き込みなし。メンバーネットワーク同士は重複してもよく、relay ホストとも衝突しません。
- **ホスト上のネットワークソフトウェアは影響しません。** FORWARD チェーンなし、conntrack エントリなし、sysctl 依存なし。Docker / ufw / firewalld / EDR のルール変更は relay トラフィックに影響しません。
- **アンインストールとロールバックが安い。** プロセスを止めれば全状態が解放されます。片付けるべきカーネルオブジェクトはありません。

代償:

- **パケットごとにユーザー空間の往復が 1 回増え、socket 境界には依然としてコピーがあります。** 転送判断そのものは zero-copy かつアロケーションなしです。ホットパスは 1 つのバッファを `ReadFromUDP` から `WriteToUDP` まで使い切り、その間は何もコピーしません（ベンチマークでは 0 アロケーション）。コピーが起きるのは送信元アドレスのような小さいオブジェクトを clone する handshake 経路だけで、観察チャネルへの引き渡しも handshake と keepalive に限られます。避けられないのは socket 境界の受信・送信コピー（カーネルバッファとユーザー空間バッファの間でそれぞれ 1 回）と 2 回のシステムコールです。カーネルレベルの zero-copy にするなら AF_XDP のようなデータプレーンバックエンドに替える必要があり、UDP/IP 層を自分で持つこととカーネル依存の再導入が代償になります。スイッチのロジック自体は 26 ns/パケットで、ボトルネックは検索ではありません。
- **可観測性は別の場所にあります。** relay にカーネルインターフェースはなく、`tcpdump` や `wg show` では relay トラフィックが見えません。代わりに、ネットワークごとの pcap（Ethernet/IPv4/UDP ヘッダーを合成し、Wireshark で WireGuard として解析可能）、破棄理由のカウンタ、セッション統計があります。キャプチャは既定でオフで、必要になったネットワークだけオンにします。
- **容量には明確な境界があります。** ネットワークごとに UDP socket 1 つ、ポートは 58021–65535 で、relay プロセスあたり最大約 7515 ネットワーク。ネットワークあたりのメンバー上限は 1024 で、セッション数は N(N−1) 個の index として増えます。
- **relay はトラフィックレベルの運用をしません。** 監査、DPI、公衆網の出口ゲートウェイは範囲外です —— 内側の IP が見えないのは設計の結果であり、漏れではありません。

実測値のいくつか（Apple M1。参考実装のベンチマークと受け入れテストより）:

| シナリオ | 結果 |
|---|---|
| 定常転送（128 メンバー） | 26.15 ns/パケット、0 アロケーション |
| 送信元アドレスのヒントで mac1 ヒット（1024 メンバー） | 457.5 ns/パケット |
| mac1 全走査（1024 メンバー、新規送信元の初回パケット） | 232.4 µs/パケット、1 回限りのコスト |
| メモリ（1024 メンバー + 1023 セッション + 1023 pending） | 約 974 KiB、メンバーあたり約 974 B |
| アイドル時のパケットレート | メンバーあたり約 0.04 pps。100 メンバーなら約 4 pps |
| 100 メンバーの同時 handshake（`-race`） | 38.79 ms / 100 パケット、誤配送ゼロ |

スイッチを再起動すると全セッションが消え、メンバーが再 handshake して回復します。全員が一斉に再接続する handshake ストームは、このテーブル構成にとって最も重い瞬間です。デプロイの時間帯はそこを避けてください。

## 5. 前提と制限

- **純粋なユーザー空間で、カーネル依存なし。** 使うのは UDP socket と、ユーザー空間の WireGuard ステートマシン（観察チャネル）だけです。カーネルオブジェクトを作らず、実装自体もクロスプラットフォームでビルドできます。
- **プロトコル範囲。** WireGuard の handshake と transport メッセージだけを扱います。内側の IP は解析せず、ICMP も生成せず、他のプロトコルスタックの意味を持つトラフィックも運びません。
- **キャプチャは IPv4 endpoint のみ。** IPv6 endpoint のトラフィックは skipped として数え、誤った IPv6 ヘッダーを捏造しません。
- **mac1 の逆引きは経路選択であり、認証ではない。** 安全性は最終的に各メンバーの WireGuard 認証とスイッチのレート制限が担います。

## 6. 検証と運用

```bash
# relay の待ち受け面: ネットワークごとに UDP socket 1 つ、ベースポートは設定可能（参考実装は 58021 から）
ss -lunp | grep 58021

# この設計はカーネルオブジェクトを作らない: 以下のコマンドに relay 関連の項目は出ないはず
ip link show          # これが作った WireGuard インターフェースはない
ip rule show          # これが作ったルーティングルールはない
nft list ruleset      # これが作った nftables テーブルはない

# 本当の証拠はメンバー側にある: handshake、endpoint、transfer カウンタ
wg show               # メンバー上で実行
```

これらのコマンドは「relay はカーネルオブジェクトを作らない」という設計上の境界を検証するものです。関連する項目が見えたら、まず出所を確認してください（過去の残骸か、ホスト上の別のソフトウェアです）。

破棄理由は 15s ごとに 1 行の debug ログに集約されます（増分がなければ無音。「無音は破棄なし」の意味です）:

```
switch network <networkID>: dropped unknown_destination=3 ratelimit=120 ...
```

| 理由 | 意味 |
|---|---|
| `unknown_destination` | handshake の mac1 がどのメンバーにも一致しない: 鍵の誤り、またはメンバー一覧が同期していない |
| `destination_without_endpoint` | 宛先メンバーの endpoint がまだ観察チャネルから報告されていない（例: オンラインだがまだ handshake していない） |
| `unknown_index` | `receiver_index` がセッションテーブルにない: スイッチ再起動、セッションの期限切れ。クライアントが再ネゴシエーションして回復する |
| `ratelimit` | そのメンバーがトークンバケットで制限されている |
| `unknown_type` / `malformed_*` | 有効な WireGuard メッセージではない |

アービトレーションで拒否された handshake は別に数え（1.3 参照）、dropped には含まれません。

envelope レベルの証拠が必要なときは、ネットワークごとのキャプチャをオンにします（既定はオフ）。キャプチャディレクトリ（`pcap_dir`）を書き込み可能なパスに向けるだけです。ネットワークごとに `<networkID>.pcap` に書き込み、64 MiB で `<networkID>.1.pcap` にローテーションし、2 ファイルだけ保持します。ファイルにはスイッチを出入りする WG パケットの生バイトが入っており、メンバーの秘密鍵を渡せば Wireshark で復号できます。

## 関連記事

- [WireGuard relay 転送 その1: カーネル ip_forward と nftables forward チェーン](./how-relay-wg-kernel-forward.md)
- [WireGuard relay 転送 その2: eBPF による TC ingress でのパケット redirect](./how-relay-wg-ebpf-forward.md)

## 参考

- [WireGuard protocol](https://www.wireguard.com/protocol/) — メッセージ種別、mac1/mac2、index フィールドの定義
- [WireGuard paper](https://www.wireguard.com/papers/wireguard.pdf) — handshake、keypair のローテーション、`REKEY_AFTER_TIME`
- [wireguard-go](https://github.com/WireGuard/wireguard-go) — 観察デバイスの実装基盤（`conn.Bind`、`device.Device`、`tun.Device`）
- [RFC 7693](https://www.rfc-editor.org/rfc/rfc7693) — BLAKE2（mac1 のハッシュ）
