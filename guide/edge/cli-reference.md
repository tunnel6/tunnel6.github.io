# CLI Reference

> Common command-line operations for MarMesh Edge Server. All commands use the same `edge` binary.

## Basic Usage

```bash
edge <command> [subcommand] [flags]
```

Common global parameters:

| Parameter | Description |
| --- | --- |
| `--config`, `-c` | Specify `config.yaml`. |
| `--data` | Override the data directory. |
| `--log-level` | `debug`, `info`, `warn`, or `error`. |
| `--help` | Show command help. |

Production paths usually require `sudo`.

## Version

```bash
edge version
```

Standalone output includes:

```text
Product: MarMesh Edge Server
Edition: standalone
Version: 1.5.0
Build:   -
Commit:  -
Runtime:  go1.27.0
```

Do not compare only `Version:`. To determine the edition, use `Edition:` or:

```bash
systemctl show edge.service --property=Description --value
```

## Service Management

```bash
edge server start --config /etc/edge/config.yaml
edge server stop
edge server restart --config /etc/edge/config.yaml
edge server status --config /etc/edge/config.yaml
edge server online --config /etc/edge/config.yaml
edge server offline --config /etc/edge/config.yaml
```

- `start` runs in the foreground; production environments usually manage it through `edge.service`.
- `stop` and `restart` operate on the local process.
- `online` / `offline` resume or pause local channel services; they do not start or stop `edge.service`.
- You can use `edge server start --daemon` for background daemon mode, but systemd is recommended.

For complete startup override parameters, see [Deployment & Parameters: Startup Parameters](./deploy.md#startup-parameters).

Common service operations:

```bash
sudo systemctl status edge --no-pager
sudo systemctl restart edge
journalctl -u edge -f
```

## Pairing

```bash
edge pair generate --owner --config /etc/edge/config.yaml
edge pair generate --config /etc/edge/config.yaml
edge pair generate --qr --config /etc/edge/config.yaml
edge pair status --config /etc/edge/config.yaml
```

- `--owner`: grants administrative permissions.
- Without `--owner`: generates a regular device pairing command.
- `--qr`: also displays a QR code.
- The Pairing Token is valid for one hour and can be used only once.
- `edge.service` must be running.
- The Cloud edition does not support server-side pairing commands; use the MarMesh client or [dash.tunnel6.com](https://dash.tunnel6.com).

## Tunnels and Channels

```bash
edge tunnel list --all
edge tunnel info <tunnel-id>
edge tunnel remove <tunnel-id>
edge tunnel clean --days 7

edge channel list --all
edge channel info <channel-id>
```

`tunnel remove` is a soft delete; `tunnel clean` permanently removes deleted tunnels older than the specified number of days. Confirm the scope before running cleanup.

## WireGuard Networks

```bash
edge networks list
edge networks info <network-id>
edge networks members <network-id>
edge networks remove <network-id>
edge networks rate-limit <network-id> query
edge networks rate-limit <network-id> query <peer-ip>
edge networks rate-limit <network-id> set <peer-ip> 125000
edge networks rate-limit <network-id> set <peer-ip> 125000 500000
edge networks rate-limit <network-id> remove <peer-ip>
```

Rate-limit values are in bytes/sec. The examples above represent an approximate 1 Mbps guaranteed rate and a 1 Mbps guaranteed rate with a 4 Mbps peak.

## Certificate Migration

`edge cert migrate` rotates the local CA, and every client must be paired again. Run it only after fully understanding the impact and completing a backup:

```bash
edge cert migrate --acknowledge-repairing
```

Stop Edge before running it:

```bash
sudo systemctl stop edge
sudo edge cert migrate --acknowledge-repairing
sudo systemctl start edge
```

## Troubleshooting

```bash
edge --help
edge server --help
edge server start --help
edge pair --help
edge networks --help
edge networks rate-limit --help
```

For startup parameters, see [Deployment & Parameters](./deploy.md#startup-parameters). For configuration settings, see [Configuration Reference](./config-reference.md). For service status and pairing, see [Operations & Pairing](./management.md).
