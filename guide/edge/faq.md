# FAQ

## Should I choose Standalone or Cloud?

Choose **MarMesh Standalone Edge Server** for a single-server private deployment with no central coordination service and manual pairing. Choose **MarMesh Cloud Edge Server** for the tunnel6.com account system, cross-device sync, and management through the MarMesh client or dashboard. Both editions are private deployments; see [Edition Overview](./index.md#two-editions) for the full comparison.

## Where do I download the binary?

Standalone and Cloud use the same installer but different default binary sources. For download addresses, installation commands, and parameters, see [Deployment & Parameters](./deploy.md).

## The `edge version` numbers match. Is it the same edition?

Not necessarily. Both editions can use the same version number and protocol version, so do not look only at `Version:`. Check `Edition: standalone|cloud`; for older builds, read the `edge.service` description. See [Determine Standalone or Cloud](./management.md#determine-standalone-or-cloud).

## Why can't Cloud generate a server-side pairing command?

Cloud accounts, pairing, and cross-device sync are handled by the tunnel6.com account system. Use the MarMesh client or [dash.tunnel6.com](https://dash.tunnel6.com). An MCP response with `supported: false` is expected behavior.

## Why does `edge pair generate` not return a Pairing Token?

Only MarMesh Standalone Edge Server supports server-side pairing, and `edge.service` must be running. Check in order:

```bash
sudo /usr/local/bin/edge version
systemctl is-active edge
```

For pairing steps and Pairing Token lifetime, see [Operations & Pairing](./management.md#pairing).

## The service is active, but clients cannot connect. What should I check?

Follow [Runtime Troubleshooting](./management.md#runtime-troubleshooting) to check service status, logs, and listening ports, and make sure [Default Ports and Firewall](./deploy.md#default-ports-and-firewall) are allowed for your actual configuration.

## Ports are already in use. What should I do?

Use `ss -H -lntu` to find the process using the port, then stop the conflicting service or change the Edge ports. See [Configuration Reference: Port Conflicts](./config-reference.md#port-conflicts).

## Can both editions be installed on the same machine?

No. Both editions use `edge.service`, `/usr/local/bin/edge`, and `/var/lib/edge`. Before switching editions, stop the service, back up the configuration and data, and completely remove the old edition.

## How do I upgrade?

For both editions, re-run the latest `install-edge.sh` with the same edition and the deployment parameters you want to preserve. See [Deployment & Parameters: Upgrade](./deploy.md#upgrade).

## Does MCP log in to the server and install Edge automatically?

No. MCP provides deployment parameters, generates the installation script, and validates results. Execution is completed by an Agent with terminal access after user confirmation, or by the user on the target server. See [MCP Security Boundaries](./mcp.md#security-boundaries).
