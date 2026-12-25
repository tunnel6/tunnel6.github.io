# Edge WireGuard 中繼

> 在 MarMesh Edge Server 上啟用 WireGuard 中繼。用戶端組網步驟見 [WireGuard 組網](../wireguard-networking.md)。

## 設定

Standalone 和 Cloud 安裝器預設使用相同的 WireGuard 中繼設定。需要手動調整時，編輯實際載入的 `config.yaml`：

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

- `public_endpoint` 使用公網 IP 或 DNS 名稱，不帶連接埠。
- `interface_prefix` 用於產生 Edge 端的 WireGuard 介面。
- `listen_port_base` 對應中繼 UDP 連接埠起始值；預設預留 `59021-59040/udp`。

修改後重新啟動：

```bash
sudo systemctl restart edge
sudo /usr/local/bin/edge server status --config /etc/edge/config.yaml
```

## 防火牆

需要放行 WireGuard 中繼 UDP 連接埠。預設範圍：

```bash
sudo ufw allow 59021:59040/udp
```

如果修改了 `listen_port_base` 或連接埠跨度，請依實際範圍放行。雲端安全群組也要同步設定。

## 驗證

```bash
systemctl is-active edge
sudo /usr/local/bin/edge networks list
sudo /usr/local/bin/edge networks members <network-id>
ss -H -lnu
```

伺服器端狀態和日誌：

```bash
tail -n 100 /var/log/edge.log
journalctl -u edge -n 100 --no-pager
```

## 相關文件

- [部署與參數](./deploy.md)
- [設定參考](./config-reference.md)
- [運作與配對](./management.md)
- [WireGuard 組網](../wireguard-networking.md)
