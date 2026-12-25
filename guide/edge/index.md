---
title: MarMesh Edge Server
description: Capabilities of MarMesh Edge Server, differences between Standalone and Cloud editions, and the privacy boundary of private deployments
---

# MarMesh Edge Server

> **MarMesh Edge Server** (or **Edge**) is a privately deployed ingress and relay service running on infrastructure you control. It exposes HTTP, HTTPS, TCP, UDP, and WireGuard traffic to the public internet.

Edge runs on a Linux server under your control. tunnel6.com does not host Edge and has no authority to access or manage the server you deploy.

## What Edge Does

```text
Visitor → MarMesh Edge Server (public ingress) → Authenticated connection → Internal service
```

Edge is responsible for:

- Providing public HTTP/HTTPS, TCP, UDP, and WireGuard ingress.
- Forwarding traffic according to tunnel or network rules.
- Using mTLS to establish trust between clients, peers, and Edge.
- Providing runtime status, tunnel status, and pairing information to clients and management entry points.
- In the Cloud edition, reporting coordination and runtime status data to tunnel6 and relaying necessary traffic through tunnel6.com.

## Two Editions

MarMesh Edge Server has two editions. Both are **private deployments** and share the same installer, deployment parameters, startup parameters, paths, default ports, configuration format, and `edge.service`. They differ in coordination model, management entry point, and default binary source.

| Item | MarMesh Standalone Edge Server | MarMesh Cloud Edge Server |
| --- | --- | --- |
| Positioning | Single-server edition | Centrally coordinated edition |
| Coordination | Single-server deployment with no central coordination service | tunnel6.com provides centralized coordination |
| Accounts and sync | Independent of platform accounts; pair manually with other endpoints | tunnel6.com provides the full account system and cross-device data sync |
| Pairing and management | Manual pairing with `edge pair` on the server | Managed through the MarMesh client or [dash.tunnel6.com](https://dash.tunnel6.com); server-side `edge pair generate` is not supported |
| Default binary source | Latest non-expired matching build artifact from `tunnel6/edge` GitHub Actions | Latest [tunnel6/edge GitHub Release](https://github.com/tunnel6/edge/releases) |
| Best for | Full self-management, no central coordination dependency, and manual pairing | Unified accounts, cross-device sync, and a centralized management entry point |

::: tip Cloud is not a hosted edition
"Cloud" in **MarMesh Cloud Edge Server** refers to centralized coordination and account capabilities. It does not mean that Edge is hosted by tunnel6.com. The server is still purchased, deployed, and maintained by the user.
:::

### What Both Editions Share

- Both use the same `install-edge.sh` and select the edition through `MAR_MESH_EDITION=standalone|cloud`.
- Both use the same deployment parameters, startup parameters, verification commands, and upgrade process.
- Both install to `/usr/local/bin/edge`, read configuration from `/etc/edge/config.yaml`, and store data in `/var/lib/edge`.
- Both use `edge.service`, so the two editions cannot be installed on the same server at the same time.
- Both use the same default deployment ports. See [Deployment & Parameters: Default Ports and Firewall](./deploy.md#default-ports-and-firewall).

## Identify the Installed Edition

Do not compare only `Version:`. Standalone and Cloud can use the same version and protocol version. Check `Edition:` first:

```bash
sudo /usr/local/bin/edge version
```

New builds print `Edition: standalone` or `Edition: cloud`. If the binary is unavailable, or an older build does not include `Edition:`, inspect the service description:

```bash
systemctl show edge.service --property=Description --value
```

For the complete method, see [Operations & Pairing](./management.md#determine-standalone-or-cloud).

## Private Deployment and Security Boundaries

- Both Standalone and Cloud run on servers controlled by the user.
- tunnel6.com does not host or take over the user's Edge deployment. The control platform has no authority to log in to the server or read application data.
- In the Cloud edition, only Edge proactively reports coordination and runtime status data to tunnel6, and tunnel6.com provides account sync and necessary traffic relay.
- Account sync, cross-device management, and traffic relay do not grant server administrator privileges.
- SSH credentials, Edge private keys, certificate private keys, and Pairing Tokens must not be sent to MCP, the dashboard, or public logs.

## How to Choose

- Choose **MarMesh Standalone Edge Server** if you do not need a central coordination service and want to complete every pairing yourself on the server.
- Choose **MarMesh Cloud Edge Server** if you want the tunnel6.com account system, cross-device sync, and management through the MarMesh client or unified dashboard.

## Documentation

| Document | Contents |
| --- | --- |
| [Deployment & Parameters](./deploy.md) | Installation, environment variables, startup parameters, default ports, verification, upgrades, and deployment troubleshooting for both editions |
| [MCP Deployment Assistant](./mcp.md) | Configure the Edge MCP for an Agent and start a deployment directly |
| [Operations & Pairing](./management.md) | Service status, edition detection, Standalone pairing, Cloud management entry points, and runtime troubleshooting |
| [Configuration Reference](./config-reference.md) | Common `config.yaml` settings, loading order, and port conflicts |
| [WireGuard](./wireguard.md) | Edge-side WireGuard relay configuration |
| [CLI Reference](./cli-reference.md) | Common Edge CLI commands |
| [FAQ](./faq.md) | Frequently asked questions about deployment, edition detection, and operations |
