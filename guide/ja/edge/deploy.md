# デプロイとパラメーター

> ユーザーが管理する Linux サーバーに **MarMesh Standalone Edge Server** または **MarMesh Cloud Edge Server** をプライベートデプロイします。両エディションは、インストーラー、デプロイパラメーター、起動パラメーター、パス、ポート、設定形式、`edge.service` が共通です。違いは既定のバイナリ取得元と集中連携モデルのみです。

## 前提条件

- Linux サーバー。パブリック IPv4 アドレスまたはパブリック DNS 名を推奨します。
- 動作している `systemd`。
- `amd64` または `arm64` アーキテクチャ。
- root または `sudo` 権限。
- インストーラーは常に `ss` を必要とします。
- 既定のダウンロード元では `curl` と `sha256sum` が必要です。Standalone で GitHub Actions artifact を解決するには、さらに `jq` と `unzip` が必要です。
- 公開 IP アドレスまたは DNS 名は、スキーム、ポート、パスを含めずに入力してください。

## エディションの選択

- **MarMesh Standalone Edge Server**：集中連携サービスを持たない単一サーバーのプライベートデプロイです。`edge pair` でエンドポイントを手動ペアリングします。既定で GitHub Actions のビルド成果物を使用します。
- **MarMesh Cloud Edge Server**：tunnel6.com のアカウント体系、デバイス間同期、MarMesh クライアントまたはダッシュボードからの管理を利用する集中連携版です。既定で GitHub Releases を使用します。

