---
layout: page
sidebar: false
outline: false
title: MarMesh — Zero-Trust Tunnels & Post-Quantum Private Networking
description: Open-source, self-hostable zero-trust networking. Expose local apps via encrypted tunnels or connect devices in a post-quantum encrypted private LAN with zero open inbound ports.
---

<HomeLanding
  badge="Post-Quantum Private LAN / Quantum-safe Networking"
  title="Zero-trust"
  titleAccent="tunnels. / quantum LANs. / access."
  description="Expose local apps and link devices in a quantum-safe LAN with zero open inbound ports. Open-source and self-hostable—manage everything across desktop apps, Linux CLI, and a unified Web dashboard."
  :primary-action="{ text: 'Start for free', link: 'https://dash.tunnel6.com/login?redirect=%2F&source=wiki&locale=en' ,target:'_blank'}"
  :secondary-action="{ text: 'Download client', link: '/download' }"
  github-action="View on GitHub"
  :hero-chips="['Zero-trust identity', 'Service tunnels', 'WireGuard virtual LAN', 'mTLS end to end']"
  capability-eyebrow="Platform capabilities"
  capability-title="A private network that behaves like production infrastructure"
  :capabilities="[{
      icon: '🛰️',
      title: 'Tunnels & quantum-safe LANs',
      description: 'Expose HTTP, TCP, and desktop services via encrypted tunnels, or link devices in a post-quantum encrypted private LAN.'
    },
    {
      icon: '🔐',
      title: 'Zero-trust mTLS security',
      description: 'Authenticate every device and Edge node with mutual TLS. Access is bound to verified identity—never IP locations or open ports.'
    },
    {
      icon: '⚡',
      title: 'Smart P2P & relay routing',
      description: 'Automatic subnet IP assignment and LAN discovery dynamically pick the fastest direct P2P or relay path across desktop, CLI, and Web.'
    },
    {
      icon: '📦',
      title: 'Self-hosted & production-ready',
      description: 'Deploy your own open-source Edge nodes on Linux with one-line install scripts, daemon mode, and real-time health telemetry.'
    },
    {
      icon: '🌐',
      title: 'Domains that stay yours',
      description: 'Bring your own custom domain, point CNAME records, and terminate TLS traffic directly through your self-controlled Edge.'
    },
    {
      icon: '🧩',
      title: 'Open-source & extensible',
      description: 'Built on an open architecture. Extend client capabilities with custom apps, webhooks, and APIs to fit any DevOps workflow.'
    }
  ]"
  workflow-eyebrow="How MarMesh works"
  workflow-title="From localhost to a controlled public endpoint in minutes"
  workflow-description="No inbound firewall rules or infrastructure rewrites. Start a local service, connect through MarMesh, and publish it through an authenticated Edge."
  :workflow-steps="[
    {
      title: 'Install and sign in',
      description: 'Install the MarMesh client and authenticate your device with a secure account.'
    },
    {
      title: 'Connect an Edge',
      description: 'Subscribe to a managed relay or deploy your own private Edge on a public server.'
    },
    {
      title: 'Create the tunnel',
      description: 'Select the local service, protocol, and Edge. MarMesh generates a ready-to-share remote address.'
    },
    {
      title: 'Control access',
      description: 'Start the tunnel, monitor traffic, share the endpoint, or keep it restricted to your identities.'
    }
  ]"
  terminal-title="Quick start"
  :terminal-lines="[
    '$ python3 -m http.server 8080',
    '',
    '# In MarMesh',
    '# Tunnels → Create Tunnel → HTTP Proxy',
    '# Local port: 8080 · Edge: production',
    '',
    '$ curl https://api.example.myroxy.dev',
    '200 OK · mTLS verified'
  ]"
  use-case-eyebrow="Use cases"
  use-case-title="Built for real networks, not just demos"
  :use-cases="[
    {
      icon: '🏠',
      title: 'Private home services',
      description: 'Reach NAS dashboards, media tools, and LAN applications without exposing your network.'
    },
    {
      icon: '💻',
      title: 'Share development servers',
      description: 'Give teammates or reviewers controlled access to local APIs and preview environments.'
    },
    {
      icon: '🖥️',
      title: 'Remote desktop',
      description: 'Extend secure ARD and VNC access to macOS and Windows machines.'
    },
    {
      icon: '🎮',
      title: 'Private game servers',
      description: 'Run multiplayer sessions for your group without opening public firewall ports.'
    }
  ]"
  architecture-eyebrow="Two networking models"
  architecture-title="One app for service tunnels and device networks"
  architecture-description="MarMesh separates exposing a service from building a network, so you can choose the right model without managing another VPN tool."
  :tunnel-mode="{
    icon: '🛣️',
    eyebrow: 'Service access',
    title: 'Tunnel mode',
    description: 'Point-to-point tunnels turn a local service into a controlled remote endpoint for selected visitors.',
    points: [
      'Publish HTTP, TCP, ARD, and VNC services',
      'Route traffic through mTLS-authenticated Edge or P2P',
      'Use custom domains without inbound firewall rules',
      'Separate publisher, consumer, and controller roles'
    ],
    guideLink: '/guide/transport-modes',
    guideLabel: 'Read the tunnel guide'
  }"
  :wireguard-mode="{
    icon: '🛡️',
    eyebrow: 'Device interconnection',
    title: 'WireGuard networking',
    description: 'Create an encrypted virtual LAN where every approved device receives an address in the same subnet.',
    points: [
      'Automatic virtual subnet IP assignment',
      'Kernel-level end-to-end WireGuard encryption',
      'Automatic LAN, public, or relay path selection',
      'Near-native performance for file transfer and databases'
    ],
    guideLink: '/guide/wireguard-networking',
    guideLabel: 'Read the WireGuard guide'
  }"
  community-eyebrow="Community"
  community-title="Join the MarMesh community"
  community-description="Share feature ideas, report bugs, and follow development with other MarMesh users."
  :community-links="[
    {
      icon: 'discord',
      title: 'Discord community',
      description: 'Discuss features and use cases with other users in the features channel.',
      link: 'https://discord.com/channels/1575096620155150336/1575096620767387730',
      linkLabel: 'Join Discord'
    },
    {
      icon: 'bug',
      title: 'Bug report',
      description: 'Found an issue? Report it in the bug-report channel and get help fast.',
      link: 'https://discord.com/channels/1575096620155150336/1575097079980761120',
      linkLabel: 'Report a bug'
    },
    {
      icon: 'x',
      title: 'X (Twitter)',
      description: 'Follow @yattool for release news, tips, and product updates.',
      link: 'https://x.com/yattool',
      linkLabel: 'Follow @yattool'
    },
    {
      icon: 'github',
      title: 'GitHub Discussions',
      description: 'Ask questions and share ideas in the open discussions forum.',
      link: 'https://github.com/orgs/tunnel6/discussions',
      linkLabel: 'Open discussions'
    }
  ]"
  cta-title="Deploy your first secure tunnel today."
  cta-description="Download MarMesh, connect an Edge, and create a zero-trust endpoint or WireGuard virtual LAN in minutes."
  :cta-action="{ text: 'Get started now', link: 'https://dash.tunnel6.com/login?redirect=%2F&source=wiki&locale=en' ,target:'_blank'}"
  :docs-action="{ text: 'Read the docs', link: '/guide/what-is-yat' }"
  hero-heading=""
  hero-subheading=""
  :hero-quick-start-action="{ text: 'Quick start', link: '/guide/quick-start' }"
  :hero-source-action="{ text: 'Build from source', link: 'https://github.com/tunnel6/yat' }"
/>
