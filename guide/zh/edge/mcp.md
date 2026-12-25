# MarMesh MCP

> MarMesh MCP 是一个部署助手，可辅助 Agent 部署 **MarMesh Edge Server**。安装参数、下载来源和启动参数统一见[部署与参数](./deploy.md)。

## 安全边界

::: warning 安全提示
- MCP 不会主动登录目标服务器，也不会自行持有 SSH 会话；实际部署由 Agent 的终端能力或用户本人完成。
- 不向 MCP 发送 SSH 密码、SSH 私钥、GitHub Token、Edge 私钥、证书私钥或 Pairing Token。
- 安装前审核 Agent 生成的安装脚本、端口和域名。
- MCP 不会自动修改防火墙。系统防火墙和云安全组需要按实际端口单独放行。
- 如需让 Agent 分析日志，只提供脱敏后的错误摘要，不要上传完整生产日志。
:::

## 连接到 Agent

| 项目 | 值 |
| --- | --- |
| MCP URL | `https://api.tunnel6.com/mcp` |
| Server 名称 | `marmesh-edge-mcp` |
| 协议 | `2026-07-28` |
| 传输 | 无状态 Streamable HTTP，仅 `POST /mcp` |
| 认证 | 当前无需 API Key |

在 Agent 的 MCP 配置中添加：

```json
{
  "mcpServers": {
    "marmesh-edge": {
      "type": "http",
      "url": "https://api.tunnel6.com/mcp",
      "protocolVersion": "2026-07-28"
    }
  }
}
```
> *或者直接把本页地址发给你使用的 Agent。*

不同 Agent 的配置字段可能略有差异。关键是：

- 传输类型选择 HTTP 或 Streamable HTTP。
- URL 使用 `https://api.tunnel6.com/mcp`。
- 客户端必须支持无状态 MCP `2026-07-28`，不要使用旧式 `initialize` 会话。

保存配置后重启或重新加载 Agent，确认工具列表中出现 `edge_` 开头的 MarMesh Edge 工具。

## 直接发给 Agent 的提示词

复制下面的提示词并按实际情况填写：

```text
请使用已配置的 MarMesh Edge MCP，帮我部署 MarMesh Edge Server。

目标服务器：<IP 或主机名>
版本：Standalone 或 Cloud
公网地址：<公网 IP 或 DNS>
HTTP 代理域名：<可选，不填则不启用域名代理>
其他部署参数：<可选，不填则使用默认值>

Standalone 和 Cloud 的部署行为与参数相同。请先核对部署参数、端口占用和防火墙要求，把结果给我确认。
确认后生成安装脚本，由我审核；如果你有目标服务器的终端权限，可以在确认后执行，否则把脚本和命令交给我。
不要向 MCP 发送 SSH 密码、私钥、GitHub Token、Edge 私钥、证书私钥或 Pairing Token。

部署完成后请验证：
1. edge version 中的 Product、Edition 和 Version
2. edge.service 是否 active 且 enabled
3. Tunnel Address 和实际监听端口
4. 如启用了 HTTP 代理或 WireGuard，对应入口是否可用

如果部署的是 Standalone，请说明服务端配对操作。
如果部署的是 Cloud，不要生成服务端配对命令，请告诉我使用 MarMesh 客户端或 https://dash.tunnel6.com 管理。
```

更短的版本：

```text
使用 MarMesh Edge MCP 部署一台 <Standalone/Cloud> Edge Server。
目标主机：<IP>
公网地址：<IP/DNS>
先检查参数和端口，确认后生成安装脚本并让我审核。
部署后验证 edge.service、Edition、Tunnel Address 和监听端口；不要接收任何密钥或 Pairing Token。
Standalone 最后说明 edge pair 配对；Cloud 引导我使用 MarMesh 客户端或 https://dash.tunnel6.com。
```

## Standalone 与 Cloud 的差异

| 项目 | MarMesh Standalone Edge Server | MarMesh Cloud Edge Server |
| --- | --- | --- |
| 定位 | 单机私有化部署，无集中协调服务 | 集中协同版，tunnel6.com 提供账号体系与跨设备同步 |
| MCP 是否支持部署 | 支持 | 支持 |
| 部署行为与参数 | 相同 | 相同 |
| 默认二进制来源 | 与 Cloud 不同，见[部署与参数](./deploy.md) | 与 Standalone 不同，见[部署与参数](./deploy.md) |
| 服务端配对 | 支持生成 `edge pair` 命令 | 不支持，使用 MarMesh 客户端或 [dash.tunnel6.com](https://dash.tunnel6.com) |
| 日常管理 | 用户服务器上的 Edge CLI | MarMesh 客户端或 [dash.tunnel6.com](https://dash.tunnel6.com) |

两个版本都是私有化部署。tunnel6.com 不托管 Edge，也无权访问用户部署的服务器或应用数据；Cloud 版本仅由 Edge 上报协调与运行状态数据，tunnel6.com 提供账号同步和必要的流量转发。

MCP 的服务端配对工具 `edge_pair_server` 只支持 Standalone。调用前应提供 `edge version` 输出、systemd 服务描述或用户明确确认的版本；工具会优先读取 `Edition:`，读不到时再使用服务描述。Standalone 会返回 `edge pair generate` 命令，具体操作见[运行与配对](./management.md#配对)。Cloud 会返回 `supported: false` 并给出 MarMesh 客户端与 `https://dash.tunnel6.com` 指引；这是预期行为，不代表 MCP 不支持部署 Cloud。

## 常见问题

### Agent 看不到 Edge 工具

确认配置的是 HTTP/Streamable HTTP 传输、URL 为 `https://api.tunnel6.com/mcp`，并支持协议 `2026-07-28`。修改配置后重启 Agent。

### 连接后出现 `initialize` 错误

该 MCP 是无状态服务，不支持旧式 `initialize` 会话。升级客户端，或改用支持无状态 Streamable HTTP MCP 的 Agent。

### 为什么 Cloud 返回 `supported: false`

Cloud 不使用 Standalone 的服务端配对流程。请通过 MarMesh 客户端或 [dash.tunnel6.com](https://dash.tunnel6.com) 管理账号、设备和跨端同步。