どちらのエディションもユーザーが管理するサーバー上で動作します。詳しい比較は[エディションの概要](./index.md#_2-つのエディション)を参照してください。

## インストーラーとインストールパス

両エディションは Edge リポジトリの `scripts/install-edge.sh` を使用します：

```bash
curl -fsSL https://raw.githubusercontent.com/tunnel6/edge/github/scripts/install-edge.sh \
  -o install-edge.sh
```

現在のリリースブランチが異なる場合は、対応する Edge リポジトリまたはビルド成果物から `install-edge.sh` を取得してください。インストーラーは次のパスを管理します：

| 項目 | パス |
| --- | --- |
| バイナリ | `/usr/local/bin/edge` |
| 設定 | `/etc/edge/config.yaml` |
| データディレクトリ | `/var/lib/edge` |
| PID ファイル | `/var/lib/edge/RUNNING` |
| IPC Socket | `/var/lib/edge/.edge.sock` |
| ログ | `/var/log/edge.log` |
| systemd サービス | `edge.service` |
| systemd ユニット | `/etc/systemd/system/edge.service` |

::: warning 2 つのエディションは共存できません
両エディションは `edge.service`、`/usr/local/bin/edge`、`/etc/edge`、`/var/lib/edge` を共用します。1 台のサーバーにインストールできるエディションは 1 つだけです。エディションを切り替える前に、サービスを停止し、設定とデータをバックアップして、旧エディションを完全に削除してください。
:::

## Standalone のインストール

```bash
sudo env \
  MAR_MESH_EDITION=standalone \
  MAR_MESH_EDGE_PUBLIC_IP=203.0.113.10 \
  bash ./install-edge.sh
```

既定では、Standalone は `tunnel6/edge` GitHub Actions から、有効期限内でアーキテクチャに一致する最新のビルド成果物を選択します：

| アーキテクチャ | Actions artifact | 展開後のバイナリ |
| --- | --- | --- |
| `amd64` | `dist-linux-amd64` | `edge-linux-amd64` |
| `arm64` | `dist-linux-arm64` | `edge-linux-arm64` |

インストーラーは同じディレクトリにある `.sha256` ファイルでバイナリを検証します。Actions artifact のダウンロードに認証が必要な場合は、対象サーバーの環境で `MAR_MESH_GITHUB_TOKEN` または `GITHUB_TOKEN` を指定してください：

```bash
sudo env \
  MAR_MESH_EDITION=standalone \
  MAR_MESH_EDGE_PUBLIC_IP=203.0.113.10 \
  MAR_MESH_GITHUB_TOKEN=github_pat_xxx \
  bash ./install-edge.sh
```

GitHub Token を MCP に送信しないでください。特定のビルドに固定するには、対象サーバーで `MAR_MESH_EDGE_ARTIFACT_ID` を使用します。

インストール後、[運用とペアリング：ペアリング](./management.md#ペアリング)の手順に従って Standalone の初回ペアリングを完了してください。

## Cloud のインストール

Cloud は Standalone とまったく同じインストールコマンドを使用します。エディションを `cloud` に変更するだけです：

```bash
sudo env \
  MAR_MESH_EDITION=cloud \
  MAR_MESH_EDGE_PUBLIC_IP=203.0.113.10 \
  bash ./install-edge.sh
```

Cloud は既定で[最新の tunnel6/edge Release](https://github.com/tunnel6/edge/releases/latest)からバイナリをダウンロードして検証します：

```text
https://github.com/tunnel6/edge/releases/latest/download/edge-linux-amd64
https://github.com/tunnel6/edge/releases/latest/download/edge-linux-arm64
https://github.com/tunnel6/edge/releases/latest/download/edge-linux-amd64.sha256
https://github.com/tunnel6/edge/releases/latest/download/edge-linux-arm64.sha256
```

インストール後は、MarMesh クライアントまたは [dash.tunnel6.com](https://dash.tunnel6.com) からアカウント、デバイス、デバイス間同期を管理します。Cloud はサーバー側の `edge pair generate` には対応していません。

::: tip Cloud 専用のインストーラーはありません
Cloud は tunnel6.com によるホスト型サービスではなく、別のインストール手順も不要です。同じ `install-edge.sh` で `MAR_MESH_EDITION=cloud` を指定してください。
:::

## オフラインおよびカスタムバイナリ

オフラインインストールやバージョン固定には、次の上書き方法を使用します：

| 方法 | インストーラー環境変数 | MCP パラメーター |
| --- | --- | --- |
| 対象サーバー上のローカルバイナリ | `MAR_MESH_EDGE_BIN` | `binary_path` |
| 明示的な HTTP/HTTPS ダウンロード URL | `MAR_MESH_EDGE_URL` | `binary_url` |
| インストール済みバイナリを再利用 | `MAR_MESH_EDGE_KEEP_EXISTING=1` | — |

インストーラーは次の順序でバイナリを選択します。ローカルバイナリが存在する場合はそれを使用し、ない場合は明示的な URL を使用します。どちらも指定されておらず `MAR_MESH_EDGE_KEEP_EXISTING=1` が設定されている場合はインストール済みバイナリを使用し、それ以外はエディションの既定の取得元を使用します。

明示的な URL またはローカルバイナリと同じ名前の `.sha256` ファイルが隣にある場合、インストーラーは整合性を検証します。既定のダウンロード元ではチェックサムファイルが必須です。

## デプロイパラメーターと環境変数

次のパラメーターは Standalone と Cloud で同じ動作をします。MCP デプロイアシスタントも同じパラメーターを使用します。ここに記載のない MCP パラメーターは、省略時にインストーラーの既定値を使用します。

### 基本およびダウンロードパラメーター

| インストーラー環境変数 | MCP パラメーター | 既定値 | 説明 |
| --- | --- | --- | --- |
| `MAR_MESH_EDITION` | `edition` | `standalone` | `standalone` または `cloud`。 |
| `MAR_MESH_EDGE_PUBLIC_IP` | `public_ip` | 自動検出 | 公開 IP アドレスまたは DNS 名。MCP では必須。 |
| `MAR_MESH_EDGE_BASE_DOMAIN` | `base_domain` | 空 | 設定すると HTTP/HTTPS ドメインプロキシーを有効化。空の場合は無効。 |
| `MAR_MESH_EDGE_BIN` | `binary_path` | `/tmp/edge` | 対象サーバー上のローカルバイナリパス。ファイルが存在する場合は最初に使用。 |
| `MAR_MESH_EDGE_URL` | `binary_url` | 空 | エディションの既定取得元を上書きする明示的なバイナリダウンロード URL。 |
| `MAR_MESH_EDGE_KEEP_EXISTING` | — | `0` | `1` を設定すると、インストール済みの `/usr/local/bin/edge` を再利用。 |
| `MAR_MESH_EDGE_ARTIFACT_ID` | — | 空 | Standalone で使用する GitHub Actions artifact を固定。 |
| `MAR_MESH_GITHUB_TOKEN` / `GITHUB_TOKEN` | — | 空 | Standalone が制限付き Actions artifact をダウンロードするために使用。MCP には送信しないでください。 |
| `MAR_MESH_GITHUB_REPO` | — | `tunnel6/edge` | GitHub リポジトリを上書き。ミラーまたはテスト用リポジトリにのみ使用してください。 |

### ポートと WireGuard のパラメーター

| インストーラー環境変数 | MCP パラメーター | 既定値 | 説明 |
| --- | --- | --- | --- |
| `MAR_MESH_EDGE_TUNNEL_PORT` | `tunnel_port` | `9443` | Tunnel TCP ポート。 |
| `MAR_MESH_EDGE_HTTP_PORT` | `http_port` | `18080` | HTTP プロキシーポート。 |
| `MAR_MESH_EDGE_HTTPS_PORT` | `https_port` | `18443` | HTTPS プロキシーポート。 |
| `MAR_MESH_EDGE_TCP_PORT_MIN` | `tcp_port_min` | `41000` | TCP チャネルポート範囲の下限。 |
| `MAR_MESH_EDGE_TCP_PORT_MAX` | `tcp_port_max` | `42000` | TCP チャネルポート範囲の上限。 |
| `MAR_MESH_EDGE_UDP_PORT_MIN` | `udp_port_min` | `41000` | UDP チャネルポート範囲の下限。 |
| `MAR_MESH_EDGE_UDP_PORT_MAX` | `udp_port_max` | `42000` | UDP チャネルポート範囲の上限。 |
| `MAR_MESH_EDGE_WG_PORT_BASE` | `wg_port_base` | `59021` | WireGuard リレーの最初の UDP ポート。 |
| `MAR_MESH_EDGE_WG_PORT_SPAN` | `wg_port_span` | `20` | WireGuard リレーに予約するポート数。 |
| `MAR_MESH_EDGE_WG_PREFIX` | `wg_prefix` | `wg-edge0` | WireGuard インターフェースのプレフィックス。 |
| `MAR_MESH_EDGE_WG_SUBNET` | `wg_subnet` | `10.99.0.1/24` | WireGuard IPv4 サブネット。 |

## 起動パラメーター

インストーラーが生成する systemd ユニットは、Edge を次のように起動します：

```bash
/usr/local/bin/edge server start --config /etc/edge/config.yaml --data /var/lib/edge
```

コマンドラインパラメーターは現在の起動に対する一時的な上書きです。永続的な変更は `/etc/edge/config.yaml` に記述し、`edge.service` を再起動してください。systemd の `ExecStart` に多数の上書きパラメーターを追加しないでください。完全なパラメーター一覧は常に次のコマンドを正とします：

```bash
edge server start --help
```

### 一般、ログ、注入

| パラメーター | 説明 |
| --- | --- |
| `--config`, `-c` | YAML 設定ファイルを指定。システムサービスでは `/etc/edge/config.yaml` を使用。 |
| `--data` | データディレクトリを上書き。システムサービスでは `/var/lib/edge` を使用。 |
| `--daemon`, `-d` | デーモンとして実行。本番環境では systemd を推奨。 |
| `--public` | ポートを含まない公開 IP または DNS 名。`node.public_address` を上書き。 |
| `--pprof-addr` | pprof HTTP リスナーを有効化。例：`127.0.0.1:6060`。空の場合は無効。 |
| `--log-level` | グローバルログレベル。 |
| `--log.output` | ログ出力：`console` または `file`。 |
| `--log.file` | `log.output=file` の場合に使用するログファイルパス。 |
| `--log.level` | ログレベルを上書き：`debug`、`info`、`warn`、`error`、`fatal`、`panic`。 |
| `--startup.config_json` | MCP または自動デプロイで使用する JSON 形式の起動設定注入。 |
| `--startup.config_b64` | Base64 エンコードされた JSON 形式の起動設定注入。`--startup.config_json` とは併用できません。 |

起動設定注入を使用する場合、`TUNNEL_LISTEN` と `PUBLIC_ADDRESS` 環境変数で対応するフィールドを上書きできます。

### Tunnel とドメイン

| パラメーター | 説明 |
| --- | --- |
| `--tunnel.listen` | Tunnel リスナーアドレス。例：`0.0.0.0:9443`。 |
| `--tunnel.max_sessions` | 同時セッションの最大数。 |
| `--tunnel.limits.max_per_session` | 1 セッションで許可する Tunnel 数。`0` は無制限。 |
| `--tunnel.limits.max_total` | この Edge の Tunnel 総数。`0` は無制限。 |
| `--tunnel.tls.ca` | Tunnel TLS CA 証明書のパス。 |
| `--tunnel.tls.cert` | Tunnel TLS 証明書のパス。 |
| `--tunnel.tls.key` | Tunnel TLS 秘密鍵のパス。 |
| `--domain` | カスタム HTTP ドメイン。 |
| `--channel.base_domain` | HTTP チャネルのベースドメイン。HTTP プロキシー使用時は必須。 |
| `--channel.alias_domain_policy` | エイリアスドメインポリシー：`disabled`、`optional`、`required`。 |
| `--channel.https.certificate_source` | HTTPS 証明書の取得元：`dns01` または `upload`。 |

### HTTP/HTTPS と TCP/UDP

| パラメーター | 説明 |
| --- | --- |
| `--channel.http.enable` | HTTP/HTTPS プロキシーを有効または無効化。 |
| `--channel.http.port` | HTTP プロキシーポート。 |
| `--channel.https.port` | HTTPS プロキシーポート。 |
| `--channel.http.addr` | HTTP プロキシーのリスナーアドレス。 |
| `--channel.http.timeout` | HTTP リクエストのタイムアウト。 |
| `--channel.http.buffer` | HTTP 読み取りバッファーサイズ。`K` と `M` の接尾辞に対応。 |
| `--channel.http.buffer.lock` | バッファーをロックし、動的ウィンドウを無効化。 |
| `--channel.http.eager_start` | 起動時に HTTP プロキシーをすぐに開始。 |
| `--channel.tcp.enable` | TCP チャネルを有効または無効化。 |
| `--channel.tcp.port_min` | TCP チャネルポート範囲の下限。 |
| `--channel.tcp.port_max` | TCP チャネルポート範囲の上限。 |
| `--channel.udp.enable` | UDP チャネルを有効または無効化。 |
| `--channel.udp.port_min` | UDP チャネルポート範囲の下限。 |
| `--channel.udp.port_max` | UDP チャネルポート範囲の上限。 |

### WireGuard、P2P、機能

| パラメーター | 説明 |
| --- | --- |
| `--channel.wireguard.enable` | WireGuard リレー処理を有効または無効化。 |
| `--channel.wireguard.relay_enabled` | リレー対応ネットワーク向けに Edge リレー環境を有効化。 |
| `--channel.wireguard.public_endpoint` | ピアに通知する WireGuard リレーの公開アドレス。ポートは含めません。 |
| `--server.capabilities.auto_enable` | クライアントの機能に応じてサービスを自動有効化。 |
| `--server.capabilities.p2p` | Edge の P2P 機能を有効または無効化。 |
| `--channel.p2p.udp_addr` | P2P UDP リスナーアドレス。空でない場合に P2P を有効化。 |

## 既定ポートとファイアウォール

以下は**インストーラーが生成する既定のデプロイ値**であり、Standalone と Cloud で同一です：

| 用途 | 既定値 |
| --- | --- |
| Tunnel | `9443/tcp` |
| HTTP プロキシー | `18080/tcp`。`MAR_MESH_EDGE_BASE_DOMAIN` 設定時に有効 |
| HTTPS プロキシー | `18443/tcp`。`MAR_MESH_EDGE_BASE_DOMAIN` 設定時に有効 |
| TCP チャネル | `41000-42000/tcp` |
| UDP チャネル | `41000-42000/udp` |
| WireGuard リレー | `59021-59040/udp` |
| WireGuard サブネット | `10.99.0.1/24` |

これらはインストーラーの既定値であり、バイナリ単体のすべてのケースにおける組み込みフォールバックではありません。インストーラーも明示的な設定も使用しない場合、バイナリ組み込みの既定値は異なることがあります。実際のポートは常に `/etc/edge/config.yaml` と起動パラメーターの上書きによって決まります。

インストーラーはファイアウォールを自動変更しません。OS のファイアウォールとクラウドのセキュリティグループで、実際に設定した値が許可されていることを確認してください。UFW の例：

```bash
sudo ufw allow 9443/tcp
sudo ufw allow 41000:42000/tcp
sudo ufw allow 41000:42000/udp
sudo ufw allow 59021:59040/udp
```

`18080/tcp` と `18443/tcp` は、HTTP/HTTPS ドメインプロキシーが有効な場合にのみ許可してください。

## インストールの検証

```bash
sudo /usr/local/bin/edge version
sudo systemctl status edge --no-pager
systemctl is-active edge
systemctl is-enabled edge
sudo /usr/local/bin/edge server status --config /etc/edge/config.yaml
```

`edge version` は対応するエディションを表示します：

```text
Edition: standalone
```

または：

```text
Edition: cloud
```

サービスは `active` かつ `enabled` である必要があります。`Version:` だけを比較しないでください。エディションの詳しい確認方法は[運用とペアリング：Standalone と Cloud の判定](./management.md#standalone-と-cloud-の判定)を参照してください。

インストール後の管理入口：

- **Standalone**：[ペアリング](./management.md#ペアリング)の手順に従って、1 回限りの Pairing Token を生成します。
- **Cloud**：MarMesh クライアントまたは [dash.tunnel6.com](https://dash.tunnel6.com) からサーバーを管理します。

## アップグレード

最新の `install-edge.sh` を、同じエディションと保持したいデプロイパラメーターを指定して再実行します。インストーラーは旧サービスを停止し、バイナリを置き換え、既存の `config.yaml` をバックアップし、データディレクトリを保持してから新しいサービスを起動します。

```bash
sudo env \
  MAR_MESH_EDITION=standalone \
  MAR_MESH_EDGE_PUBLIC_IP=203.0.113.10 \
  bash ./install-edge.sh
```

```bash
sudo env \
  MAR_MESH_EDITION=cloud \
  MAR_MESH_EDGE_PUBLIC_IP=203.0.113.10 \
  bash ./install-edge.sh
```

インストーラーは旧設定をバックアップしますが、現在のインストールパラメーターから `config.yaml` を再生成し、手動編集をマージしません。アップグレード前に `MAR_MESH_EDGE_BASE_DOMAIN`、ポート、WireGuard 設定などのカスタムパラメーターを記録し、アップグレード後に一つずつ確認してください。

## デプロイ時のトラブルシューティング

```bash
systemctl status edge --no-pager
journalctl -u edge -n 100 --no-pager
tail -n 100 /var/log/edge.log
```

既定のダウンロード元を使用する場合、Standalone は GitHub Actions artifact に、Cloud は GitHub Releases にアクセスできる必要があります。プライベートリポジトリでは、対象サーバーの環境に `MAR_MESH_GITHUB_TOKEN` または `GITHUB_TOKEN` が必要な場合があります。`jq`、`unzip`、`curl`、`sha256sum` の不足や、社内ネットワークのプロキシー、GitHub へのアクセス制限によってダウンロードが失敗することがあります。その場合は、確認済みのローカルバイナリまたは明示的なダウンロード URL に切り替えてください。

その他の一般的な原因として、ポートの競合、解決できない公開アドレス、ポートを許可していないファイアウォールがあります。実行時の問題は[運用とペアリング：実行時のトラブルシューティング](./management.md#実行時のトラブルシューティング)、よくある質問は [FAQ](./faq.md) を参照してください。
