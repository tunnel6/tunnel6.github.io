# Quick Start

> Get started with MarMesh in 5 minutes, create your first tunnel

---

## 📋 Prerequisites

- ✅ macOS 10.15+ / Windows 10+ / Linux (Ubuntu 18.04+)
- ✅ Network connection
- ✅ MarMesh account (supports GitHub/Google login)

---

## Step 1: Install MarMesh Client

### macOS

1. Download the `.dmg` package
2. Double-click to open, drag to Applications folder
3. Launch from Launchpad or Applications folder

> ⚠️ **First Launch**: If prompted "Cannot verify developer", go to System Settings > Privacy & Security > Open Anyway

> 📖 For all solutions (DMG one-click fix, Finder allow, terminal commands, local self-signing), see the [macOS Installation Guide (Unsigned Build)](./macos-unsigned-install.md).

### Windows

1. Download the `.exe` installer
2. Double-click to run the installation wizard
3. Follow prompts to complete installation

### Linux Desktop

```bash
# Download AppImage
chmod +x yat-*.AppImage
./yat-*.AppImage
```

### Linux CLI

For servers, containers, and other headless Linux environments, use the Linux CLI client. The following commands are based on the Linux release notes.

#### Requirements

- Linux x86_64 / aarch64
- Kernel 5.6 or later with WireGuard support
- Root privileges or `CAP_NET_ADMIN`
- Docker 20.10+ if you use the Docker image

#### Option 1: Run with Docker

```bash
# Pull the image (supports amd64 / arm64)
docker pull registry.cn-beijing.aliyuncs.com/pei/yat-fe-linux:latest

# Start the client and Web Dashboard
docker run --name yat-client \
  --stop-timeout 60 \
  --cap-add NET_ADMIN \
  --device /dev/net/tun \
  -p 127.0.0.1:9909:9909 \
  --mount type=volume,src=yat-client-config,dst=/root/.config/yat \
  registry.cn-beijing.aliyuncs.com/pei/yat-fe-linux:latest
```

Then open `http://127.0.0.1:9909`, go to **Settings**, and import the `share.json` exported from the desktop client.

#### Option 2: Run the CLI Binary

```bash
# Download the binary for your architecture, then make it executable
chmod +x yat-client

# Import the network configuration package
sudo yat-client import share.json

# Start the foreground owner and Web Dashboard
sudo yat-client serve --listen 127.0.0.1:9909
```

Open `http://127.0.0.1:9909` to manage the connection. For scripted or temporary use, run `sudo yat-client start` to connect without the Web UI.

Common commands:

| Command | Description |
|---------|-------------|
| `yat-client import <share.json>` | Import a network configuration package |
| `yat-client serve [--listen ADDR]` | Run the foreground owner with the Web Dashboard |
| `yat-client start` | Connect in foreground mode without a Web UI |
| `yat-client status` | Show the saved network status |
| `yat-client leave` | Leave the network and tear down the WireGuard interface |
| `yat-client cert-info` | Show certificate information |

> 💡 Creating or updating a WireGuard interface requires root or `CAP_NET_ADMIN`. Keep the same identity and configuration directory when switching between `import`, `serve`, and other commands.

---

## ⚡ Quick Look at MarMesh Tunnel Capabilities

