# Edge WireGuard Configuration Guide

> Enable and configure WireGuard networking on Edge servers

---

## 📋 Overview

> 📖 For detailed networking guide, see [WireGuard Networking Guide](../wireguard-networking.md#self-hosted-edge-configuration)

---

## System Requirements

| Item | Requirement | Notes |
|------|-------------|-------|
| **OS** | Linux | Only Linux supports WireGuard relay |

---

## Configuration Parameters

### YAML Configuration (config.yaml)

```yaml
proxy:
  wireguard:
    enabled: true                    # Enable WireGuard functionality
    relay_enabled: true              # Enable relay forwarding
    public_endpoint: "edge.example.com"  # Edge public address (no port)
    listen_port_base: 58021          # WG interface listen port base
```

For complete WireGuard config items, see [Config Reference](./config-reference.md#4-4-wireguard-proxy-wireguard).

### CLI Flags

| Flag | Default | Description |
|------|---------|-------------|
| `--channel.wireguard.enable` | `true` | Enable WireGuard functionality |
| `--channel.wireguard.relay_enabled` | `false` | Enable Edge-hosted WireGuard relay |
| `--channel.wireguard.public_endpoint` | Same as `--public` | WireGuard relay public address |

::: warning
CLI flags have the highest priority: they override environment variables, cached startup config, and YAML configuration.
:::

---

## Firewall & Ports

Edge WireGuard requires the following UDP ports to be open:

| Port Range | Purpose | Notes |
|------------|---------|-------|
| `58021+` | WG interface listen port | One port per network |

::: tip
No additional per-peer relay ports needed. Just allow the WG interface ports.
:::

```bash
# UFW method
sudo ufw allow 58021:58100/udp   # WG interface ports

# iptables method
sudo iptables -A INPUT -p udp --dport 58021:58100 -j ACCEPT
```

---

## 🔗 Related Documentation

- [Edge Server Management](./management.md) — Deploy and manage Edge
- [WireGuard Networking Guide](../wireguard-networking.md) — Complete WireGuard networking guide
- [Config Reference](./config-reference.md) — YAML configuration reference
- [Startup Parameters](./startup-params.md) — Command-line parameter reference

---

*MarMesh Team - Making intranet penetration simpler*
