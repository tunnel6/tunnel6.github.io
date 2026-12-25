# 常见问题

## Standalone 和 Cloud 应该选哪个？

需要无集中协调服务的单机私有化部署和手动配对，选择 **MarMesh Standalone Edge Server**；需要 tunnel6.com 账号体系、跨设备同步以及 MarMesh 客户端或控制台管理，选择 **MarMesh Cloud Edge Server**。两个版本都是私有化部署，完整对比见[版本说明](./index.md#两个版本)。

## 从哪里下载二进制？

Standalone 和 Cloud 使用同一个安装器，默认二进制来源不同。下载地址、安装命令和参数见[部署与参数](./deploy.md)。

## `edge version` 的版本号一样，是同一个版本吗？

不一定。两个版本可以使用相同的版本号和协议版本，不能只看 `Version:`。请查看 `Edition: standalone|cloud`，旧构建可读取 `edge.service` 的服务描述。详见[判断 Standalone 还是 Cloud](./management.md#判断-standalone-还是-cloud)。

## 为什么 Cloud 不能生成服务端配对命令？

Cloud 的账号、配对和跨设备同步由 tunnel6.com 账号体系负责，请使用 MarMesh 客户端或 [dash.tunnel6.com](https://dash.tunnel6.com) 管理。MCP 返回 `supported: false` 属于预期行为。

## 为什么执行 `edge pair generate` 没有 Pairing Token？

只有 MarMesh Standalone Edge Server 支持服务端配对，并且 `edge.service` 必须正在运行。依次检查：

```bash
sudo /usr/local/bin/edge version
systemctl is-active edge
```

配对操作和 Pairing Token 有效期见[运行与配对](./management.md#配对)。

## 服务显示 active，但客户端无法连接怎么办？

按[运行故障排查](./management.md#运行故障排查)检查服务状态、日志和监听端口，并确认[默认端口与防火墙](./deploy.md#默认端口与防火墙)已按实际配置放行。

## 端口被占用怎么办？

先用 `ss -H -lntu` 找到占用进程，再停止冲突服务或调整 Edge 端口。详见[配置参考：端口冲突](./config-reference.md#端口冲突)。

## 两个版本可以装在同一台机器上吗？

不可以。两个版本都使用 `edge.service`、`/usr/local/bin/edge` 和 `/var/lib/edge`。切换版本前先停止服务、备份配置和数据，并完整移除旧版本。

## 如何升级？

两个版本都重新执行最新 `install-edge.sh`，并传入相同版本及需要保留的部署参数。详见[部署与参数：升级](./deploy.md#升级)。

## MCP 会自动登录服务器并安装吗？

不会。MCP 负责给出部署参数、生成安装脚本和校验结果；实际执行由具备终端权限的 Agent 经用户确认后完成，或由用户在目标服务器上执行。详见 [MCP 安全边界](./mcp.md#安全边界)。
