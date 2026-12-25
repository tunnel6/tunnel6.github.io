# 設定リファレンス

> このページでは、MarMesh Edge Server のデプロイと運用でよく使用する `config.yaml` 設定項目を一覧にしています。正式なテンプレートは Edge リポジトリの `config.example.yaml` です：[tunnel6/edge](https://github.com/tunnel6/edge)。

Standalone と Cloud は同じインストーラーを使用し、既定で `/etc/edge/config.yaml` に設定を書き込みます。設定形式と既定のデプロイ値は同一で、バイナリのダウンロード元と集中連携モデルのみが異なります。

## 設定の読み込み順

優先度が高い順：

1. コマンドラインパラメーター
2. 起動設定の注入（MCP の `--startup.config_json` / `--startup.config_b64`）
3. YAML 設定ファイル
4. バイナリ組み込みの既定値

起動設定の注入を使用する場合、`TUNNEL_LISTEN` と `PUBLIC_ADDRESS` 環境変数で対応するフィールドを上書きできます。一時的なトラブルシューティングにはコマンドラインによる上書きを使用し、永続的な変更は実際に読み込まれる `config.yaml` を編集して `edge.service` を再起動してください。

## 最小構成例

```yaml
node:
  name: "edge"
  public_address: "203.0.113.10"

data_dir: "/var/lib/edge"

tunnel:
  listen: "0.0.0.0:9443"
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
  level: "info"
  file: "/var/log/edge.log"

proxy:
  http:
    enabled: true
    port: 18080
    https_port: 18443
    certificate_source: "upload"
    addr: "0.0.0.0:18080"
    timeout: 30s
    buffer: "16K"
    buffer_lock: false
    eager_start: false
  tcp:
    enabled: true
    port_min: 41000
    port_max: 42000
  udp:
    enabled: true
    port_min: 41000
    port_max: 42000
  wireguard:
    enabled: true
    interface_prefix: "wg-edge0"
    subnet: "10.99.0.1/24"
    listen_port_base: 59021
    key_dir: "/var/lib/edge/wireguard/keys"
    public_endpoint: "203.0.113.10"
    relay_enabled: true

channel:
  base_domain: "apps.example.com"
  custom_domain: ""
  alias_domain_policy: "disabled"
  p2p:
    enabled: false
    udp_addr: ""
```

`channel.base_domain` が空の場合、インストーラーは既定で HTTP/HTTPS プロキシーを無効にします。

## 主な設定項目

| 設定項目 | 説明 |
| --- | --- |
| `node.name` | Edge の表示名。 |
| `node.id` | 通常は空のままにします。Edge が自動生成し、データディレクトリから読み込みます。 |
| `node.zone` | ノードのリージョン識別子。 |
| `node.type` | ノード種別：`private`、`public`、`shared`。 |
| `node.public_address` | プロトコルとポートを含まない公開 IP または DNS 名。 |
| `data_dir` | データディレクトリ。既定値は `/var/lib/edge`。 |
| `tunnel.listen` | クライアントが Edge に接続する Tunnel リスナーアドレス。 |
| `tunnel.max_sessions` | 同時セッションの最大数。 |
| `tunnel.session_timeout` | セッションタイムアウト。 |
| `tunnel.limits.max_per_session` | 1 セッションで許可する Tunnel 数。`0` は無制限。 |
| `tunnel.limits.max_total` | この Edge の Tunnel 総数。`0` は無制限。 |
| `tunnel.tls.ca/cert/key` | 空の場合、データディレクトリ内の Edge CA と TLS マテリアルを使用。 |
| `proxy.http.enabled` | HTTP/HTTPS プロキシーを有効にするか。 |
| `proxy.http.port` | HTTP リスナーポート。 |
| `proxy.http.https_port` | HTTPS リスナーポート。 |
| `proxy.http.addr` | HTTP プロキシーのリスナーアドレス。 |
| `proxy.http.timeout` | HTTP リクエストのタイムアウト。 |
| `proxy.http.buffer` | HTTP 読み取りバッファーサイズ。`K` と `M` の接尾辞に対応。 |
| `proxy.http.buffer_lock` | バッファーをロックし、動的ウィンドウを無効化。 |
| `proxy.http.eager_start` | 起動時に HTTP プロキシーをすぐに開始。 |
| `proxy.http.certificate_source` | HTTPS 証明書の取得元：`dns01` または `upload`。 |
| `proxy.tcp.enabled` | TCP チャネルを有効にするか。 |
| `proxy.tcp.port_min/max` | TCP チャネルのポート範囲。 |
| `proxy.udp.enabled` | UDP チャネルを有効にするか。 |
| `proxy.udp.port_min/max` | UDP チャネルのポート範囲。 |
| `proxy.wireguard.enabled` | WireGuard リレーを有効にするか。 |
| `proxy.wireguard.interface_prefix` | WireGuard インターフェースのプレフィックス。既定のデプロイ値は `wg-edge0`。 |
| `proxy.wireguard.subnet` | WireGuard サブネット。既定のデプロイ値は `10.99.0.1/24`。 |
| `proxy.wireguard.listen_port_base` | WireGuard リレーのリスナー開始ポート。既定のデプロイ値は `59021`。 |
| `proxy.wireguard.key_dir` | WireGuard 鍵ディレクトリ。 |
| `proxy.wireguard.public_endpoint` | ピアに通知するリレーの公開アドレス。 |
| `proxy.wireguard.relay_enabled` | リレー対応ネットワーク向けに Edge リレーを有効にするか。 |
| `channel.base_domain` | HTTP プロキシーのベースドメイン。空の場合、インストーラーは既定で HTTP プロキシーを無効化。 |
| `channel.custom_domain` | カスタムドメイン。実際の証明書と DNS 設計に合わせて設定。 |
| `channel.alias_domain_policy` | `disabled`、`optional`、`required`。 |
| `channel.p2p.enabled` | P2P を有効にするか。 |
| `channel.p2p.udp_addr` | P2P UDP リスナーアドレス。空でない場合に P2P を有効化。 |
| `log.output` | `console` または `file`。 |
| `log.file` | ログファイルパス。 |
| `log.level` | `debug`、`info`、`warn`、`error`、`fatal`、`panic`。 |

## 既定値とポート

インストーラーが生成する既定ポート、WireGuard サブネット、ファイアウォール要件については[デプロイとパラメーター：既定ポートとファイアウォール](./deploy.md#既定ポートとファイアウォール)を参照してください。

インストーラーを使用せず、明示的な設定もない場合、バイナリ組み込みのフォールバックはインストーラーの既定のデプロイ値と異なることがあります。本番環境では常に `/etc/edge/config.yaml` と起動パラメーターの上書きを正とします。

## 設定の変更

```bash
sudo cp /etc/edge/config.yaml /etc/edge/config.yaml.bak
sudoedit /etc/edge/config.yaml
sudo systemctl restart edge
sudo /usr/local/bin/edge server status --config /etc/edge/config.yaml
```

インストーラーを再実行すると旧設定はバックアップされますが、現在のインストールパラメーターから `config.yaml` が再生成されます。アップグレード前にカスタム設定を記録し、アップグレード後に確認してください。詳細は[デプロイとパラメーター：アップグレード](./deploy.md#アップグレード)を参照してください。

## ポート競合

まず `ss` でポート使用状況を確認します：

```bash
ss -H -lntu
```

Tunnel ポート、TCP/UDP 範囲、WireGuard 範囲、有効な HTTP/HTTPS ポートは、他のプロセスと重複してはいけません。MCP の `edge_evaluate_preflight` にプローブ結果を渡し、競合のない `resolved_options` を返させることもできます。

## 関連ドキュメント

- [デプロイとパラメーター](./deploy.md)
- [運用とペアリング](./management.md)
- [WireGuard](./wireguard.md)
- [CLI リファレンス](./cli-reference.md)
