# Edge WireGuard 中继

> 在 MarMesh Edge Server 上启用 WireGuard 中继。客户端侧组网步骤见 [WireGuard 组网](../wireguard-networking.md)。

## 配置

Standalone 和 Cloud 安装器默认使用相同的 WireGuard 中继配置。需要手工调整时，编辑实际加载的 `config.yaml`：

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

- `public_endpoint` 使用公网 IP 或 DNS 名称，不带端口。
- `interface_prefix` 用于生成 Edge 侧的 WireGuard 接口。
- `listen_port_base` 对应中继 UDP 端口起始值；默认预留 `59021-59040/udp`。

修改后重启：

```bash
sudo systemctl restart edge
sudo /usr/local/bin/edge server status --config /etc/edge/config.yaml
```

## 防火墙

需要放行 WireGuard 中继 UDP 端口。默认范围：

```bash
sudo ufw allow 59021:59040/udp
```

如果修改了 `listen_port_base` 或端口跨度，按实际范围放行。云安全组也要同步配置。

## 验证

```bash
systemctl is-active edge
sudo /usr/local/bin/edge networks list
sudo /usr/local/bin/edge networks members <network-id>
ss -H -lnu
```

服务端状态和日志：

```bash
tail -n 100 /var/log/edge.log
journalctl -u edge -n 100 --no-pager
```

## 相关文档

- [部署与参数](./deploy.md)
- [配置参考](./config-reference.md)
- [运行与配对](./management.md)
- [WireGuard 组网](../wireguard-networking.md)
