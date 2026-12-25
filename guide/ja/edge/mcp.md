# MarMesh MCP

> MarMesh MCP は、Agent が **MarMesh Edge Server** をデプロイするためのデプロイアシスタントです。インストールパラメーター、ダウンロード元、起動パラメーターについては[デプロイとパラメーター](./deploy.md)を参照してください。

## セキュリティ境界

::: warning セキュリティに関する注意
- MCP は対象サーバーへ自律的にログインせず、SSH セッションも保持しません。実際のデプロイは、Agent のターミナル機能またはユーザー自身が実行します。
- SSH パスワード、SSH 秘密鍵、GitHub Token、Edge の秘密鍵、証明書の秘密鍵、Pairing Token を MCP に送信しないでください。
- インストール前に、Agent が生成したインストールスクリプト、ポート、ドメインを確認してください。
- MCP はファイアウォールを自動変更しません。OS のファイアウォールとクラウドのセキュリティグループで、実際のポートを個別に許可する必要があります。
- Agent にログ解析を依頼する場合は、機密情報を除去したエラーの概要のみを渡し、本番環境の完全なログをアップロードしないでください。
:::

## Agent への接続

| 項目 | 値 |
| --- | --- |
| MCP URL | `https://api.tunnel6.com/mcp` |
| サーバー名 | `marmesh-edge-mcp` |
| プロトコル | `2026-07-28` |
| トランスポート | ステートレス Streamable HTTP、`POST /mcp` のみ |
| 認証 | 現在 API Key 不要 |

Agent の MCP 設定に次を追加します：

```json
{
  "mcpServers": {
    "marmesh-edge": {
      "type": "http",
      "url": "https://api.tunnel6.com/mcp",
      "protocolVersion": "2026-07-28"
    }
  }
}
```
> *または、このページの URL を Agent に送るだけです。*

設定フィールドは Agent によって若干異なる場合があります。重要なポイントは次のとおりです：

- トランスポート種別として HTTP または Streamable HTTP を選択します。
- URL には `https://api.tunnel6.com/mcp` を使用します。
- クライアントはステートレス MCP `2026-07-28` に対応している必要があります。従来の `initialize` セッションは使用しないでください。

設定を保存したら Agent を再起動またはリロードし、ツール一覧に `edge_` プレフィックスの MarMesh Edge ツールが含まれていることを確認してください。

## Agent に直接送るプロンプト

次のプロンプトをコピーし、環境に合わせて内容を補ってください：

```text
設定済みの MarMesh Edge MCP を使用して、MarMesh Edge Server のデプロイを手伝ってください。

対象サーバー: <IP またはホスト名>
エディション: Standalone または Cloud
公開アドレス: <公開 IP または DNS>
HTTP プロキシードメイン: <省略可。空欄の場合はドメインプロキシーを無効化>
その他のデプロイパラメーター: <省略可。省略時は既定値を使用>

Standalone と Cloud のデプロイ動作とパラメーターは同一です。まずデプロイパラメーター、ポート使用状況、ファイアウォール要件を確認し、その結果を確認のために提示してください。
確認後、レビュー用のインストールスクリプトを生成してください。対象サーバーへのターミナルアクセスがある場合は確認後に実行して構いません。ない場合はスクリプトとコマンドを提示してください。
SSH パスワード、秘密鍵、GitHub Token、Edge の秘密鍵、証明書の秘密鍵、Pairing Token を MCP に送信しないでください。

デプロイ後、次を確認してください：
1. edge version の Product、Edition、Version
2. edge.service が active かつ enabled か
3. Tunnel Address と実際のリッスンポート
4. HTTP プロキシーまたは WireGuard が有効な場合、対応する入口に到達できるか

デプロイしたエディションが Standalone の場合は、サーバー側のペアリング手順を説明してください。
デプロイしたエディションが Cloud の場合は、サーバー側のペアリングコマンドを生成せず、MarMesh クライアントまたは https://dash.tunnel6.com から管理するよう案内してください。
```

短縮版：

```text
MarMesh Edge MCP を使用して <Standalone/Cloud> Edge Server をデプロイしてください。
対象ホスト: <IP>
公開アドレス: <IP/DNS>
まずパラメーターとポートを確認し、確認後にレビュー用のインストールスクリプトを生成してください。
デプロイ後は edge.service、Edition、Tunnel Address、リッスンポートを確認してください。秘密鍵や Pairing Token は一切受け取らないでください。
Standalone の場合は最後に edge pair によるペアリング手順を説明し、Cloud の場合は MarMesh クライアントまたは https://dash.tunnel6.com へ案内してください。
```

## Standalone と Cloud の違い

| 項目 | MarMesh Standalone Edge Server | MarMesh Cloud Edge Server |
| --- | --- | --- |
| 位置付け | 集中連携サービスを持たない単一サーバーのプライベートデプロイ | tunnel6.com のアカウント体系とデバイス間同期を備えた集中連携版 |
| MCP デプロイ対応 | 対応 | 対応 |
| デプロイ動作とパラメーター | 同一 | 同一 |
| 既定のバイナリ取得元 | Cloud と異なる。詳細は[デプロイとパラメーター](./deploy.md) | Standalone と異なる。詳細は[デプロイとパラメーター](./deploy.md) |
| サーバー側ペアリング | `edge pair` コマンドを生成可能 | 非対応。MarMesh クライアントまたは [dash.tunnel6.com](https://dash.tunnel6.com) を使用 |
| 日常運用 | サーバー上の Edge CLI | MarMesh クライアントまたは [dash.tunnel6.com](https://dash.tunnel6.com) |

どちらのエディションもプライベートデプロイです。tunnel6.com は Edge をホストせず、ユーザーがデプロイしたサーバーやアプリケーションデータへアクセスする権限を持ちません。Cloud エディションでは、Edge が連携と実行状態のデータを tunnel6 に能動的に報告するだけであり、tunnel6.com がアカウント同期と必要なトラフィックの中継を提供します。

MCP のサーバー側ペアリングツール `edge_pair_server` は Standalone のみをサポートします。呼び出す前に、`edge version` の出力、systemd のサービス説明、またはユーザーが明示的に確認したエディションを渡してください。ツールはまず `Edition:` を読み込み、取得できない場合はサービス説明にフォールバックします。Standalone では `edge pair generate` コマンドを返します。詳細は[運用とペアリング](./management.md#ペアリング)を参照してください。Cloud では `supported: false` を返し、MarMesh クライアントと `https://dash.tunnel6.com` を案内します。これは想定された動作であり、MCP が Cloud をデプロイできないという意味ではありません。

## FAQ

### Agent に Edge ツールが表示されない

トランスポートが HTTP/Streamable HTTP、URL が `https://api.tunnel6.com/mcp`、クライアントがプロトコル `2026-07-28` に対応していることを確認してください。設定変更後に Agent を再起動してください。

### 接続後に `initialize` エラーが発生する

この MCP はステートレスサービスであり、従来の `initialize` セッションには対応していません。クライアントをアップグレードするか、ステートレス Streamable HTTP MCP に対応した Agent に切り替えてください。

### Cloud で `supported: false` が返るのはなぜですか？

Cloud は Standalone のサーバー側ペアリングフローを使用しません。MarMesh クライアントまたは [dash.tunnel6.com](https://dash.tunnel6.com) からアカウント、デバイス、デバイス間同期を管理してください。
