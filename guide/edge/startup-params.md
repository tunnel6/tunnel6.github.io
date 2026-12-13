# Edge Startup Parameters Reference

> `edge server start` flags with types, defaults, and allowed/reference values.

---

## 📋 Overview

Edge server is started and configured through command-line parameters. For startup-config fields, the runtime order is:

```
CLI Parameters > Environment Variables > Startup Config JSON > YAML Config File > Defaults
```

If no `--startup.config_b64` or `--startup.config_json` is provided, the CLI still overrides the YAML config. The startup config is cached in `.edge_startup.json` and reused on later starts until replaced.

### Basic Usage

```bash
# Start in foreground
./edge server start --config config.yaml

# Start in daemon mode
./edge server start --config config.yaml --daemon

# Specify public address
./edge server start --config config.yaml --public 203.0.113.1
```

---

## Parameter List

### Global Flags

| Parameter | Type | Default | Values / Reference | Description |
|-----------|------|---------|--------------------|-------------|
| `--data` | string | platform default | `/var/lib/edge`, `~/.edge` | Data directory path |
| `--log-level` | string | `info` | `debug` \| `info` \| `warn` \| `error` | Root log level |

### Process & Paths

| Parameter | Short | Type | Default | Values / Reference | Description |
|-----------|-------|------|---------|--------------------|-------------|
| `--config` | `-c` | string | `~/.yat/config.yml` | `~/.yat/config.yml`, `~/.yat/config.yaml` | Config file path; the `.yaml` variant is used as fallback when `.yml` is absent |
| `--daemon` | `-d` | bool | `false` | `true` \| `false` | Run in daemon mode |
| `--help` | `-h` | bool | `false` | `true` \| `false` | Show command help |
| `--pid-file` | | string | platform default | `/var/lib/edge/RUNNING`, `~/.edge/RUNNING` | PID file path |
| `--sock-file` | | string | platform default | `/var/lib/edge/.edge.sock`, `~/.edge/.edge.sock` | IPC socket file path |

### Core Network

| Parameter | Type | Default | Values / Reference | Description |
|-----------|------|---------|--------------------|-------------|
| `--public` | string | empty | `203.0.113.1`, `edge.example.com` | Public IP or domain without port |
| `--domain` | string | empty | `apps.example.com` | Custom domain for HTTP channels |
| `--controller.address` | string | empty | `captain.yat.io:8808`, `captain.example.com:8808` | Controller server address |
| `--channel.alias_domain_policy` | string | empty | `disabled` \| `optional` \| `required` | Alias domain policy |
| `--tunnel.listen` | string | empty | `0.0.0.0:9000` | Tunnel listen address |
| `--tunnel.max_sessions` | int | `0` | `1000` | Max sessions; `0` retains the config value |

### TLS Certificates

| Parameter | Type | Default | Values / Reference | Description |
|-----------|------|---------|--------------------|-------------|
| `--tunnel.tls.ca` | string | empty | `/etc/yat/edge/ca.crt` | TLS CA certificate path |
| `--tunnel.tls.cert` | string | empty | `/etc/yat/edge/server.crt` | TLS server certificate path |
| `--tunnel.tls.key` | string | empty | `/etc/yat/edge/server.key` | TLS server private key path |

### HTTP Channels

| Parameter | Type | Default | Values / Reference | Description |
|-----------|------|---------|--------------------|-------------|
| `--channel.http.enable` | bool | `true` | `true` \| `false` | Enable HTTP channels/proxy |
| `--channel.http.port` | uint16 | `0` | `80` | HTTP proxy port |
| `--channel.https.port` | uint16 | `0` | `443` | HTTPS proxy port |
| `--channel.http.addr` | string | empty | `:80`, `127.0.0.1:8080` | HTTP proxy listen address |
| `--channel.http.timeout` | duration | `0` | `30s` | HTTP proxy request timeout |
| `--channel.http.buffer` | string | empty | `16K`, `1M` | HTTP channel read buffer size (K/M suffix) |
| `--channel.http.buffer.lock` | bool | `false` | `true` \| `false` | Lock buffer size and disable the dynamic window |
| `--channel.http.eager_start` | bool | `false` | `true` \| `false` | Start HTTP proxy on boot |

### TCP / UDP Channels

| Parameter | Type | Default | Values / Reference | Description |
|-----------|------|---------|--------------------|-------------|
| `--channel.tcp.enable` | bool | `true` | `true` \| `false` | Enable TCP channels |
| `--channel.tcp.port_min` | uint16 | `0` | `30000` | TCP port range start |
| `--channel.tcp.port_max` | uint16 | `0` | `40000` | TCP port range end |
| `--channel.udp.enable` | bool | `true` | `true` \| `false` | Enable UDP channels |
| `--channel.udp.port_min` | uint16 | `0` | `30000` | UDP port range start |
| `--channel.udp.port_max` | uint16 | `0` | `40000` | UDP port range end |

### WireGuard

