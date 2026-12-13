# Edge 起動パラメーター

> `edge server start` の引数一覧。型・既定値・許可値/参考値をまとめています。

---

## 📋 概要

Edge サーバーはコマンドライン引数で起動・設定します。起動設定フィールドの実行時の優先順位は次のとおりです。

```
CLI 引数 > 環境変数 > 起動設定 JSON > YAML 設定ファイル > 既定値
```

`--startup.config_b64` または `--startup.config_json` を指定しない場合でも、CLI 引数は YAML 設定より優先されます。起動設定は `.edge_startup.json` にキャッシュされ、新しい設定で上書きされるまで再利用されます。

### 基本例

```bash
# フォアグラウンドで起動
./edge server start --config config.yaml

# デーモンモードで起動
./edge server start --config config.yaml --daemon

# 公開アドレスを指定
./edge server start --config config.yaml --public 203.0.113.1
```

---

## 引数一覧

### グローバル引数

| 引数 | 型 | 既定値 | 許可値 / 参考値 | 説明 |
|------|----|--------|-----------------|------|
| `--data` | string | プラットフォーム既定 | `/var/lib/edge`、`~/.edge` | データディレクトリー |
| `--log-level` | string | `info` | `debug` \| `info` \| `warn` \| `error` | ルートログレベル |

### プロセスとパス

| 引数 | 短縮形 | 型 | 既定値 | 許可値 / 参考値 | 説明 |
|------|--------|----|--------|-----------------|------|
| `--config` | `-c` | string | `~/.yat/config.yml` | `~/.yat/config.yml`、`~/.yat/config.yaml` | 設定ファイル。`.yml` がない場合は `.yaml` にフォールバック |
| `--daemon` | `-d` | bool | `false` | `true` \| `false` | デーモンモードで実行 |
| `--help` | `-h` | bool | `false` | `true` \| `false` | ヘルプを表示 |
| `--pid-file` | | string | プラットフォーム既定 | `/var/lib/edge/RUNNING`、`~/.edge/RUNNING` | PID ファイル |
| `--sock-file` | | string | プラットフォーム既定 | `/var/lib/edge/.edge.sock`、`~/.edge/.edge.sock` | IPC ソケットファイル |

### コアネットワーク

| 引数 | 型 | 既定値 | 許可値 / 参考値 | 説明 |
|------|----|--------|-----------------|------|
| `--public` | string | 空 | `203.0.113.1`、`edge.example.com` | 公開 IP またはドメイン。ポートは付けません |
| `--domain` | string | 空 | `apps.example.com` | HTTP チャネル向けカスタムドメイン |
| `--controller.address` | string | 空 | `captain.yat.io:8808`、`captain.example.com:8808` | Controller サーバーアドレス |
| `--channel.alias_domain_policy` | string | 空 | `disabled` \| `optional` \| `required` | エイリアスドメインポリシー |
| `--tunnel.listen` | string | 空 | `0.0.0.0:9000` | トンネルのリッスンアドレス |
| `--tunnel.max_sessions` | int | `0` | `1000` | 最大セッション数。`0` は設定ファイル値を維持します |

### TLS 証明書

| 引数 | 型 | 既定値 | 許可値 / 参考値 | 説明 |
|------|----|--------|-----------------|------|
| `--tunnel.tls.ca` | string | 空 | `/etc/yat/edge/ca.crt` | TLS CA 証明書のパス |
| `--tunnel.tls.cert` | string | 空 | `/etc/yat/edge/server.crt` | TLS サーバー証明書のパス |
| `--tunnel.tls.key` | string | 空 | `/etc/yat/edge/server.key` | TLS サーバー秘密鍵のパス |

### HTTP チャネル

| 引数 | 型 | 既定値 | 許可値 / 参考値 | 説明 |
|------|----|--------|-----------------|------|
| `--channel.http.enable` | bool | `true` | `true` \| `false` | HTTP チャネル/プロキシーを有効化 |
| `--channel.http.port` | uint16 | `0` | `80` | HTTP プロキシーポート |
| `--channel.https.port` | uint16 | `0` | `443` | HTTPS プロキシーポート |
| `--channel.http.addr` | string | 空 | `:80`、`127.0.0.1:8080` | HTTP プロキシーのリッスンアドレス |
| `--channel.http.timeout` | duration | `0` | `30s` | HTTP プロキシーのリクエストタイムアウト |
| `--channel.http.buffer` | string | 空 | `16K`、`1M` | HTTP チャネルの読み取りバッファーサイズ（K/M 接尾語対応） |
| `--channel.http.buffer.lock` | bool | `false` | `true` \| `false` | バッファーを固定サイズにし、動的ウィンドウを無効化 |
| `--channel.http.eager_start` | bool | `false` | `true` \| `false` | 起動時に HTTP プロキシーを開始 |

### TCP / UDP チャネル

| 引数 | 型 | 既定値 | 許可値 / 参考値 | 説明 |
|------|----|--------|-----------------|------|
| `--channel.tcp.enable` | bool | `true` | `true` \| `false` | TCP チャネルを有効化 |
| `--channel.tcp.port_min` | uint16 | `0` | `30000` | TCP ポート範囲の開始 |
| `--channel.tcp.port_max` | uint16 | `0` | `40000` | TCP ポート範囲の終了 |
| `--channel.udp.enable` | bool | `true` | `true` \| `false` | UDP チャネルを有効化 |
| `--channel.udp.port_min` | uint16 | `0` | `30000` | UDP ポート範囲の開始 |
| `--channel.udp.port_max` | uint16 | `0` | `40000` | UDP ポート範囲の終了 |

### WireGuard

