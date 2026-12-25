# CLI 参考

> MarMesh Edge Server 的常用命令行操作。所有命令都使用同一个 `edge` 二进制。

## 基本用法

```bash
edge <command> [subcommand] [flags]
```

常用全局参数：

| 参数 | 说明 |
| --- | --- |
| `--config`, `-c` | 指定 `config.yaml`。 |
| `--data` | 覆盖数据目录。 |
| `--log-level` | `debug`、`info`、`warn` 或 `error`。 |
| `--help` | 查看命令帮助。 |

生产环境路径通常需要 `sudo`。

## 版本

```bash
edge version
```

Standalone 输出包含：

```text
Product: MarMesh Edge Server
Edition: standalone
Version: 1.5.0
Build:   -
Commit:  -
Runtime:  go1.27.0
```

不要只比较 `Version:`。需要判断版本时使用 `Edition:` 或：

```bash
systemctl show edge.service --property=Description --value
```

## 服务管理

```bash
edge server start --config /etc/edge/config.yaml
edge server stop
edge server restart --config /etc/edge/config.yaml
edge server status --config /etc/edge/config.yaml
edge server online --config /etc/edge/config.yaml
edge server offline --config /etc/edge/config.yaml
```

- `start` 前台启动；生产环境通常由 `edge.service` 管理。
- `stop` 和 `restart` 作用于本机进程。
- `online` / `offline` 恢复或暂停本机通道服务，不启动或停止 `edge.service`。
- 需要后台守护模式时可使用 `edge server start --daemon`，但推荐使用 systemd。

完整的启动覆盖参数见[部署与参数：启动参数](./deploy.md#启动参数)。

日常服务操作：

```bash
sudo systemctl status edge --no-pager
sudo systemctl restart edge
journalctl -u edge -f
```

## 配对

```bash
edge pair generate --owner --config /etc/edge/config.yaml
edge pair generate --config /etc/edge/config.yaml
edge pair generate --qr --config /etc/edge/config.yaml
edge pair status --config /etc/edge/config.yaml
```

- `--owner`：授予管理权限。
- 不加 `--owner`：生成普通设备配对命令。
- `--qr`：同时显示二维码。
- Pairing Token 有效期为 1 小时且只能使用一次。
- `edge.service` 必须正在运行。
- Cloud 版本不支持服务端配对命令，请使用 MarMesh 客户端或 [dash.tunnel6.com](https://dash.tunnel6.com)。

## 隧道与通道

```bash
edge tunnel list --all
edge tunnel info <tunnel-id>
edge tunnel remove <tunnel-id>
edge tunnel clean --days 7

edge channel list --all
edge channel info <channel-id>
```

`tunnel remove` 是软删除；`tunnel clean` 会永久清理超过指定天数的已删除隧道。执行清理前先确认范围。

## WireGuard 网络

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

限速值单位为 bytes/sec。以上示例分别表示约 1 Mbps 的保证速率，以及 1 Mbps 保证、4 Mbps 峰值。

## 证书迁移

`edge cert migrate` 会轮换本地 CA，所有客户端都必须重新配对。只有在明确理解影响并完成备份后才能执行：

```bash
edge cert migrate --acknowledge-repairing
```

执行前先停止 Edge：

```bash
sudo systemctl stop edge
sudo edge cert migrate --acknowledge-repairing
sudo systemctl start edge
```

## 排障

```bash
edge --help
edge server --help
edge server start --help
edge pair --help
edge networks --help
edge networks rate-limit --help
```

启动参数见[部署与参数](./deploy.md#启动参数)，配置项见[配置参考](./config-reference.md)，服务状态和配对见[运行与配对](./management.md)。