| Parameter | Type | Default | Values / Reference | Description |
|-----------|------|---------|--------------------|-------------|
| `--channel.wireguard.enable` | bool | `true` | `true` \| `false` | Enable WireGuard handlers |
| `--channel.wireguard.relay_enabled` | bool | `false` | `true` \| `false` | Enable the Edge-hosted WireGuard relay runtime for relay-capable networks |
| `--channel.wireguard.public_endpoint` | string | empty | `203.0.113.1`, `edge.example.com` | WireGuard relay public address without port; defaults to `--public` / `node.public_address` |

### P2P

| Parameter | Type | Default | Values / Reference | Description |
|-----------|------|---------|--------------------|-------------|
| `--channel.p2p.udp_addr` | string | empty | `0.0.0.0:9000` | P2P UDP listen address; a non-empty address enables P2P |
| `--server.capabilities.auto_enable` | bool | `true` | `true` \| `false` | Auto-enable services based on client capabilities |
| `--server.capabilities.p2p` | bool | `true` | `true` \| `false` | Enable P2P capability |

### Tunnel Limits

| Parameter | Type | Default | Values / Reference | Description |
|-----------|------|---------|--------------------|-------------|
| `--tunnel.limits.max_per_session` | int | `0` | `0`, `5`, `10` | Max tunnel definitions per user session; `0=unlimited`, negative values normalized to `0` |
| `--tunnel.limits.max_total` | int | `0` | `0`, `1000` | Max tunnel definitions for this Edge; `0=unlimited`, negative values normalized to `0` |

<a id="edge-start-cert-algorithm"></a>

### Certificates & CSR

> ⭐ Key parameter: **`--cert.algorithm`**

| Parameter | Type | Default | Values / Reference | Description |
|-----------|------|---------|--------------------|-------------|
| **`--cert.algorithm`** | string | empty | `rsa4096` \| `mldsa87` \| `dual` | Certificate algorithm mode; explicitly passing an empty value is an error |
| `--csr.forwarder.enable` | bool | `true` | `true` \| `false` | Enable CSR forwarder |
| `--csr.forwarder.subca_serial` | string | empty | sub-CA serial number | CSR forwarder sub-CA serial |

### Logging

| Parameter | Type | Default | Values / Reference | Description |
|-----------|------|---------|--------------------|-------------|
| `--log.output` | log_output | empty | `console` \| `file` | Log output mode; `edge server start` defaults to `file` when unset |
| `--log.file` | string | empty | `/var/log/edge.log` | Log file path when `--log.output=file` |
| `--log.level` | string | empty | `debug` \| `info` \| `warn` \| `error` \| `fatal` \| `panic` | Deployment log level; the global default is `info` |

### Diagnostics

| Parameter | Type | Default | Values / Reference | Description |
|-----------|------|---------|--------------------|-------------|
| `--pprof-addr` | string | empty | `127.0.0.1:6060` | pprof HTTP listen address; empty disables pprof |

### Startup Config Injection

| Parameter | Type | Default | Values / Reference | Description |
|-----------|------|---------|--------------------|-------------|
| `--startup.config_b64` | string | empty | Base64-encoded JSON | Startup config as Base64 JSON; commonly delivered by Captain |
| `--startup.config_json` | string | empty | raw JSON | Startup config as raw JSON |

The two startup-config parameters are mutually exclusive.

---

## Startup Config JSON

The injected JSON follows the `config.StartupParams` schema. Environment variables `CONTROLLER_ADDRESS`, `TUNNEL_LISTEN`, and `PUBLIC_ADDRESS` override the corresponding JSON values; explicit CLI flags override both. The public address resolver itself prefers `PUBLIC_IP`, then `--public`, then `node.public_address`.

```json
{
  "controller": { "address": "captain.yat.io:8808" },
  "node": {
    "public_address": "203.0.113.1",
    "scope": "private",
    "cert_algorithm": "rsa4096"
  },
  "tunnel": {
    "listen": "0.0.0.0:9000",
    "max_sessions": 1000,
    "limits": { "max_per_session": 5, "max_total": 1000 },
    "tls": { "ca": "", "cert": "", "key": "" }
  },
  "channel": {
    "custom_domain": "",
    "alias_domain_policy": "optional",
    "http": {
      "enable": true,
      "port": 80,
      "addr": "",
      "timeout": "30s",
      "buffer": "16K",
      "buffer_lock": false,
      "eager_start": false
    },
    "https": { "port": 443 },
    "tcp": { "enable": true, "port_min": 30000, "port_max": 40000 },
    "udp": { "enable": true, "port_min": 30000, "port_max": 40000 },
    "wireguard": {
      "enable": true,
      "relay_enabled": true,
      "public_endpoint": "203.0.113.1"
    },
    "p2p": { "udp_addr": "" }
  },
  "server": {
    "capabilities": { "auto_enable": true, "p2p": true }
  }
}
```

`node.scope` and `node.type` are accepted aliases for one another and must not conflict. Supported node scopes are `private`, `public`, and `shared`.

---

## 🔗 Related Documentation

- [Edge Server Management](./management.md) — Deploy and manage Edge
- [Config Reference](./config-reference.md) — YAML configuration reference
- [WireGuard Networking](../wireguard-networking.md) — WireGuard detailed configuration

---

*MarMesh Team - Making intranet penetration simpler*
