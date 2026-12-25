# CLI リファレンス

> MarMesh Edge Server の一般的なコマンドライン操作です。すべてのコマンドは同じ `edge` バイナリを使用します。

## 基本の使い方

```bash
edge <command> [subcommand] [flags]
```

主なグローバルパラメーター：

| パラメーター | 説明 |
| --- | --- |
| `--config`, `-c` | `config.yaml` を指定。 |
| `--data` | データディレクトリを上書き。 |
| `--log-level` | `debug`、`info`、`warn`、`error`。 |
| `--help` | コマンドのヘルプを表示。 |

本番環境のパスでは通常 `sudo` が必要です。

## バージョン

```bash
edge version
```

Standalone の出力例：

```text
Product: MarMesh Edge Server
Edition: standalone
Version: 1.5.0
Build:   -
Commit:  -
Runtime:  go1.27.0
```

`Version:` だけを比較しないでください。エディションを判定するには `Edition:` を使用するか、次を実行します：

```bash
systemctl show edge.service --property=Description --value
```

## サービス管理

```bash
edge server start --config /etc/edge/config.yaml
edge server stop
edge server restart --config /etc/edge/config.yaml
edge server status --config /etc/edge/config.yaml
edge server online --config /etc/edge/config.yaml
edge server offline --config /etc/edge/config.yaml
```

- `start` はフォアグラウンドで実行されます。本番環境では通常 `edge.service` で管理します。
- `stop` と `restart` はローカルプロセスを操作します。
- `online` / `offline` はローカルのチャネルサービスを再開または一時停止します。`edge.service` の起動や停止は行いません。
- バックグラウンドのデーモンモードには `edge server start --daemon` を使用できますが、systemd を推奨します。

起動時の上書きパラメーターの完全な一覧は[デプロイとパラメーター：起動パラメーター](./deploy.md#起動パラメーター)を参照してください。

一般的なサービス操作：

```bash
sudo systemctl status edge --no-pager
sudo systemctl restart edge
journalctl -u edge -f
```

## ペアリング

```bash
edge pair generate --owner --config /etc/edge/config.yaml
edge pair generate --config /etc/edge/config.yaml
edge pair generate --qr --config /etc/edge/config.yaml
edge pair status --config /etc/edge/config.yaml
```

- `--owner`：管理者権限を付与します。
- `--owner` なし：通常デバイス用のペアリングコマンドを生成します。
- `--qr`：QR コードも表示します。
- Pairing Token の有効期限は 1 時間で、1 回のみ使用できます。
- `edge.service` が実行中である必要があります。
- Cloud エディションはサーバー側のペアリングコマンドに対応していません。MarMesh クライアントまたは [dash.tunnel6.com](https://dash.tunnel6.com) を使用してください。

## Tunnel とチャネル

```bash
edge tunnel list --all
edge tunnel info <tunnel-id>
edge tunnel remove <tunnel-id>
edge tunnel clean --days 7

edge channel list --all
edge channel info <channel-id>
```

`tunnel remove` は論理削除です。`tunnel clean` は指定日数より古い削除済み Tunnel を完全に削除します。クリーンアップを実行する前に、対象範囲を確認してください。

## WireGuard ネットワーク

```bash
edge networks list
edge networks info <network-id>
edge networks members <network-id>
edge networks remove <network-id>
edge networks rate-limit <network-id> query
edge networks rate-limit <network-id> query <peer-ip>
edge networks rate-limit <network-id> set <peer-ip> 125000
edge networks rate-limit <network-id> set <peer-ip> 125000 500000
edge networks rate-limit <network-id> remove <peer-ip>
```

レート制限の値は bytes/sec です。上記の例は、約 1 Mbps の保証レートと、1 Mbps 保証・4 Mbps ピークの設定を表します。

## 証明書の移行

`edge cert migrate` はローカル CA をローテーションするため、すべてのクライアントを再ペアリングする必要があります。影響を十分に理解し、バックアップを完了した場合にのみ実行してください：

```bash
edge cert migrate --acknowledge-repairing
```

実行前に Edge を停止します：

```bash
sudo systemctl stop edge
sudo edge cert migrate --acknowledge-repairing
sudo systemctl start edge
```

## トラブルシューティング

```bash
edge --help
edge server --help
edge server start --help
edge pair --help
edge networks --help
edge networks rate-limit --help
```

起動パラメーターは[デプロイとパラメーター](./deploy.md#起動パラメーター)、設定項目は[設定リファレンス](./config-reference.md)、サービス状態とペアリングは[運用とペアリング](./management.md)を参照してください。