| 引数 | 型 | 既定値 | 許可値 / 参考値 | 説明 |
|------|----|--------|-----------------|------|
| `--channel.wireguard.enable` | bool | `true` | `true` \| `false` | WireGuard ハンドラーを有効化 |
| `--channel.wireguard.relay_enabled` | bool | `false` | `true` \| `false` | relay 対応ネットワーク向けに Edge ホスト型 WireGuard relay ランタイムを有効化 |
| `--channel.wireguard.public_endpoint` | string | 空 | `203.0.113.1`、`edge.example.com` | WireGuard relay の公開アドレス。ポートなし。既定は `--public` / `node.public_address` |

### P2P

| 引数 | 型 | 既定値 | 許可値 / 参考値 | 説明 |
|------|----|--------|-----------------|------|
| `--channel.p2p.udp_addr` | string | 空 | `0.0.0.0:9000` | P2P UDP リッスンアドレス。空でなければ P2P を有効化します |
| `--server.capabilities.auto_enable` | bool | `true` | `true` \| `false` | クライアント能力に応じてサービスを自動有効化 |
| `--server.capabilities.p2p` | bool | `true` | `true` \| `false` | P2P 機能を有効化 |

### トンネル制限

| 引数 | 型 | 既定値 | 許可値 / 参考値 | 説明 |
|------|----|--------|-----------------|------|
| `--tunnel.limits.max_per_session` | int | `0` | `0`、`5`、`10` | ユーザーセッションごとのトンネル定義上限。`0=無制限`。負値は `0` に正規化 |
| `--tunnel.limits.max_total` | int | `0` | `0`、`1000` | この Edge のトンネル定義合計上限。`0=無制限`。負値は `0` に正規化 |

<a id="edge-start-cert-algorithm"></a>

### 証明書と CSR

> ⭐ 重要な引数: **`--cert.algorithm`**

| 引数 | 型 | 既定値 | 許可値 / 参考値 | 説明 |
|------|----|--------|-----------------|------|
| **`--cert.algorithm`** | string | 空 | `rsa4096` \| `mldsa87` \| `dual` | 証明書アルゴリズムモード。空を明示指定するとエラー |
| `--csr.forwarder.enable` | bool | `true` | `true` \| `false` | CSR フォワーダーを有効化 |
| `--csr.forwarder.subca_serial` | string | 空 | サブ CA シリアル | CSR フォワーダー用サブ CA シリアル |

### ログ

| 引数 | 型 | 既定値 | 許可値 / 参考値 | 説明 |
|------|----|--------|-----------------|------|
| `--log.output` | log_output | 空 | `console` \| `file` | ログ出力モード。未指定時、`edge server start` は既定で `file` を使います |
| `--log.file` | string | 空 | `/var/log/edge.log` | `--log.output=file` 時のログファイル |
| `--log.level` | string | 空 | `debug` \| `info` \| `warn` \| `error` \| `fatal` \| `panic` | デプロイ用ログレベル。グローバル既定は `info` |

### 診断

| 引数 | 型 | 既定値 | 許可値 / 参考値 | 説明 |
|------|----|--------|-----------------|------|
| `--pprof-addr` | string | 空 | `127.0.0.1:6060` | pprof HTTP リッスンアドレス。空なら無効 |

### 起動設定の注入

| 引数 | 型 | 既定値 | 許可値 / 参考値 | 説明 |
|------|----|--------|-----------------|------|
| `--startup.config_b64` | string | 空 | Base64 エンコード JSON | 起動設定。通常は Captain から配信されます |
| `--startup.config_json` | string | 空 | 生 JSON | 起動設定 |

この 2 つの起動設定引数は同時に指定できません。

---

## 起動設定 JSON

注入する JSON は `config.StartupParams` スキーマに従います。環境変数 `CONTROLLER_ADDRESS`、`TUNNEL_LISTEN`、`PUBLIC_ADDRESS` は JSON の対応値を上書きし、明示的な CLI 引数はさらに優先されます。公開アドレスの解決では、`PUBLIC_IP`、`--public`、`node.public_address` の順に優先されます。

```json
{
  "controller": { "address": "captain.yat.io:8808" },
  "node": {
    "public_address": "203.0.113.1",
    "scope": "private",
    "cert_algorithm": "rsa4096"
  },
  "tunnel": {
    "listen": "0.0.0.0:9000",
    "max_sessions": 1000,
    "limits": { "max_per_session": 5, "max_total": 1000 },
    "tls": { "ca": "", "cert": "", "key": "" }
  },
  "channel": {
    "custom_domain": "",
    "alias_domain_policy": "optional",
    "http": {
      "enable": true,
      "port": 80,
      "addr": "",
      "timeout": "30s",
      "buffer": "16K",
      "buffer_lock": false,
      "eager_start": false
    },
    "https": { "port": 443 },
    "tcp": { "enable": true, "port_min": 30000, "port_max": 40000 },
    "udp": { "enable": true, "port_min": 30000, "port_max": 40000 },
    "wireguard": {
      "enable": true,
      "relay_enabled": true,
      "public_endpoint": "203.0.113.1"
    },
    "p2p": { "udp_addr": "" }
  },
  "server": {
    "capabilities": { "auto_enable": true, "p2p": true }
  }
}
```

`node.scope` と `node.type` は相互のエイリアスとして扱えますが、競合は許可されません。指定できる値は `private`、`public`、`shared` です。

---

## 🔗 関連ドキュメント

- [Edge サーバー管理](./management.md) - Edge のデプロイと管理
- [設定リファレンス](./config-reference.md) - YAML 設定の完全なリファレンス
- [WireGuard ネットワーク](../wireguard-networking.md) - WireGuard の詳細設定

---
*MarMesh Team*
