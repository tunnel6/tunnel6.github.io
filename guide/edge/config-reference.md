# Configuration Reference

> This page lists the `config.yaml` settings most commonly used for MarMesh Edge Server deployment and operations. The authoritative template is `config.example.yaml` in the Edge repository: [tunnel6/edge](https://github.com/tunnel6/edge).

Standalone and Cloud use the same installer and write `/etc/edge/config.yaml` by default. Their configuration format and default deployment values are identical; only the binary download source and centralized coordination model differ.

## Configuration Loading Order

Priority from highest to lowest:

1. Command-line parameters
2. Startup configuration injection (MCP `--startup.config_json` / `--startup.config_b64`)
3. YAML configuration file
4. Binary built-in defaults

When startup configuration injection is used, the `TUNNEL_LISTEN` and `PUBLIC_ADDRESS` environment variables can override the corresponding fields. Use command-line overrides for temporary troubleshooting; for persistent changes, edit the `config.yaml` file that is actually loaded and restart `edge.service`.

## Minimal Configuration Example

```yaml
node:
  name: "edge"
  public_address: "203.0.113.10"

data_dir: "/var/lib/edge"

tunnel:
  listen: "0.0.0.0:9443"
  max_sessions: 1000
  session_timeout: 5m
  limits:
    max_per_session: 5
    max_total: 1000
  tls:
    enabled: true
    ca: ""
    cert: ""
    key: ""

log:
  output: "file"
  level: "info"
  file: "/var/log/edge.log"

proxy:
  http:
    enabled: true
    port: 18080
    https_port: 18443
    certificate_source: "upload"
    addr: "0.0.0.0:18080"
    timeout: 30s
    buffer: "16K"
    buffer_lock: false
    eager_start: false
  tcp:
    enabled: true
    port_min: 41000
    port_max: 42000
  udp:
    enabled: true
    port_min: 41000
    port_max: 42000
  wireguard:
    enabled: true
    interface_prefix: "wg-edge0"
    subnet: "10.99.0.1/24"
    listen_port_base: 59021
    key_dir: "/var/lib/edge/wireguard/keys"
    public_endpoint: "203.0.113.10"
    relay_enabled: true

channel:
  base_domain: "apps.example.com"
  custom_domain: ""
  alias_domain_policy: "disabled"
  p2p:
    enabled: false
    udp_addr: ""
```

When `channel.base_domain` is empty, the installer disables the HTTP/HTTPS proxy by default.

## Common Settings

| Setting | Description |
| --- | --- |
| `node.name` | Display name of Edge. |
| `node.id` | Usually left empty; Edge generates it automatically and reads it from the data directory. |
| `node.zone` | Node region identifier. |
| `node.type` | Node type: `private`, `public`, or `shared`. |
| `node.public_address` | Public IP or DNS name, without protocol or port. |
| `data_dir` | Data directory; default `/var/lib/edge`. |
| `tunnel.listen` | Tunnel listen address that clients use to connect to Edge. |
| `tunnel.max_sessions` | Maximum number of concurrent sessions. |
| `tunnel.session_timeout` | Session timeout. |
| `tunnel.limits.max_per_session` | Number of tunnels allowed per session; `0` means unlimited. |
| `tunnel.limits.max_total` | Total number of tunnels for this Edge; `0` means unlimited. |
| `tunnel.tls.ca/cert/key` | When empty, Edge CA and TLS material in the data directory are used. |
| `proxy.http.enabled` | Whether to enable the HTTP/HTTPS proxy. |
| `proxy.http.port` | HTTP listen port. |
| `proxy.http.https_port` | HTTPS listen port. |
| `proxy.http.addr` | HTTP proxy listen address. |
| `proxy.http.timeout` | HTTP request timeout. |
| `proxy.http.buffer` | HTTP read buffer size; supports `K` and `M` suffixes. |
| `proxy.http.buffer_lock` | Lock the buffer and disable dynamic windows. |
| `proxy.http.eager_start` | Start the HTTP proxy immediately on startup. |
| `proxy.http.certificate_source` | HTTPS certificate source: `dns01` or `upload`. |
| `proxy.tcp.enabled` | Whether to enable the TCP channel. |
| `proxy.tcp.port_min/max` | TCP channel port range. |
| `proxy.udp.enabled` | Whether to enable the UDP channel. |
| `proxy.udp.port_min/max` | UDP channel port range. |
| `proxy.wireguard.enabled` | Whether to enable WireGuard relay. |
| `proxy.wireguard.interface_prefix` | WireGuard interface prefix; default deployment value is `wg-edge0`. |
| `proxy.wireguard.subnet` | WireGuard subnet; default deployment value is `10.99.0.1/24`. |
| `proxy.wireguard.listen_port_base` | Starting WireGuard relay listen port; default deployment value is `59021`. |
| `proxy.wireguard.key_dir` | WireGuard key directory. |
| `proxy.wireguard.public_endpoint` | Relay public address advertised to peers. |
| `proxy.wireguard.relay_enabled` | Whether to enable the Edge relay for networks that support relay. |
| `channel.base_domain` | Base domain for the HTTP proxy; when empty, the installer disables the HTTP proxy by default. |
| `channel.custom_domain` | Custom domain; configure according to the actual certificate and DNS design. |
| `channel.alias_domain_policy` | `disabled`, `optional`, or `required`. |
| `channel.p2p.enabled` | Whether to enable P2P. |
| `channel.p2p.udp_addr` | P2P UDP listen address; a non-empty value enables P2P. |
| `log.output` | `console` or `file`. |
| `log.file` | Log file path. |
| `log.level` | `debug`, `info`, `warn`, `error`, `fatal`, or `panic`. |

## Defaults and Ports

For installer-generated default ports, WireGuard subnets, and firewall requirements, see [Deployment & Parameters: Default Ports and Firewall](./deploy.md#default-ports-and-firewall).

When the installer is not used and no explicit configuration is provided, binary built-in fallbacks may differ from the installer's default deployment values. In production, always use `/etc/edge/config.yaml` and startup parameter overrides as the source of truth.

## Modifying Configuration

```bash
sudo cp /etc/edge/config.yaml /etc/edge/config.yaml.bak
sudoedit /etc/edge/config.yaml
sudo systemctl restart edge
sudo /usr/local/bin/edge server status --config /etc/edge/config.yaml
```

Re-running the installer backs up the old configuration but regenerates `config.yaml` from the current installation parameters. Record custom settings before upgrading and verify them after upgrading; see [Deployment & Parameters: Upgrade](./deploy.md#upgrade).

## Port Conflicts

First use `ss` to confirm port usage:

```bash
ss -H -lntu
```

The Tunnel port, TCP/UDP ranges, WireGuard ranges, and enabled HTTP/HTTPS ports must not overlap with other processes. You can also let MCP `edge_evaluate_preflight` return conflict-free `resolved_options` based on probe results.

## Related Documentation

- [Deployment & Parameters](./deploy.md)
- [Operations & Pairing](./management.md)
- [WireGuard](./wireguard.md)
- [CLI Reference](./cli-reference.md)
