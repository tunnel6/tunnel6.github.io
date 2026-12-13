# クイックスタート

> MarMesh をインストールし、サインインして Edge を購読すれば、5 分程度で最初のローカルサービスを公開できます。

## 前提条件

- macOS 10.15 以降、Windows 10 以降、または Linux
- インターネット接続
- GitHub または Google でサインインできる MarMesh アカウント
- 公開したいローカルサービス（例：HTTP サーバー）

## 手順 1：クライアントをインストール

### macOS
1. `.dmg` ファイルをダウンロードします。
2. ファイルを開き、MarMesh を **Applications** に移動します。
3. Launchpad または Applications から起動します。

> ⚠️ macOS が開発元を検証できないと警告した場合は、**システム設定 → プライバシーとセキュリティ → このまま開く** を選択してください。

> 📖 すべての解決方法（DMG ワンクリック修復・Finder での許可・ターミナルコマンド・ローカル自己署名）は [macOS インストールガイド（未署名 / 自己署名ビルド）](./macos-unsigned-install.md) を参照してください。

### Windows
1. `.exe` インストーラーをダウンロードします。
2. ウィザードに従ってインストールします。
3. 完了後、MarMesh を起動します。

### Linux Desktop

```bash
# AppImage をダウンロード
chmod +x yat-*.AppImage
./yat-*.AppImage
```

### Linux CLI

サーバー、コンテナ、GUI のない Linux 環境では Linux CLI クライアントを使用します。以下のコマンドは Linux リリースノートに基づいています。

#### 要件

- Linux x86_64 / aarch64
- WireGuard に対応した Linux カーネル 5.6 以降
- root 権限または `CAP_NET_ADMIN`
- Docker イメージを使用する場合は Docker 20.10 以降

#### 方法 1：Docker で実行

```bash
# イメージを取得（amd64 / arm64 に対応）
docker pull registry.cn-beijing.aliyuncs.com/pei/yat-fe-linux:latest

# クライアントと Web Dashboard を起動
docker run --name yat-client \
  --stop-timeout 60 \
  --cap-add NET_ADMIN \
  --device /dev/net/tun \
  -p 127.0.0.1:9909:9909 \
  --mount type=volume,src=yat-client-config,dst=/root/.config/yat \
  registry.cn-beijing.aliyuncs.com/pei/yat-fe-linux:latest
```

`http://127.0.0.1:9909` を開き、**Settings** でデスクトップクライアントからエクスポートした `share.json` をインポートします。

#### 方法 2：CLI バイナリを実行

```bash
# アーキテクチャに合わせてバイナリをダウンロードし、実行権限を付与
chmod +x yat-client

# ネットワーク構成パッケージをインポート
sudo yat-client import share.json

# フォアグラウンド owner と Web Dashboard を起動
sudo yat-client serve --listen 127.0.0.1:9909
```

`http://127.0.0.1:9909` を開いて接続を管理します。スクリプトや一時的な利用では、Web UI なしで接続する `sudo yat-client start` を使用できます。

主なコマンド：

| コマンド | 説明 |
|----------|------|
| `yat-client import <share.json>` | ネットワーク構成パッケージをインポート |
| `yat-client serve [--listen ADDR]` | フォアグラウンド owner と Web Dashboard を実行 |
| `yat-client start` | Web UI なしでフォアグラウンド接続モードを実行 |
| `yat-client status` | 保存済みネットワーク状態を表示 |
| `yat-client leave` | ネットワークから離脱し WireGuard インターフェースを削除 |
| `yat-client cert-info` | 証明書情報を表示 |

> 💡 WireGuard インターフェースの作成または更新には root 権限または `CAP_NET_ADMIN` が必要です。`import`、`serve` などのコマンドを切り替えるときは、同じ身分と設定ディレクトリを使用してください。

---

## ⚡ MarMesh Tunnel の機能をすぐに確認

