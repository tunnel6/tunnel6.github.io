# 运行与配对

> 管理 MarMesh Edge Server 的服务状态、版本识别、配对和日常运行。安装、参数和升级见[部署与参数](./deploy.md)。

## 服务与常用路径

| 项目 | 路径或名称 |
| --- | --- |
| 二进制 | `/usr/local/bin/edge` |
| 配置 | `/etc/edge/config.yaml` |
| 数据目录 | `/var/lib/edge` |
| PID 文件 | `/var/lib/edge/RUNNING` |
| IPC Socket | `/var/lib/edge/.edge.sock` |
| 日志 | `/var/log/edge.log` |
| systemd 服务 | `edge.service` |
| systemd 单元 | `/etc/systemd/system/edge.service` |

Standalone 和 Cloud 都使用 `edge.service`，因此不能在同一台主机上并存。

## 查看状态

```bash
systemctl status edge --no-pager
systemctl is-active edge
systemctl is-enabled edge
sudo /usr/local/bin/edge server status --config /etc/edge/config.yaml
```

查看日志：

```bash
journalctl -u edge -f
tail -f /var/log/edge.log
```

重启或重新加载服务：

```bash
sudo systemctl restart edge
sudo systemctl daemon-reload
```

`daemon-reload` 只在修改过 systemd 单元文件后需要执行。

## 判断 Standalone 还是 Cloud

不要只比较 `Version:`。Standalone 和 Cloud 可以使用相同的版本号，先运行：

```bash
sudo /usr/local/bin/edge version
```

Standalone 输出 `Edition: standalone`，Cloud 输出 `Edition: cloud`：

```text
Product: MarMesh Edge Server
Edition: standalone
Version: 1.5.0
Build:   -
Commit:  -
Runtime:  go1.27.0
```

如果旧构建没有 `Edition:`，或二进制不可用，再读取服务描述：

```bash
systemctl show edge.service --property=Description --value
```

- `MarMesh Standalone Edge Server` 对应 Standalone。
- `MarMesh Cloud Edge Server` 对应 Cloud。

MCP 的 `edge_pair_server` 使用相同的检测顺序：优先读取 `Edition:`，无法读取时再使用服务描述。

## 配对

### MarMesh Standalone Edge Server

Standalone 需要手动配对。服务启动后，在服务器上生成一次性 Pairing Token：

```bash
sudo /usr/local/bin/edge pair generate \
  --owner \
  --config /etc/edge/config.yaml
```

配对普通设备时去掉 `--owner`：

```bash
sudo /usr/local/bin/edge pair generate \
  --config /etc/edge/config.yaml
```

需要二维码时追加 `--qr`。输出内容包括：

- Edge ID
- Tunnel Address
- 一次性 Pairing Token
- 证书角色

Pairing Token 有效期为 1 小时且只能使用一次。只把它展示给实际配对的用户，不要发送给 MCP、写入工单或公开日志。

查看本地配对状态：

```bash
sudo /usr/local/bin/edge pair status --config /etc/edge/config.yaml
```

### MarMesh Cloud Edge Server

Cloud 是集中协同版，不支持服务端 `edge pair generate`。请使用 MarMesh 客户端或 [dash.tunnel6.com](https://dash.tunnel6.com) 管理服务器。账号、配对和跨设备同步由 tunnel6.com 的账号体系负责。

如果 MCP 返回 `supported: false` 并给出 `https://dash.tunnel6.com`，这是 Cloud 版本的预期行为。

## 上线与下线

```bash
sudo /usr/local/bin/edge server online --config /etc/edge/config.yaml
sudo /usr/local/bin/edge server offline --config /etc/edge/config.yaml
```

这两个命令用于恢复或暂停本机通道服务，不会启动或停止 `edge.service`。

## 升级

升级步骤、参数保留和配置备份统一见[部署与参数：升级](./deploy.md#升级)。

## 运行故障排查

| 现象 | 先检查 |
| --- | --- |
| 服务无法启动 | `systemctl status edge --no-pager`、`journalctl -u edge -n 100 --no-pager`、`/var/log/edge.log` |
| 服务为 active，但客户端无法连接 | `ss -H -lntu`、`edge server status`，以及 Tunnel 和代理端口是否已在防火墙及云安全组放行 |
| 状态显示未运行 | 确认 `edge.service` 为 active，并检查 `/var/log/edge.log` |
| 无法生成 Pairing Token | 确认是 Standalone，且 `edge.service` 正在运行 |
| Cloud 配对命令被拒绝 | Cloud 不支持服务端配对，改用 MarMesh 客户端或 dash.tunnel6.com |
| 改了配置没有生效 | 重启 `edge.service`，并确认修改的是实际加载的 `--config` 文件 |
| 主机上曾安装另一个版本 | 两个版本都占用 `edge.service`，先完整备份并移除旧版本 |

部署阶段的问题见[部署与参数：部署故障排查](./deploy.md#部署故障排查)，更多问题见[常见问题](./faq.md)。
