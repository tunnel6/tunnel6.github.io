# Edge WireGuard Relay

> Enable WireGuard relay on MarMesh Edge Server. For client-side networking steps, see [WireGuard Networking](../wireguard-networking.md).

## Configuration

The Standalone and Cloud installers use the same default WireGuard relay configuration. To adjust it manually, edit the `config.yaml` that is actually loaded:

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

- `public_endpoint` uses a public IP or DNS name without a port.
- `interface_prefix` generates the WireGuard interface name on the Edge side.
- `listen_port_base` is the starting relay UDP port; the default reservation is `59021-59040/udp`.

Restart after modifying the configuration:

```bash
sudo systemctl restart edge
sudo /usr/local/bin/edge server status --config /etc/edge/config.yaml
```

## Firewall

Allow the WireGuard relay UDP ports. Default range:

```bash
sudo ufw allow 59021:59040/udp
```

If `listen_port_base` or the port span is changed, allow the actual range. Update the cloud security group as well.

## Verification

```bash
systemctl is-active edge
sudo /usr/local/bin/edge networks list
sudo /usr/local/bin/edge networks members <network-id>
ss -H -lnu
```

Server status and logs:

```bash
tail -n 100 /var/log/edge.log
journalctl -u edge -n 100 --no-pager
```

## Related Documentation

- [Deployment & Parameters](./deploy.md)
- [Configuration Reference](./config-reference.md)
- [Operations & Pairing](./management.md)
- [WireGuard Networking](../wireguard-networking.md)
