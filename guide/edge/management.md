# Operations & Pairing

> Manage MarMesh Edge Server service status, edition detection, pairing, and daily operations. For installation, parameters, and upgrades, see [Deployment & Parameters](./deploy.md).

## Services and Common Paths

| Item | Path or name |
| --- | --- |
| Binary | `/usr/local/bin/edge` |
| Configuration | `/etc/edge/config.yaml` |
| Data directory | `/var/lib/edge` |
| PID file | `/var/lib/edge/RUNNING` |
| IPC Socket | `/var/lib/edge/.edge.sock` |
| Log | `/var/log/edge.log` |
| systemd service | `edge.service` |
| systemd unit | `/etc/systemd/system/edge.service` |

Both Standalone and Cloud use `edge.service`, so they cannot coexist on the same host.

## Check Status

```bash
systemctl status edge --no-pager
systemctl is-active edge
systemctl is-enabled edge
sudo /usr/local/bin/edge server status --config /etc/edge/config.yaml
```

View logs:

```bash
journalctl -u edge -f
tail -f /var/log/edge.log
```

Restart or reload the service:

```bash
sudo systemctl restart edge
sudo systemctl daemon-reload
```

Run `daemon-reload` only after modifying the systemd unit file.

## Determine Standalone or Cloud

Do not compare only `Version:`. Standalone and Cloud can use the same version number. First run:

```bash
sudo /usr/local/bin/edge version
```

Standalone prints `Edition: standalone`, and Cloud prints `Edition: cloud`:

```text
Product: MarMesh Edge Server
Edition: standalone
Version: 1.5.0
Build:   -
Commit:  -
Runtime:  go1.27.0
```

If an older build does not include `Edition:`, or the binary is unavailable, read the service description:

```bash
systemctl show edge.service --property=Description --value
```

- `MarMesh Standalone Edge Server` identifies the Standalone edition.
- `MarMesh Cloud Edge Server` identifies the Cloud edition.

The MCP `edge_pair_server` tool uses the same detection order: it reads `Edition:` first and falls back to the service description.

## Pairing

### MarMesh Standalone Edge Server

Standalone requires manual pairing. After the service starts, generate a one-time Pairing Token on the server:

```bash
sudo /usr/local/bin/edge pair generate \
  --owner \
  --config /etc/edge/config.yaml
```

To pair a regular device, omit `--owner`:

```bash
sudo /usr/local/bin/edge pair generate \
  --config /etc/edge/config.yaml
```

Add `--qr` to also display a QR code. The output includes:

- Edge ID
- Tunnel Address
- One-time Pairing Token
- Certificate role

The Pairing Token is valid for one hour and can be used only once. Show it only to the user performing the pairing; do not send it to MCP, write it into tickets, or expose it in public logs.

Check local pairing status:

```bash
sudo /usr/local/bin/edge pair status --config /etc/edge/config.yaml
```

### MarMesh Cloud Edge Server

Cloud is the centrally coordinated edition and does not support server-side `edge pair generate`. Use the MarMesh client or [dash.tunnel6.com](https://dash.tunnel6.com) to manage the server. Accounts, pairing, and cross-device sync are handled by the tunnel6.com account system.

If MCP returns `supported: false` and points to `https://dash.tunnel6.com`, this is expected behavior for the Cloud edition.

## Bring Online and Offline

```bash
sudo /usr/local/bin/edge server online --config /etc/edge/config.yaml
sudo /usr/local/bin/edge server offline --config /etc/edge/config.yaml
```

These commands resume or pause local channel services; they do not start or stop `edge.service`.

## Upgrade

For upgrade steps, parameter preservation, and configuration backup, see [Deployment & Parameters: Upgrade](./deploy.md#upgrade).

## Runtime Troubleshooting

| Symptom | Check first |
| --- | --- |
| Service fails to start | `systemctl status edge --no-pager`, `journalctl -u edge -n 100 --no-pager`, `/var/log/edge.log` |
| Service is active but clients cannot connect | `ss -H -lntu`, `edge server status`, and whether the Tunnel and proxy ports are allowed by the firewall and cloud security group |
| Status says the service is not running | Confirm `edge.service` is active and check `/var/log/edge.log` |
| Cannot generate a Pairing Token | Confirm the edition is Standalone and `edge.service` is running |
| Cloud rejects a pairing command | Cloud does not support server-side pairing; use the MarMesh client or dash.tunnel6.com |
| Configuration changes do not take effect | Restart `edge.service` and confirm you modified the `--config` file actually loaded by the service |
| Another edition was previously installed on the host | Both editions use `edge.service`; back up everything and remove the old edition first |

For deployment-stage issues, see [Deployment & Parameters: Deployment Troubleshooting](./deploy.md#deployment-troubleshooting). For more questions, see [FAQ](./faq.md).