[MarMesh Dashboard](https://dash.tunnel6.com) は、ブラウザーで MarMesh アカウントとリソースを管理するための Web コンソールです。アカウントアクセスとトンネル管理の中心的な入口として利用できます。

1. [https://dash.tunnel6.com](https://dash.tunnel6.com) を開きます
2. MarMesh アカウントでサインインします
3. Dashboard でトンネル、Edge、関連リソースを管理します

>  ![MarMesh Dashboard](../images/screenshot-dash.png) MarMesh Dashboard
> 
> 説明：Dashboard のナビゲーションとリソース管理画面を表示します。

---

## 手順 2：サインイン

1. MarMesh を開きます。
2. **GitHub** または **Google** を選択します。
3. ブラウザーで認可します。
4. クライアントに戻ると、サインイン状態が保存されます。

ブラウザーが自動で開かない場合は、表示されたリンクをコピーして手動で開いてください。

## 手順 3：Edge を購読

Edge は外部トラフィックの入口です。公式ノード、他のデバイスが共有するノード、自分で運用するサーバーを選択できます。

1. **Edges** ページを開きます。
2. 近くの公式 Edge または共有 Edge を選びます。
3. **Subscribe** をクリックします。
4. ノードが利用可能になっていることを確認します。

>  ![Tunnel snapshot](../../guide/images/snapshot-edge-market.png) Edge 一覧

## 手順 4：最初のトンネルを作成

テストにはローカル HTTP サーバーが便利です。

```bash
# Python
python3 -m http.server 3000

# Node.js
npx serve -l 3000 .
```

トンネルの作成手順：

1. **Tunnels** を開きます。
2. **+ Create Tunnel** をクリックします。
3. **HTTP Proxy** を選択します。
4. 購読済み Edge を指定します。
5. ローカルアドレスに `127.0.0.1:3000` を入力します。
6. 保存します。

>  ![Tunnel snapshot](../../guide/images/snapshot-tunnel-create-01.png) アプリ選択
>  ![Tunnel snapshot](../../guide/images/snapshot-tunnel-create-02.png) HTTP プロキシ設定
>  ![Tunnel snapshot](../../guide/images/snapshot-tunnel-create-03.png) 作成確認

## 手順 5：起動して確認

1. トンネルを開きます。
2. **Start** をクリックし、状態が `Running` になるまで待ちます。
3. `abc123.edge.myroxy.dev` のようなリモートアドレスをコピーします。
4. ブラウザーで開きます。

ローカルサービスの内容が表示されれば成功です。

>  ![Tunnel snapshot](../../guide/images/snapshot-tunnel-status-01.png) 起動処理
>  ![Tunnel snapshot](../../guide/images/snapshot-tunnel-status-02.png) ブラウザーからのアクセス

## 確認リスト

| 項目 | 期待される結果 |
|------|----------------|
| クライアント | アプリが起動する |
| サインイン | アカウントが表示される |
| Edge | ノードが利用可能 |
| トンネル | `Created` または `Stopped` |
| 実行状態 | `Running` |
| リモートアクセス | ローカルサービスが見える |

## よくある問題

### Edge がない
先に公式 Edge または共有 Edge を購読してください。自前サーバーを使う場合は、登録とオンライン状態を確認します。

### トンネルが起動しない
ローカルサービスが動いているか、ポートが空いているか、ローカルアドレスが正しいかを確認してください。

### リモートアドレスが開かない
トンネル状態を確認し、起動後数秒待ってからアドレスをコピーし直してください。

## 次のステップ

- [トンネル管理](./tunnel-management.md)
- [アプリと拡張機能](./apps-and-extensions.md)
- [カスタムドメイン](./custom-domains.md)
- [トランスポートモード](./transport-modes.md)
- [Linux CLI](https://github.com/tunnel6/yat-fe-linux) - Linux クライアントのリリースノートと CLI の使い方
- [MarMesh Dashboard](https://dash.tunnel6.com) - MarMesh リソースを管理する Web コンソール

---
*MarMesh Team*
