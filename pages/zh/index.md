---
layout: page
sidebar: false
outline: false
title: MarMesh — 零信任内网穿透与后量子加密私网
description: 开源可自托管的零信任网络与内网穿透工具。无需开放公网端口，一键发布本地应用，或基于 WireGuard 组建后量子加密私有局域网，支持全平台与 CLI。

---

<HomeLanding
  badge="现已全面支持后量子加密 (PQC)"
  title="你的零信任网络。"
  titleAccent="内网穿透与后量子加密私网二合一。"
  description="无需暴露公网端口，一键发布本地应用、组建抗量子加密局域网。开源支持自托管，通过全平台桌面端、Linux CLI 与 Web 控制台，让连接与数据完全由你掌控。"
  :primary-action="{ text: '免费开始', link: 'https://dash.tunnel6.com/login?redirect=%2F&source=wiki&locale=zh-CN' ,target:'_blank'}"
  :secondary-action="{ text: '下载客户端', link: '/zh/download' }"
  github-action="查看 GitHub"
  :hero-chips="['后量子安全加密','安全内网穿透','开源可自托管','零信任身份', '服务隧道', 'WireGuard 虚拟局域网', 'mTLS 端到端']"
  capability-eyebrow="平台能力"
  capability-title="一套像生产基础设施一样可控的私有网络"
  :capabilities="[
    {
      icon: '🛰️',
      title: '安全穿透与抗量子私网',
      description: '通过加密隧道一键发布 HTTP、TCP 与远程桌面服务，或组建由后量子加密保护的私有虚拟局域网。'
    },
    {
      icon: '🔐',
      title: '零信任 mTLS 双向认证',
      description: '设备与 Edge 节点间强制执行双向 TLS 认证，访问权限严格绑定身份标识，彻底告别公网端口暴露。'
    },
    {
      icon: '⚡',
      title: '智能 P2P 与全端协同',
      description: '自动分配内网 IP 并探测局域网路径，在 P2P 直连与中继间无缝切换；覆盖全平台桌面端、Linux CLI 与 Web 控制台。'
    },
    {
      icon: '📦',
      title: '支持自托管的生产级部署',
      description: '支持在 Linux 服务器一键私有化部署 Edge 节点，提供守护进程模式、自动化脚本与实时健康状态监控。'
    },
    {
      icon: '🌐',
      title: '自定义域名完全自主',
      description: '绑定自有域名并配置 CNAME 解析，所有流量均通过你完全掌控的 Edge 节点进行 TLS 终结与转发。'
    },
    {
      icon: '🧩',
      title: '开源架构与灵活扩展',
      description: '核心代码透明开源，支持通过自定义应用与接口自由扩展客户端能力，轻松融入各类自动化运维工作流。'
    }
  ]"
  workflow-eyebrow="工作方式"
  workflow-title="几分钟内，把本地服务变成可控公网入口"
  workflow-description="无需修改入站防火墙，也不需要重构基础设施。启动本地服务，连接 MarMesh，再通过认证 Edge 发布访问入口。"
  :workflow-steps="[
    {
      title: '安装并登录',
      description: '安装 MarMesh 客户端，并使用安全账号认证你的设备。'
    },
    {
      title: '接入 Edge',
      description: '订阅托管中继节点，或在公网服务器上部署私有 Edge。'
    },
    {
      title: '创建隧道',
      description: '选择本地服务、协议和 Edge，MarMesh 会生成可分享的远程地址。'
    },
    {
      title: '控制访问',
      description: '启动隧道、监控流量、分享入口，或继续限制给指定身份访问。'
    }
  ]"
  terminal-title="快速开始"
  :terminal-lines="[
    '$ python3 -m http.server 8080',
    '',
    '# 在 MarMesh 中',
    '# 隧道 → 创建隧道 → HTTP 代理',
    '# 本地端口：8080 · Edge：production',
    '',
    '$ curl https://api.example.myroxy.dev',
    '200 OK · mTLS verified'
  ]"
  use-case-eyebrow="应用场景"
  use-case-title="面向真实网络，而不只是演示环境"
  :use-cases="[
    {
      icon: '🏠',
      title: '家庭私有服务',
      description: '安全访问 NAS 面板、媒体工具和内网应用，不暴露家庭网络。'
    },
    {
      icon: '💻',
      title: '共享开发服务',
      description: '让团队成员或评审者按需访问本地 API 和预览环境。'
    },
    {
      icon: '🖥️',
      title: '远程桌面',
      description: '通过扩展安全访问 macOS 和 Windows 设备的 ARD 与 VNC。'
    },
    {
      icon: '🎮',
      title: '私人游戏服务器',
      description: '为小组运行多人联机服务，无需开放公网防火墙端口。'
    }
  ]"
  architecture-eyebrow="两种组网模式"
  architecture-title="一个应用，覆盖服务隧道与设备网络"
  architecture-description="MarMesh 把“发布单个服务”和“组建设备网络”分开建模，让你不必再维护另一套 VPN 工具。"
  :tunnel-mode="{
    icon: '🛣️',
    eyebrow: '服务访问',
    title: '隧道模式',
    description: '点对点隧道把本地服务转换成可控远程入口，只授权给指定访问者。',
    points: [
      '发布 HTTP、TCP、ARD 和 VNC 服务',
      '通过 mTLS 认证的 Edge 或 P2P 路由流量',
      '使用自定义域名，不开放入站防火墙',
      '分离发布者、访问者和控制者角色'
    ],
    guideLink: '/zh/guide/transport-modes',
    guideLabel: '阅读隧道指南'
  }"
  :wireguard-mode="{
    icon: '🛡️',
    eyebrow: '设备互联',
    title: 'WireGuard 组网',
    description: '创建加密虚拟局域网，让每台经过批准的设备获得同一子网中的地址。',
    points: [
      '自动分配虚拟子网 IP',
      'WireGuard 内核级端到端加密',
      '自动选择局域网、公网或中继路径',
      '文件传输和数据库访问接近原生性能'
    ],
    guideLink: '/zh/guide/wireguard-networking',
    guideLabel: '阅读 WireGuard 指南'
  }"
  community-eyebrow="社区"
  community-title="加入 MarMesh 社区"
  community-description="和其他用户一起交流功能想法、反馈问题，并跟踪产品进展。"
  :community-links="[
    {
      icon: 'discord',
      title: 'Discord 讨论群',
      description: '在 features 频道和其他用户交流功能想法与使用心得。',
      link: 'https://discord.com/channels/1575096620155150336/1575096620767387730',
      linkLabel: '加入 Discord'
    },
    {
      icon: 'bug',
      title: 'Bug 反馈',
      description: '遇到问题？在 bug report 频道提交反馈，快速获得帮助。',
      link: 'https://discord.com/channels/1575096620155150336/1575097079980761120',
      linkLabel: '提交反馈'
    },
    {
      icon: 'x',
      title: 'X（Twitter）',
      description: '关注 @yattool，获取版本发布、技巧和产品动态。',
      link: 'https://x.com/yattool',
      linkLabel: '关注 @yattool'
    },
    {
      icon: 'github',
      title: 'GitHub 讨论区',
      description: '在公开讨论区提问、分享想法、参与社区讨论。',
      link: 'https://github.com/orgs/tunnel6/discussions',
      linkLabel: '进入讨论区'
    }
  ]"
  cta-title="今天部署你的第一条安全隧道。"
  cta-description="下载 MarMesh，接入 Edge，几分钟内创建零信任入口或 WireGuard 虚拟局域网。"
  :cta-action="{ text: '立即开始', link: 'https://dash.tunnel6.com/login?redirect=%2F&source=wiki&locale=zh-CN', target:'_blank'}"
  :docs-action="{ text: '阅读文档', link: '/zh/guide/what-is-yat' }"
/>
