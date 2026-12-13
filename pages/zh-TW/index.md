---
layout: page
sidebar: false
outline: false
title: MarMesh — 零信任內網穿透與後量子加密私網
description: 開源支援自託管的零信任網路與內網穿透平台。無須開放對外連接埠，一鍵發布本地應用，或基於 WireGuard 串聯後量子加密私有內網，支援全平台與 CLI。

---

<HomeLanding
  badge="現已支援 WireGuard 組網"
  title="你的零信任網路。"
  titleAccent="內網穿透與後量子加密私網二合一。"
  description="無須開放任何對外連接埠，一鍵發布本地應用、串聯抗量子加密內網。開源支援自託管，透過全平台桌面端、Linux CLI 與 Web 控制台，讓連線與資料完全由你掌控。"
  :primary-action="{ text: '免費開始', link: 'https://dash.tunnel6.com/login?redirect=%2F&source=wiki&locale=zh-TW', target: '_blank' }"
  :secondary-action="{ text: '下載用戶端', link: '/zh-TW/download.html' }"
  github-action="查看 GitHub"
  :hero-chips="['零信任身份', '服務隧道', 'WireGuard 虛擬區域網路', 'mTLS 端對端']"
  capability-eyebrow="平台能力"
  capability-title="一套像生產基礎設施一樣可控的私有網路"
  :capabilities="[
    {
      icon: '🛰️',
      title: '安全穿透與抗量子私網',
      description: '透過加密隧道一鍵發布 HTTP、TCP 與遠端桌面服務，或串聯由後量子加密保護的私有虛擬內網。'
    },
    {
      icon: '🔐',
      title: '零信任 mTLS 雙向認證',
      description: '設備與 Edge 節點間強制執行雙向 TLS 認證，存取權限嚴格綁定身分識別，徹底告別對外連接埠暴露。'
    },
    {
      icon: '⚡',
      title: '智慧 P2P 與全端協同',
      description: '自動分配內網 IP 並偵測區域網路路徑，在 P2P 直連與中繼間無縫切換；支援全平台桌面端、Linux CLI 與 Web 控制台。'
    },
    {
      icon: '📦',
      title: '支援自託管的生產級部署',
      description: '支援在 Linux 伺服器一鍵私有化部署 Edge 節點，提供背景服務模式、自動化腳本與即時健康狀態監控。'
    },
    {
      icon: '🌐',
      title: '自訂網域完全自主',
      description: '綁定自有網域並設定 CNAME 解析，所有流量皆透過你完全掌控的 Edge 節點進行 TLS 終結與轉發。'
    },
    {
      icon: '🧩',
      title: '開源架構與靈活擴充',
      description: '核心程式碼透明開源，支援透過自訂應用與介面自由擴充用戶端功能，輕鬆融入各類自動化維運工作流。'
    }
  ]"
  workflow-eyebrow="運作方式"
  workflow-title="幾分鐘內，把本地服務變成可控公網入口"
  workflow-description="無需修改入站防火牆，也不需要重構基礎設施。啟動本地服務、連接 MarMesh，再透過認證 Edge 發布存取入口。"
  :workflow-steps="[
    { title: '安裝並登入', description: '安裝 MarMesh 用戶端，並使用安全帳號認證你的設備。' },
    { title: '接入 Edge', description: '訂閱託管中繼節點，或在公網伺服器上部署私有 Edge。' },
    { title: '建立隧道', description: '選擇本地服務、協議與 Edge，MarMesh 會生成可分享的遠端地址。' },
    { title: '控制存取', description: '啟動隧道、監控流量、分享入口，或繼續限制給指定身份存取。' }
  ]"
  terminal-title="快速開始"
  :terminal-lines="[
    '$ python3 -m http.server 8080',
    '',
    '# 在 MarMesh 中',
    '# 隧道 → 建立隧道 → HTTP 代理',
    '# 本地連接埠：8080 · Edge：production',
    '',
    '$ curl https://api.example.myroxy.dev',
    '200 OK · mTLS verified'
  ]"
  use-case-eyebrow="應用場景"
  use-case-title="面向真實網路，而不只是展示環境"
  :use-cases="[
    { icon: '🏠', title: '家庭私有服務', description: '安全存取 NAS 面板、媒體工具與內網應用，不暴露家庭網路。' },
    { icon: '💻', title: '共享開發服務', description: '讓團隊成員或審查者按需存取本地 API 與預覽環境。' },
    { icon: '🖥️', title: '遠端桌面', description: '透過擴充功能安全存取 macOS 與 Windows 設備的 ARD 和 VNC。' },
    { icon: '🎮', title: '私人遊戲伺服器', description: '為小組執行多人連線服務，無需開放公網防火牆連接埠。' }
  ]"
  architecture-eyebrow="兩種組網模式"
  architecture-title="一個應用，涵蓋服務隧道與設備網路"
  architecture-description="MarMesh 將「發布單一服務」與「組建設備網路」分開建模，讓你不必再維護另一套 VPN 工具。"
  :tunnel-mode="{
    icon: '🛣️',
    eyebrow: '服務存取',
    title: '隧道模式',
    description: '點對點隧道把本地服務轉換成可控遠端入口，只授權給指定存取者。',
    points: [
      '發布 HTTP、TCP、ARD 與 VNC 服務',
      '透過 mTLS 認證的 Edge 或 P2P 路由流量',
      '使用自訂網域，不開放入站防火牆',
      '分離發布者、存取者與控制者角色'
    ],
    guideLink: '/zh-TW/guide/transport-modes.html',
    guideLabel: '閱讀隧道指南'
  }"
  :wireguard-mode="{
    icon: '🛡️',
    eyebrow: '設備互聯',
    title: 'WireGuard 組網',
    description: '建立加密虛擬區域網路，讓每台經過批准的設備取得同一子網中的地址。',
    points: [
      '自動分配虛擬子網 IP',
      'WireGuard 核心層端對端加密',
      '自動選擇區域網路、公網或中繼路徑',
      '檔案傳輸與資料庫存取接近原生效能'
    ],
    guideLink: '/zh-TW/guide/wireguard-networking.html',
    guideLabel: '閱讀 WireGuard 指南'
  }"
  community-eyebrow="社群"
  community-title="加入 MarMesh 社群"
  community-description="與其他使用者交流功能想法、回報問題，並追蹤產品進展。"
  :community-links="[
    {
      icon: 'discord',
      title: 'Discord 討論群',
      description: '在 features 頻道與其他使用者交流功能想法與使用心得。',
      link: 'https://discord.com/channels/1575096620155150336/1575096620767387730',
      linkLabel: '加入 Discord'
    },
    {
      icon: 'bug',
      title: 'Bug 回報',
      description: '遇到問題？在 bug report 頻道提交回報，快速取得協助。',
      link: 'https://discord.com/channels/1575096620155150336/1575097079980761120',
      linkLabel: '提交回報'
    },
    {
      icon: 'x',
      title: 'X（Twitter）',
      description: '追蹤 @yattool，取得版本發布、技巧與產品動態。',
      link: 'https://x.com/yattool',
      linkLabel: '追蹤 @yattool'
    },
    {
      icon: 'github',
      title: 'GitHub 討論區',
      description: '在公開討論區提問、分享想法、參與社群討論。',
      link: 'https://github.com/orgs/tunnel6/discussions',
      linkLabel: '進入討論區'
    }
  ]"
  cta-title="今天部署你的第一條安全隧道。"
  cta-description="下載 MarMesh、接入 Edge，幾分鐘內建立零信任入口或 WireGuard 虛擬區域網路。"
  :cta-action="{ text: '立即開始', link: 'https://dash.tunnel6.com/login?redirect=%2F&source=wiki&locale=zh-TW', target: '_blank' }"
  :docs-action="{ text: '閱讀文件', link: '/zh-TW/guide/what-is-yat.html' }"
/>
