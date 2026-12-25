# 運用とペアリング

> MarMesh Edge Server のサービス状態、エディション判定、ペアリング、日常運用を管理します。インストール、パラメーター、アップグレードについては[デプロイとパラメーター](./deploy.md)を参照してください。

## サービスと主なパス

| 項目 | パスまたは名前 |
| --- | --- |
| バイナリ | `/usr/local/bin/edge` |
| 設定 | `/etc/edge/config.yaml` |
| データディレクトリ | `/var/lib/edge` |
| PID ファイル | `/var/lib/edge/RUNNING` |
| IPC Socket | `/var/lib/edge/.edge.sock` |
| ログ | `/var/log/edge.log` |
| systemd サービス | `edge.service` |
| systemd ユニット | `/etc/systemd/system/edge.service` |

Standalone と Cloud はどちらも `edge.service` を使用するため、同じホストに共存できません。

## 状態の確認

```bash
systemctl status edge --no-pager
systemctl is-active edge
systemctl is-enabled edge
sudo /usr/local/bin/edge server status --config /etc/edge/config.yaml
```

ログを表示します：

```bash
journalctl -u edge -f
tail -f /var/log/edge.log
```

サービスを再起動またはリロードします：

```bash
sudo systemctl restart edge
sudo systemctl daemon-reload
```

`daemon-reload` は systemd ユニットファイルを変更した場合にのみ実行してください。

## Standalone と Cloud の判定

`Version:` だけを比較しないでください。Standalone と Cloud は同じバージョン番号を使用する場合があります。まず次を実行します：

```bash
sudo /usr/local/bin/edge version
```

Standalone は `Edition: standalone`、Cloud は `Edition: cloud` を出力します：

```text
Product: MarMesh Edge Server
Edition: standalone
Version: 1.5.0
Build:   -
Commit:  -
Runtime:  go1.27.0
```

古いビルドに `Edition:` が含まれていない場合、またはバイナリを利用できない場合は、サービスの説明を確認します：

```bash
systemctl show edge.service --property=Description --value
```

- `MarMesh Standalone Edge Server` は Standalone エディションを示します。
- `MarMesh Cloud Edge Server` は Cloud エディションを示します。

MCP の `edge_pair_server` ツールも同じ検出順序を使用します。まず `Edition:` を読み込み、取得できない場合はサービスの説明にフォールバックします。

## ペアリング

### MarMesh Standalone Edge Server

Standalone では手動ペアリングが必要です。サービス起動後、サーバー上で 1 回限りの Pairing Token を生成します：

```bash
sudo /usr/local/bin/edge pair generate \
  --owner \
  --config /etc/edge/config.yaml
```

通常のデバイスをペアリングする場合は `--owner` を省略します：

```bash
sudo /usr/local/bin/edge pair generate \
  --config /etc/edge/config.yaml
```

QR コードも表示する場合は `--qr` を追加します。出力には次が含まれます：

- Edge ID
- Tunnel Address
- 1 回限りの Pairing Token
- 証明書ロール

Pairing Token の有効期限は 1 時間で、1 回のみ使用できます。実際にペアリングを行うユーザーにのみ表示し、MCP に送信したり、チケットに記録したり、公開ログに露出したりしないでください。

ローカルのペアリング状態を確認します：

```bash
sudo /usr/local/bin/edge pair status --config /etc/edge/config.yaml
```

### MarMesh Cloud Edge Server

Cloud は集中連携版であり、サーバー側の `edge pair generate` には対応していません。MarMesh クライアントまたは [dash.tunnel6.com](https://dash.tunnel6.com) からサーバーを管理してください。アカウント、ペアリング、デバイス間同期は tunnel6.com のアカウント体系が担当します。

MCP が `supported: false` を返し `https://dash.tunnel6.com` を案内する場合、Cloud エディションでは想定される動作です。

## オンラインとオフライン

```bash
sudo /usr/local/bin/edge server online --config /etc/edge/config.yaml
sudo /usr/local/bin/edge server offline --config /etc/edge/config.yaml
```

これらのコマンドはローカルのチャネルサービスを再開または一時停止します。`edge.service` の起動や停止は行いません。

## アップグレード

アップグレード手順、パラメーターの保持、設定のバックアップについては[デプロイとパラメーター：アップグレード](./deploy.md#アップグレード)を参照してください。

## 実行時のトラブルシューティング

| 症状 | 最初に確認する項目 |
| --- | --- |
| サービスが起動しない | `systemctl status edge --no-pager`、`journalctl -u edge -n 100 --no-pager`、`/var/log/edge.log` |
| サービスは active だがクライアントが接続できない | `ss -H -lntu`、`edge server status`、Tunnel とプロキシーのポートがファイアウォールおよびクラウドのセキュリティグループで許可されているか |
| 状態が未実行と表示される | `edge.service` が active であることを確認し、`/var/log/edge.log` を確認 |
| Pairing Token を生成できない | エディションが Standalone で、`edge.service` が実行中であることを確認 |
| Cloud でペアリングコマンドが拒否される | Cloud はサーバー側ペアリングに対応していません。MarMesh クライアントまたは dash.tunnel6.com を使用 |
| 設定変更が反映されない | `edge.service` を再起動し、実際に読み込まれる `--config` ファイルを編集したことを確認 |
| 以前に別エディションをホストへインストールしていた | 両エディションは `edge.service` を共用します。すべてバックアップしてから旧エディションを削除 |

デプロイ段階の問題は[デプロイとパラメーター：デプロイ時のトラブルシューティング](./deploy.md#デプロイ時のトラブルシューティング)、その他の質問は [FAQ](./faq.md) を参照してください。
