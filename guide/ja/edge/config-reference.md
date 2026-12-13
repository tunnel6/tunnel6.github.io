# Edge 設定リファレンス

> `config.yaml` の主要設定と既定値

## 読み込み順

```
CLI 引数 > 環境変数 > 起動設定 JSON > config.yaml > 既定値
```

明示的な CLI 引数は起動設定や YAML より優先されます。完全な起動引数は [起動パラメーター](./startup-params.md) を参照してください。

## 例

```yaml
node:
  zone: "ap-northeast-1"
  type: "private"
  public_address: "edge.example.com"
  cert_algorithm: ""

controller:
  address: "captain.yat.io:8808"
  heartbeat_interval: 30s
  reconnect_interval: 5s
  tls:
    enabled: true
    ca: ""
    cert: "./certs/edge-tls.crt"
    key: "./certs/edge-tls.key"
  bootstrap:
    registration_secret: ""
    data: "/var/lib/edge"
    client_cert_validity: 8760h

tunnel:
  listen: "0.0.0.0:9000"
  max_sessions: 1000
  session_timeout: 5m
  limits:
    max_per_session: 5
    max_total: 1000
  tls:
    enabled: true
    ca: ""
    cert: ""
    key: ""

log:
  output: "file"
  file: "./certs/edge.log"
  level: "info"

proxy:
  http:
    enabled: true
    port: 80
    https_port: 443
    addr: ""
    timeout: 30s
    buffer: "16K"
    buffer_lock: false
    eager_start: false
  tcp:
    enabled: true
    port_min: 30000
    port_max: 40000
  udp:
    enabled: true
    port_min: 30000
    port_max: 40000
  wireguard:
    enabled: false
    interface: "wg0"
    subnet: "10.0.0.1/24"
    relay_enabled: false
    public_endpoint: ""
  ice:
    enabled: false
    udp_addr: ""

channel:
  custom_domain: ""
  alias_domain_policy: "optional"
  max_channels_per_user: 10
  max_channels_per_session: 10
  max_total_channels: 1000
  max_bandwidth_mbps: 100
  p2p:
    enabled: false
    udp_addr: ""
```

## 主なセクション

### `node`

| キー | 既定値 | 内容 |
|------|--------|------|
| `zone` | `default` | ノードゾーン |
| `type` | `private` | `private` / `public` / `shared` |
| `public_address` | 空 | 公開 IP またはドメイン。ポートは付けません |
| `cert_algorithm` | 空 | `rsa4096` / `mldsa87` / `dual` |

### `controller`

| キー | 既定値 | 内容 |
|------|--------|------|
| `address` | `captain.tunnel6.com:8808` | Captain エンドポイント |
| `tls.enabled` | `true` | TLS を有効化 |
| `bootstrap.registration_secret` | 空 | 空の場合は `EDGE_SECRET` を使用 |
| `bootstrap.data` | プラットフォーム既定 | データディレクトリー |
| `bootstrap.client_cert_validity` | `8760h` | クライアント証明書の有効期限 |

### `tunnel`

| キー | 既定値 | 内容 |
|------|--------|------|
| `listen` | `0.0.0.0:9000` | トンネルのリッスンアドレス |
| `max_sessions` | `1000` | 同時セッション数 |
| `limits.max_per_session` | `0` | ユーザーセッションごとの上限。`0=無制限` |
| `limits.max_total` | `0` | Edge 全体の上限。`0=無制限` |
| `tls.*` | 空 | 未指定時はデータディレクトリー内の証明書を使います |

### `proxy`

| キー | 既定値 | 内容 |
|------|--------|------|
| `http.enabled` / `http.port` / `http.https_port` | `true` / `80` / `443` | HTTP/HTTPS プロキシー |
| `http.buffer` | `16K` | 読み取りバッファー |
| `tcp.enabled` / `tcp.port_min` / `tcp.port_max` | `true` / `30000` / `40000` | TCP ポート範囲 |
| `udp.enabled` / `udp.port_min` / `udp.port_max` | `true` / `30000` / `40000` | UDP ポート範囲 |
| `wireguard.enabled` | `false` | WireGuard 機能 |
| `wireguard.relay_enabled` | `false` | Edge 側 relay |
| `ice.enabled` | `false` | P2P/ICE |

### `channel` と `log`

| キー | 既定値 | 内容 |
|------|--------|------|
| `channel.alias_domain_policy` | `optional` | `disabled` / `optional` / `required` |
| `channel.custom_domain` | 空 | 独自ドメイン |
| `channel.p2p.*` | 空 / `false` | `udp_addr` を設定すると ICE を自動有効化 |
| `log.output` | 空 | `server start` の既定は `file` |
| `log.file` | 空 | `output=file` 時の未指定フォールバックは `/var/log/edge.log` |
| `log.level` | 空 | 未指定時はグローバル既定の `info` |

## 関連資料

- [起動パラメーター](./startup-params.md)
- [CLI リファレンス](./cli-reference.md)
- [WireGuard 設定](./wireguard.md)

---
*MarMesh Team*
