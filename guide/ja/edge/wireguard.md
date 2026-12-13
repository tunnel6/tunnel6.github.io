# Edge WireGuard 設定

## 前提条件

- 到達可能な UDP ポート
- `config.yaml` の `proxy.wireguard` セクション

## 設定

```yaml
proxy:
  wireguard:
    enabled: true
    relay_enabled: true
    public_endpoint: "edge.example.com"
    listen_port_base: 58021
```

起動引数では `--channel.wireguard.enable`、`--channel.wireguard.relay_enabled`、`--channel.wireguard.public_endpoint` を上書きできます。

## ファイアウォール

```bash
sudo ufw allow 58021/udp

sudo iptables -A INPUT -p udp --dport 58021 -j ACCEPT
```

## 関連資料

- [WireGuard ネットワーク](../wireguard-networking.md)
- [設定リファレンス](./config-reference.md)
- [FAQ](./faq.md)

---
*MarMesh Team*