[MarMesh Dashboard](https://dash.tunnel6.com) is the web console for managing your MarMesh account and resources from a browser. Use it as the central starting point for account access and tunnel management.

1. Open [https://dash.tunnel6.com](https://dash.tunnel6.com)
2. Sign in with your MarMesh account
3. Manage your tunnels, Edge servers, and related resources from the dashboard

>  ![MarMesh Dashboard](./images/screenshot-dash.png) MarMesh Dashboard
>
> Description: Shows the dashboard navigation and resource-management views.

---

## Step 2: Login

### Login Methods

MarMesh supports the following login methods:

1. **GitHub Login** (Recommended)
2. **Google Login**
3. **Email Registration** (Coming soon)

### Login Process

1. Click the **Login** button
2. Select login method
3. Authorize MarMesh to access your account
4. Complete login

> ![Tunnel snapshot](./images/snapshot-login.png) Login Page
> 
> Description: Shows GitHub/Google login buttons

### After Login

After successful login, you'll enter the main interface where you can see:

- 📊 **Dashboard** - Overview statistics
- 🔌 **Tunnels** - Tunnel management
- 🖥️ **Edges** - Edge server management
- 🧩 **Apps** - Apps and extensions
- ⚙️ **Settings** - Settings

---

## Step 3: Subscribe to Edge Server

Edge servers are MarMesh network's relay nodes. For new users, we recommend subscribing to shared Edge servers first.

### Subscribe to Shared Edge

1. Click **Edges** in the left navigation
2. Switch to **Marketplace** tab
3. Select an available Edge server
4. Click **Subscribe** button

>  ![Tunnel snapshot](./images/snapshot-edge-market.png) Edge Marketplace Page
> 
> Description: Shows subscribable Edge list, subscribe button

### Verify Subscription

After successful subscription, the Edge will appear in **My** tab with status **Online**.

---

## Step 4: Create Your First Tunnel

Now let's create an HTTP tunnel to expose a local service to the public network.

### Prepare Local Service

If you don't have a local service, quickly start one:

```bash
# Start simple HTTP server with Python
python3 -m http.server 8080

# Or use Node.js
npx http-server -p 8080
```

Visit `http://localhost:8080` to confirm the service is running normally.

### Create Tunnel

1. Click **Tunnels** in the left navigation
2. Click **Create Tunnel** button
3. Select **HTTP Proxy** app
4. Select your subscribed Edge server
5. Fill in configuration:
   - **Tunnel Name**: My Test Service
   - **Local Port**: 8080
   - **Sharing Settings**: Exclusive (Recommended)
6. Click **Create**

> ![Tunnel snapshot](./images/snapshot-tunnel-create-01.png) Create Tunnel Dialog
> ![Tunnel snapshot](./images/snapshot-tunnel-create-02.png)
> ![Tunnel snapshot](./images/snapshot-tunnel-create-03.png)
> Description: Shows app selection, Edge selection, configuration form

### Creation Successful

After successful creation, the tunnel will appear in the tunnel list with status **Inactive**.

---

## Step 5: Start Tunnel

1. Find the newly created tunnel card
2. Click **Start** button
3. Wait for status to change to **Running**

> ![Tunnel snapshot](./images/snapshot-tunnel-status-01.png) Tunnel Startup Process
> 
> Description: Shows start button, status changes, loading animation

### Start Successful

After successful start, the tunnel card will display:

- ✅ Status: **Running** (green)
- 🌐 Remote Address: `https://xxx.myroxy.dev`
- 📊 Traffic statistics

---

## Step 6: Access Remote Service

### Get Remote Address

On the tunnel card, find the **Remote Address** section:

```
https://abc123-def456.myroxy.dev
```

### Test Access

1. Copy the remote address
2. Open in browser
3. You should see the same content as `http://localhost:8080`

>  ![Tunnel snapshot](./images/snapshot-tunnel-status-02.png)  Browser Accessing Remote Address
> 
> Description: Shows webpage accessed through MarMesh tunnel

### 🎉 Congratulations!

You've successfully created and started your first MarMesh tunnel!

---

## 🎯 5-Minute Experience Checklist

- [x] Install MarMesh client
- [x] Register and login
- [x] Subscribe to Edge server
- [x] Create HTTP tunnel
- [x] Start tunnel
- [x] Access remote service

---

## 🚀 Next Steps

Now that you've experienced MarMesh's basic features, explore more advanced features:

### Recommended Learning Path

1. **[Tunnel Management](./tunnel-management.md)** - Learn to create TCP/UDP tunnels, tunnel sharing, etc.
2. **[Edge Server Management](./edge/management.md)** - Deploy your own Edge server
3. **[Apps and Extensions](./apps-and-extensions.md)** - Use ARD remote desktop

### Common Operations Quick Reference

| Operation | Location | Description |
|-----------|----------|-------------|
| Create Tunnel | Tunnels > Create Tunnel | Select app and Edge |
| Start/Stop | Tunnel Card > Button | Control tunnel status |
| View Details | Tunnel Card > View Details | View channels, domains, etc. |
| Delete Tunnel | Tunnel Card > Delete | Permanently delete tunnel |
| Subscribe Edge | Edges > Marketplace > Subscribe | Subscribe to shared Edge |
| Deploy Edge | Edges > Create | Deploy your own Edge |

---

## 💡 FAQ

### Q: Prompt "No available Edge" when creating tunnel

**Reason**: You haven't subscribed to any Edge server.

**Solution**: Go to Edges > Marketplace, subscribe to a shared Edge.

### Q: Tunnel fails to start

**Possible Reasons**:
1. Edge server offline
2. Local port occupied
3. Network connection issue

**Solution**: 
1. Check Edge status (should be online)
2. Confirm local port is accessible
3. Check error message, or refer to [FAQ](./faq.md)

### Q: Remote address inaccessible

**Checklist**:
- [ ] Is tunnel status "Running"
- [ ] Is local service running normally
- [ ] Does browser show certificate error (ignore and continue)
- [ ] Is Edge server online

---

## 📚 Related Documentation

- [What is MarMesh](./what-is-yat.md) - Learn MarMesh's core features
- [Tunnel Management](./tunnel-management.md) - Deep dive into tunnel management
- [Edge Server Management](./edge/management.md) - Deploy and manage Edge
- [Linux CLI](https://github.com/tunnel6/yat-fe-linux) - Linux client release notes and CLI usage
- [MarMesh Dashboard](https://dash.tunnel6.com) - Web console for managing MarMesh resources
- [FAQ](./faq.md) - Solve common issues

---

*MarMesh Team - Making intranet penetration simpler*
