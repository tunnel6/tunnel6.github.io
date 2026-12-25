# Deployment & Parameters

> Privately deploy **MarMesh Standalone Edge Server** or **MarMesh Cloud Edge Server** on a Linux server you control. Both editions use the same installer, deployment parameters, startup parameters, paths, ports, configuration format, and `edge.service`. They differ only in their default binary source and centralized coordination model.

## Prerequisites

- A Linux server; a public IPv4 address or public DNS name is recommended.
- Working `systemd`.
- `amd64` or `arm64` architecture.
- root or `sudo` privileges.
- The installer always requires `ss`.
- The default download sources require `curl` and `sha256sum`; resolving GitHub Actions artifacts for Standalone also requires `jq` and `unzip`.
- Enter a public IP address or DNS name without a scheme, port, or path.

## Choose an Edition

- **MarMesh Standalone Edge Server**: single-server private deployment with no central coordination service. Pair endpoints manually with `edge pair`. Uses GitHub Actions build artifacts by default.
- **MarMesh Cloud Edge Server**: centrally coordinated edition using the tunnel6.com account system, cross-device sync, and management through the MarMesh client or dashboard. Uses GitHub Releases by default.

Both editions run on servers you control. For the full comparison, see [Edition Overview](./index.md#two-editions).

## Installer and Installation Paths

Both editions use `scripts/install-edge.sh` from the Edge repository:

```bash
curl -fsSL https://raw.githubusercontent.com/tunnel6/edge/github/scripts/install-edge.sh \
  -o install-edge.sh
```

If the current release branch is different, obtain `install-edge.sh` from the corresponding Edge repository or build artifact. The installer manages the following paths:

| Item | Path |
| --- | --- |
| Binary | `/usr/local/bin/edge` |
| Configuration | `/etc/edge/config.yaml` |
| Data directory | `/var/lib/edge` |
| PID file | `/var/lib/edge/RUNNING` |
| IPC Socket | `/var/lib/edge/.edge.sock` |
| Log | `/var/log/edge.log` |
| systemd service | `edge.service` |
| systemd unit | `/etc/systemd/system/edge.service` |

::: warning The two editions cannot coexist
Both editions use `edge.service`, `/usr/local/bin/edge`, `/etc/edge`, and `/var/lib/edge`. Only one edition can be installed on a server at a time. Before switching editions, stop the service, back up the configuration and data, and completely remove the old edition.
:::

## Install Standalone

```bash
sudo env \
  MAR_MESH_EDITION=standalone \
  MAR_MESH_EDGE_PUBLIC_IP=203.0.113.10 \
  bash ./install-edge.sh
```

By default, Standalone selects the newest non-expired, architecture-matched build artifact from `tunnel6/edge` GitHub Actions:

| Architecture | Actions artifact | Binary after extraction |
| --- | --- | --- |
| `amd64` | `dist-linux-amd64` | `edge-linux-amd64` |
| `arm64` | `dist-linux-arm64` | `edge-linux-arm64` |

The installer verifies the binary with the `.sha256` file in the same directory. If authentication is required to download Actions artifacts, provide `MAR_MESH_GITHUB_TOKEN` or `GITHUB_TOKEN` in the target server environment:

```bash
sudo env \
  MAR_MESH_EDITION=standalone \
  MAR_MESH_EDGE_PUBLIC_IP=203.0.113.10 \
  MAR_MESH_GITHUB_TOKEN=github_pat_xxx \
  bash ./install-edge.sh
```

Do not send a GitHub Token to MCP. To pin a specific build, use `MAR_MESH_EDGE_ARTIFACT_ID` on the target server.

After installation, complete the one-time Standalone pairing as described in [Operations & Pairing: Pairing](./management.md#pairing).

## Install Cloud

Cloud uses exactly the same installation command as Standalone; only the edition changes to `cloud`:

```bash
sudo env \
  MAR_MESH_EDITION=cloud \
  MAR_MESH_EDGE_PUBLIC_IP=203.0.113.10 \
  bash ./install-edge.sh
```

Cloud downloads and verifies binaries from the [latest tunnel6/edge Release](https://github.com/tunnel6/edge/releases/latest) by default:

```text
https://github.com/tunnel6/edge/releases/latest/download/edge-linux-amd64
https://github.com/tunnel6/edge/releases/latest/download/edge-linux-arm64
https://github.com/tunnel6/edge/releases/latest/download/edge-linux-amd64.sha256
https://github.com/tunnel6/edge/releases/latest/download/edge-linux-arm64.sha256
```

After installation, manage accounts, devices, and cross-device sync through the MarMesh client or [dash.tunnel6.com](https://dash.tunnel6.com). Cloud does not support server-side `edge pair generate`.

::: tip There is no separate Cloud installer
Cloud is not hosted by tunnel6.com and does not require a different installation flow. Use the same `install-edge.sh` with `MAR_MESH_EDITION=cloud`.
:::

## Offline and Custom Binaries

For offline installation or a pinned version, use the following overrides:

| Method | Installer environment variable | MCP parameter |
| --- | --- | --- |
| Local binary on the target server | `MAR_MESH_EDGE_BIN` | `binary_path` |
| Explicit HTTP/HTTPS download URL | `MAR_MESH_EDGE_URL` | `binary_url` |
| Reuse the installed binary | `MAR_MESH_EDGE_KEEP_EXISTING=1` | — |

The installer selects a binary in this order: a local binary when present; otherwise an explicit URL; if neither is provided and `MAR_MESH_EDGE_KEEP_EXISTING=1` is set, the installed binary; otherwise the edition's default source.

When a `.sha256` file with the same name is present next to the explicit URL or local binary, the installer verifies integrity. The default download sources require a checksum file.

## Deployment Parameters and Environment Variables

The following parameters behave identically in Standalone and Cloud. The MCP deployment assistant uses the same parameters; MCP parameters not listed here use the installer defaults when omitted.

### Basic and Download Parameters

| Installer environment variable | MCP parameter | Default | Description |
| --- | --- | --- | --- |
| `MAR_MESH_EDITION` | `edition` | `standalone` | `standalone` or `cloud`. |
| `MAR_MESH_EDGE_PUBLIC_IP` | `public_ip` | Auto-detected | Public IP or DNS name; required in MCP. |
| `MAR_MESH_EDGE_BASE_DOMAIN` | `base_domain` | Empty | Enables the HTTP/HTTPS domain proxy when set; disabled when empty. |
| `MAR_MESH_EDGE_BIN` | `binary_path` | `/tmp/edge` | Local binary path on the target server; used first when the file exists. |
| `MAR_MESH_EDGE_URL` | `binary_url` | Empty | Explicit binary download URL that overrides the edition's default source. |
| `MAR_MESH_EDGE_KEEP_EXISTING` | — | `0` | When set to `1`, reuse the installed `/usr/local/bin/edge`. |
| `MAR_MESH_EDGE_ARTIFACT_ID` | — | Empty | Pin the GitHub Actions artifact used by Standalone. |
| `MAR_MESH_GITHUB_TOKEN` / `GITHUB_TOKEN` | — | Empty | Used by Standalone to download restricted Actions artifacts; do not send to MCP. |
| `MAR_MESH_GITHUB_REPO` | — | `tunnel6/edge` | Override the GitHub repository; use only for a mirror or test repository. |

### Port and WireGuard Parameters

| Installer environment variable | MCP parameter | Default | Description |
| --- | --- | --- | --- |
| `MAR_MESH_EDGE_TUNNEL_PORT` | `tunnel_port` | `9443` | Tunnel TCP port. |
| `MAR_MESH_EDGE_HTTP_PORT` | `http_port` | `18080` | HTTP proxy port. |
| `MAR_MESH_EDGE_HTTPS_PORT` | `https_port` | `18443` | HTTPS proxy port. |
| `MAR_MESH_EDGE_TCP_PORT_MIN` | `tcp_port_min` | `41000` | Lower bound of the TCP channel port range. |
| `MAR_MESH_EDGE_TCP_PORT_MAX` | `tcp_port_max` | `42000` | Upper bound of the TCP channel port range. |
| `MAR_MESH_EDGE_UDP_PORT_MIN` | `udp_port_min` | `41000` | Lower bound of the UDP channel port range. |
| `MAR_MESH_EDGE_UDP_PORT_MAX` | `udp_port_max` | `42000` | Upper bound of the UDP channel port range. |
| `MAR_MESH_EDGE_WG_PORT_BASE` | `wg_port_base` | `59021` | First UDP port for WireGuard relay. |
| `MAR_MESH_EDGE_WG_PORT_SPAN` | `wg_port_span` | `20` | Number of ports reserved for WireGuard relay. |
| `MAR_MESH_EDGE_WG_PREFIX` | `wg_prefix` | `wg-edge0` | WireGuard interface prefix. |
| `MAR_MESH_EDGE_WG_SUBNET` | `wg_subnet` | `10.99.0.1/24` | WireGuard IPv4 subnet. |

## Startup Parameters

The systemd unit generated by the installer starts Edge with:

```bash
/usr/local/bin/edge server start --config /etc/edge/config.yaml --data /var/lib/edge
```

Command-line parameters provide temporary overrides for the current startup. For persistent changes, write them to `/etc/edge/config.yaml` and restart `edge.service`; do not pile many override parameters into the systemd `ExecStart`. The following command is always the source of truth for the complete parameter list:

```bash
edge server start --help
```

### General, Logging, and Injection

| Parameter | Description |
| --- | --- |
| `--config`, `-c` | Specify the YAML configuration file; the system service uses `/etc/edge/config.yaml`. |
| `--data` | Override the data directory; the system service uses `/var/lib/edge`. |
| `--daemon`, `-d` | Run as a daemon; systemd is recommended in production. |
| `--public` | Public IP or DNS name without a port; overrides `node.public_address`. |
| `--pprof-addr` | Enable a pprof HTTP listener, for example `127.0.0.1:6060`; disabled when empty. |
| `--log-level` | Global log level. |
| `--log.output` | Log output: `console` or `file`. |
| `--log.file` | Log file path used when `log.output=file`. |
| `--log.level` | Override log level: `debug`, `info`, `warn`, `error`, `fatal`, or `panic`. |
| `--startup.config_json` | JSON startup configuration injection used by MCP or automated deployment. |
| `--startup.config_b64` | Base64-encoded JSON startup configuration injection; cannot be combined with `--startup.config_json`. |

When startup configuration injection is used, the `TUNNEL_LISTEN` and `PUBLIC_ADDRESS` environment variables can override the corresponding fields.

### Tunnel and Domains

| Parameter | Description |
| --- | --- |
| `--tunnel.listen` | Tunnel listen address, for example `0.0.0.0:9443`. |
| `--tunnel.max_sessions` | Maximum number of concurrent sessions. |
| `--tunnel.limits.max_per_session` | Number of tunnels allowed per session; `0` means unlimited. |
| `--tunnel.limits.max_total` | Total number of tunnels for this Edge; `0` means unlimited. |
| `--tunnel.tls.ca` | Path to the Tunnel TLS CA certificate. |
| `--tunnel.tls.cert` | Path to the Tunnel TLS certificate. |
| `--tunnel.tls.key` | Path to the Tunnel TLS private key. |
| `--domain` | Custom HTTP domain. |
| `--channel.base_domain` | Base domain for the HTTP channel; required when using the HTTP proxy. |
| `--channel.alias_domain_policy` | Alias domain policy: `disabled`, `optional`, or `required`. |
| `--channel.https.certificate_source` | HTTPS certificate source: `dns01` or `upload`. |

### HTTP/HTTPS and TCP/UDP

| Parameter | Description |
| --- | --- |
| `--channel.http.enable` | Enable or disable the HTTP/HTTPS proxy. |
| `--channel.http.port` | HTTP proxy port. |
| `--channel.https.port` | HTTPS proxy port. |
| `--channel.http.addr` | HTTP proxy listen address. |
| `--channel.http.timeout` | HTTP request timeout. |
| `--channel.http.buffer` | HTTP read buffer size; supports `K` and `M` suffixes. |
| `--channel.http.buffer.lock` | Lock the buffer and disable dynamic windows. |
| `--channel.http.eager_start` | Start the HTTP proxy immediately on startup. |
| `--channel.tcp.enable` | Enable or disable the TCP channel. |
| `--channel.tcp.port_min` | Lower bound of the TCP channel port range. |
| `--channel.tcp.port_max` | Upper bound of the TCP channel port range. |
| `--channel.udp.enable` | Enable or disable the UDP channel. |
| `--channel.udp.port_min` | Lower bound of the UDP channel port range. |
| `--channel.udp.port_max` | Upper bound of the UDP channel port range. |

### WireGuard, P2P, and Capabilities

| Parameter | Description |
| --- | --- |
| `--channel.wireguard.enable` | Enable or disable WireGuard relay handling. |
| `--channel.wireguard.relay_enabled` | Enable the Edge relay environment for networks that support relay. |
| `--channel.wireguard.public_endpoint` | Public WireGuard relay address advertised to peers, without a port. |
| `--server.capabilities.auto_enable` | Automatically enable services based on client capabilities. |
| `--server.capabilities.p2p` | Enable or disable P2P capability on Edge. |
| `--channel.p2p.udp_addr` | P2P UDP listen address; P2P is enabled when non-empty. |

## Default Ports and Firewall

The following are the **default deployment values generated by the installer** and are identical for Standalone and Cloud:

| Purpose | Default |
| --- | --- |
| Tunnel | `9443/tcp` |
| HTTP proxy | `18080/tcp`; enabled when `MAR_MESH_EDGE_BASE_DOMAIN` is set |
| HTTPS proxy | `18443/tcp`; enabled when `MAR_MESH_EDGE_BASE_DOMAIN` is set |
| TCP channel | `41000-42000/tcp` |
| UDP channel | `41000-42000/udp` |
| WireGuard relay | `59021-59040/udp` |
| WireGuard subnet | `10.99.0.1/24` |

These are installer defaults, not built-in fallbacks for every bare-binary scenario. When neither the installer nor explicit configuration is used, built-in binary defaults may differ. Actual ports are always determined by `/etc/edge/config.yaml` and startup parameter overrides.

The installer does not modify the firewall automatically. Confirm that the system firewall and cloud security group allow the actual configured values, for example with UFW:

```bash
sudo ufw allow 9443/tcp
sudo ufw allow 41000:42000/tcp
sudo ufw allow 41000:42000/udp
sudo ufw allow 59021:59040/udp
```

Allow `18080/tcp` and `18443/tcp` only when the HTTP/HTTPS domain proxy is enabled.

## Verify Installation

```bash
sudo /usr/local/bin/edge version
sudo systemctl status edge --no-pager
systemctl is-active edge
systemctl is-enabled edge
sudo /usr/local/bin/edge server status --config /etc/edge/config.yaml
```

`edge version` should show the corresponding edition:

```text
Edition: standalone
```

Or:

```text
Edition: cloud
```

The service should be `active` and `enabled`. Do not compare only `Version:`; to verify the edition further, see [Operations & Pairing: Determine Standalone or Cloud](./management.md#determine-standalone-or-cloud).

Management entry points after installation:

- **Standalone**: generate a one-time Pairing Token as described in [Pairing](./management.md#pairing).
- **Cloud**: manage the server through the MarMesh client or [dash.tunnel6.com](https://dash.tunnel6.com).

## Upgrade

Re-run the latest `install-edge.sh` with the same edition and the deployment parameters you want to preserve. The installer stops the old service, replaces the binary, backs up the existing `config.yaml`, preserves the data directory, and then starts the new service.

```bash
sudo env \
  MAR_MESH_EDITION=standalone \
  MAR_MESH_EDGE_PUBLIC_IP=203.0.113.10 \
  bash ./install-edge.sh
```

```bash
sudo env \
  MAR_MESH_EDITION=cloud \
  MAR_MESH_EDGE_PUBLIC_IP=203.0.113.10 \
  bash ./install-edge.sh
```

The installer backs up the old configuration but regenerates `config.yaml` from the current installation parameters; it does not merge manual edits. Before upgrading, record custom parameters such as `MAR_MESH_EDGE_BASE_DOMAIN`, ports, and WireGuard settings, then verify each one after upgrading.

## Deployment Troubleshooting

```bash
systemctl status edge --no-pager
journalctl -u edge -n 100 --no-pager
tail -n 100 /var/log/edge.log
```

With the default download sources, Standalone must be able to access GitHub Actions artifacts and Cloud must be able to access GitHub Releases. Private repositories may require `MAR_MESH_GITHUB_TOKEN` or `GITHUB_TOKEN` in the target server environment. Missing `jq`, `unzip`, `curl`, or `sha256sum`, as well as corporate network proxies or restricted GitHub access, can cause downloads to fail. In that case, switch to a reviewed local binary or an explicit download URL.

Other common causes include occupied ports, an unresolvable public address, or a firewall that does not allow the ports. For runtime issues, see [Operations & Pairing: Runtime Troubleshooting](./management.md#runtime-troubleshooting). For common questions, see [FAQ](./faq.md).
