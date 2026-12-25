---
title: MarMesh Edge Server
description: MarMesh Edge Server の機能、Standalone と Cloud エディションの違い、プライベートデプロイのプライバシー境界
---

# MarMesh Edge Server

> **MarMesh Edge Server**（以下 **Edge**）は、ユーザーが管理するインフラ上で動作するプライベートデプロイ型の入口および中継サービスです。HTTP、HTTPS、TCP、UDP、WireGuard トラフィックの公開入口を提供します。

Edge はユーザーが管理する Linux サーバー上で動作します。tunnel6.com は Edge をホストせず、ユーザーがデプロイしたサーバーへアクセスまたは操作する権限を持ちません。

## Edge の役割

```text
訪問者 → MarMesh Edge Server（公開入口） → 認証済み接続 → 内部サービス
```

Edge は次の役割を担います。

- HTTP/HTTPS、TCP、UDP、WireGuard の公開入口を提供する。
- Tunnel またはネットワークのルールに従ってトラフィックを転送する。
- mTLS を使用して、クライアント、ピア、Edge 間の信頼関係を確立する。
- クライアントと管理入口に実行状態、Tunnel 状態、ペアリング情報を提供する。
- Cloud エディションでは、連携と実行状態のデータを tunnel6 に報告し、必要なトラフィックを tunnel6.com 経由で転送する。

## 2 つのエディション

MarMesh Edge Server には 2 つのエディションがあります。どちらも**プライベートデプロイ**であり、インストーラー、デプロイパラメーター、起動パラメーター、パス、既定ポート、設定形式、`edge.service` は共通です。違いは連携モデル、管理入口、既定のバイナリ取得元です。

| 項目 | MarMesh Standalone Edge Server | MarMesh Cloud Edge Server |
| --- | --- | --- |
| 位置付け | 単一サーバー版 | 集中連携版 |
| 連携 | 集中連携サービスを持たない単一サーバーデプロイ | tunnel6.com が集中連携を提供 |
| アカウントと同期 | プラットフォームアカウントに依存せず、他のエンドポイントと手動でペアリング | tunnel6.com が完全なアカウント体系とデバイス間データ同期を提供 |
| ペアリングと管理 | サーバー上で `edge pair` を使って手動ペアリング | MarMesh クライアントまたは [dash.tunnel6.com](https://dash.tunnel6.com) から管理。サーバー側の `edge pair generate` は非対応 |
| 既定のバイナリ取得元 | `tunnel6/edge` GitHub Actions の期限切れでない最新のアーキテクチャ一致ビルド成果物 | [tunnel6/edge GitHub Release](https://github.com/tunnel6/edge/releases) の最新版 |
| 推奨用途 | 完全な自己管理、集中連携への依存なし、手動ペアリングを許容 | 統一アカウント、デバイス間同期、集中管理入口を求める場合 |

::: tip Cloud はホスト型エディションではありません
**MarMesh Cloud Edge Server** の「Cloud」は集中連携とアカウント機能を指します。tunnel6.com が Edge をホストするという意味ではありません。サーバーは引き続きユーザーが購入、デプロイ、維持します。
:::

### 両エディションに共通する点

- 同じ `install-edge.sh` を使用し、`MAR_MESH_EDITION=standalone|cloud` でエディションを選択します。
- デプロイパラメーター、起動パラメーター、検証コマンド、アップグレード手順は共通です。
- `/usr/local/bin/edge` にインストールし、設定は `/etc/edge/config.yaml`、データは `/var/lib/edge` に保存します。
- 同じ `edge.service` を使用するため、同じサーバーに 2 つのエディションを同時にインストールできません。
- 既定のデプロイポートも共通です。[デプロイとパラメーター：既定ポートとファイアウォール](./deploy.md#既定ポートとファイアウォール) を参照してください。

## インストール済みエディションの確認

`Version:` だけを比較しないでください。Standalone と Cloud は同じバージョン番号と同じプロトコルバージョンを使用する場合があります。まず `Edition:` を確認します。

```bash
sudo /usr/local/bin/edge version
```

新しいビルドは `Edition: standalone` または `Edition: cloud` を出力します。バイナリを利用できない場合や、`Edition:` を含まない古いビルドの場合は、サービスの説明を確認します。

```bash
systemctl show edge.service --property=Description --value
```

詳細な判定方法は [運用とペアリング](./management.md#standalone-と-cloud-の判定) を参照してください。

## プライベートデプロイとセキュリティ境界

- Standalone と Cloud はどちらもユーザー管理下のサーバーで動作します。
- tunnel6.com はユーザーがデプロイした Edge をホストまたは引き継ぎません。管理プラットフォームはサーバーへのログインやアプリケーションデータの読み取り権限を持ちません。
- Cloud エディションでは、Edge が連携および実行状態のデータを tunnel6 に能動的に報告するだけであり、tunnel6.com がアカウント同期と必要なトラフィックの中継を提供します。
- アカウント同期、デバイス間管理、トラフィック中継は、サーバー管理者権限を付与するものではありません。
- SSH 認証情報、Edge の秘密鍵、証明書の秘密鍵、Pairing Token を MCP、ダッシュボード、公開ログに送信しないでください。

## 選び方

- 集中連携サービスが不要で、サーバー上でペアリングをすべて自分で行いたい場合は **MarMesh Standalone Edge Server** を選択してください。
- tunnel6.com のアカウント体系、デバイス間同期、MarMesh クライアントまたは統合ダッシュボードからの管理が必要な場合は **MarMesh Cloud Edge Server** を選択してください。

## ドキュメント

| ドキュメント | 内容 |
| --- | --- |
| [デプロイとパラメーター](./deploy.md) | 両エディションのインストール、環境変数、起動パラメーター、既定ポート、検証、アップグレード、デプロイ時のトラブルシューティング |
| [MCP デプロイアシスタント](./mcp.md) | Edge MCP を Agent に設定し、デプロイを直接開始する方法 |
| [運用とペアリング](./management.md) | サービスの状態、エディション判定、Standalone のペアリング、Cloud の管理入口、実行時のトラブルシューティング |
| [設定リファレンス](./config-reference.md) | よく使う `config.yaml` 設定項目、読み込み順、ポート競合 |
| [WireGuard](./wireguard.md) | Edge 側の WireGuard Relay 設定 |
| [CLI リファレンス](./cli-reference.md) | よく使う Edge CLI コマンド |
| [FAQ](./faq.md) | デプロイ、エディション判定、運用に関するよくある質問 |
