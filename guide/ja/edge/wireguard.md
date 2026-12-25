# Edge WireGuard Relay

> MarMesh Edge Server で WireGuard リレーを有効にします。クライアント側のネットワーク設定手順については [WireGuard ネットワーク](../wireguard-networking.md)を参照してください。

## 設定

Standalone と Cloud のインストーラーは、同じ既定の WireGuard リレー設定を使用します。手動で調整する場合は、実際に読み込まれる `config.yaml` を編集します：

```yaml
proxy:
  wireguard:
    enabled: true
    interface_prefix: "wg-edge0"
    subnet: "10.99.0.1/24"
    listen_port_base: 59021
    public_endpoint: "203.0.113.10"
    relay_enabled: true
    key_dir: "/var/lib/edge/wireguard/keys"
```

- `public_endpoint` には、ポートを含まない公開 IP アドレスまたは DNS 名を指定します。
- `interface_prefix` は Edge 側で生成される WireGuard インターフェース名のプレフィックスです。
- `listen_port_base` はリレーの開始 UDP ポートです。既定の予約範囲は `59021-59040/udp` です。

設定を変更したら再起動します：

```bash
sudo systemctl restart edge
sudo /usr/local/bin/edge server status --config /etc/edge/config.yaml
```

## ファイアウォール

WireGuard リレーの UDP ポートを許可します。既定の範囲：

```bash
sudo ufw allow 59021:59040/udp
```

`listen_port_base` またはポート範囲を変更した場合は、実際の範囲を許可してください。クラウドのセキュリティグループも更新してください。

## 検証

```bash
systemctl is-active edge
sudo /usr/local/bin/edge networks list
sudo /usr/local/bin/edge networks members <network-id>
ss -H -lnu
```

サーバーの状態とログ：

```bash
tail -n 100 /var/log/edge.log
journalctl -u edge -n 100 --no-pager
```

## 関連ドキュメント

- [デプロイとパラメーター](./deploy.md)
- [設定リファレンス](./config-reference.md)
- [運用とペアリング](./management.md)
- [WireGuard ネットワーク](../wireguard-networking.md)
