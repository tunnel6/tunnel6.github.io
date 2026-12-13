---
layout: page
sidebar: false
outline: false
title: MarMesh — ゼロトラスト・トンネル＆耐量子プライベート網
description: オープンソース・セルフホスト対応のゼロトラスト網。ポート開放不要の暗号化リバースプロキシと、WireGuard ベースの耐量子暗号プライベートLANをこれひとつで実現。

---

<HomeLanding
  badge="WireGuard ネットワーク対応"
  title="Zero Trust 網"
  titleAccent="暗号化トンネルと耐量子LANを統合。"
  description="インバウンドポート開放不要でローカル公開と量子耐性LANを実現。オープンソースかつセルフホスト対応で、デスクトップ・Linux CLI・Webダッシュボードから自在に制御できます。"
  :primary-action="{ text: '無料で始める', link: 'https://dash.tunnel6.com/login?redirect=%2F&source=wiki&locale=ja', target: '_blank' }"
  :secondary-action="{ text: 'クライアントをダウンロード', link: '/ja/download.html' }"
  github-action="GitHub を見る"
  :hero-chips="['ゼロトラスト識別情報', 'サービストンネル', 'WireGuard 仮想 LAN', 'エンドツーエンド mTLS']"
  capability-eyebrow="プラットフォーム機能"
  capability-title="本番インフラと同じ管理性を持つプライベートネットワーク"
  :capabilities="[
    {
      icon: '🛰️',
      title: '暗号化トンネル＆耐量子LAN',
      description: 'HTTP・TCP・リモートデスクトップの安全な外部公開と、耐量子暗号で保護されたプライベート網の構築をこれひとつで実現。'
    },
    {
      icon: '🔐',
      title: 'ゼロトラスト mTLS 認証',
      description: '端末と Edge ノード間で相互 TLS 認証を実施。IP アドレスやポート開放に頼らず、ID ベースで厳格にアクセスを制御します。'
    },
    {
      icon: '⚡',
      title: 'インテリジェント経路制御',
      description: 'サブネット IP の自動割り当てと LAN 判定により、P2P 直接接続とリレーから最適経路を自動選択。デスクトップ・CLI・Web から一括管理。'
    },
    {
      icon: '📦',
      title: 'セルフホスト＆本番運用',
      description: 'Linux サーバーへ独自 Edge ノードを簡単デプロイ。導入スクリプト、デーモン化、稼働状況のリアルタイム可視化を完備。'
    },
    {
      icon: '🌐',
      title: '独自ドメイン完全管理',
      description: 'お持ちのドメインと CNAME を設定するだけで、自社管理下の Edge ノード経由で安全に TLS 終端・ルーティングできます。'
    },
    {
      icon: '🧩',
      title: 'オープンソース＆高い拡張性',
      description: '透明性の高いオープンソース設計。カスタムアプリや連携機能でクライアントを柔軟に拡張し、既存の開発フローに統合できます。'
    }
  ]"
  workflow-eyebrow="仕組み"
  workflow-title="数分でローカルサービスを制御された公開入口に変える"
  workflow-description="受信ファイアウォールを変更せず、インフラを作り直す必要もありません。ローカルサービスを起動し、MarMesh に接続して、認証済み Edge 経由で入口を公開します。"
  :workflow-steps="[
    { title: 'インストールとサインイン', description: 'MarMesh クライアントをインストールし、安全なアカウントでデバイスを認証します。' },
    { title: 'Edge に接続', description: '管理されたリレーを購読するか、公開サーバーに独自 Edge をデプロイします。' },
    { title: 'トンネルを作成', description: 'ローカルサービス、プロトコル、Edge を選ぶと、共有可能なリモートアドレスが生成されます。' },
    { title: 'アクセスを制御', description: 'トンネルを起動し、トラフィックを監視し、入口を共有するか特定の識別情報だけに限定します。' }
  ]"
  terminal-title="クイックスタート"
  :terminal-lines="[
    '$ python3 -m http.server 8080',
    '',
    '# MarMesh で',
    '# Tunnels → Create Tunnel → HTTP Proxy',
    '# ローカルポート: 8080 · Edge: production',
    '',
    '$ curl https://api.example.myroxy.dev',
    '200 OK · mTLS verified'
  ]"
  use-case-eyebrow="ユースケース"
  use-case-title="デモではなく、実際のネットワークのための設計"
  :use-cases="[
    { icon: '🏠', title: '家庭内サービス', description: 'NAS 管理画面やメディアツールを、家庭ネットワークを公開せずに安全利用します。' },
    { icon: '💻', title: '開発サーバー共有', description: 'チームやレビュアーに、ローカル API とプレビュー環境への制御されたアクセスを提供します。' },
    { icon: '🖥️', title: 'リモートデスクトップ', description: 'macOS と Windows の ARD / VNC への安全なアクセスを拡張機能で実現します。' },
    { icon: '🎮', title: 'プライベートゲームサーバー', description: '公開ファイアウォールポートを開かずに、少人数用マルチプレイヤーサーバーを運用します。' }
  ]"
  architecture-eyebrow="2 つのネットワークモデル"
  architecture-title="サービス公開とデバイスネットワークを 1 つのアプリで"
  architecture-description="MarMesh はサービスの公開とネットワーク構築を分けてモデル化するため、別の VPN ツールを維持する必要がありません。"
  :tunnel-mode="{
    icon: '🛣️',
    eyebrow: 'サービスアクセス',
    title: 'トンネルモード',
    description: 'ポイントツーポイントのトンネルがローカルサービスを、選択した訪問者だけが使える制御されたリモート入口に変えます。',
    points: [
      'HTTP、TCP、ARD、VNC サービスを公開',
      'mTLS 認証済み Edge または P2P 経由で通信',
      '受信ファイアウォール規則なしでカスタムドメイン利用',
      '公開者、利用者、管理者のロールを分離'
    ],
    guideLink: '/ja/guide/transport-modes.html',
    guideLabel: 'トンネルガイドを読む'
  }"
  :wireguard-mode="{
    icon: '🛡️',
    eyebrow: 'デバイス相互接続',
    title: 'WireGuard ネットワーク',
    description: '暗号化された仮想 LAN を構築し、承認された各デバイスに同じサブネットのアドレスを割り当てます。',
    points: [
      '仮想サブネット IP を自動割り当て',
      'カーネルレベルのエンドツーエンド WireGuard 暗号化',
      'LAN、公衆網、リレー経路を自動選択',
      'ファイル転送やデータベース接続で準ネイティブ性能'
    ],
    guideLink: '/ja/guide/wireguard-networking.html',
    guideLabel: 'WireGuard ガイドを読む'
  }"
  community-eyebrow="コミュニティ"
  community-title="MarMesh コミュニティに参加"
  community-description="他のユーザーと機能のアイデアを交換し、不具合を報告し、開発の最新情報をフォローできます。"
  :community-links="[
    {
      icon: 'discord',
      title: 'Discord コミュニティ',
      description: 'features チャンネルで他のユーザーと機能や活用方法を語り合えます。',
      link: 'https://discord.com/channels/1575096620155150336/1575096620767387730',
      linkLabel: 'Discord に参加'
    },
    {
      icon: 'bug',
      title: 'バグ報告',
      description: '問題を見つけたら bug report チャンネルで報告できます。',
      link: 'https://discord.com/channels/1575096620155150336/1575097079980761120',
      linkLabel: 'バグを報告'
    },
    {
      icon: 'x',
      title: 'X（Twitter）',
      description: '@yattool をフォローしてリリース情報や製品の最新情報を入手できます。',
      link: 'https://x.com/yattool',
      linkLabel: '@yattool をフォロー'
    },
    {
      icon: 'github',
      title: 'GitHub Discussions',
      description: '公開ディスカッションフォーラムで質問やアイデアを共有できます。',
      link: 'https://github.com/orgs/tunnel6/discussions',
      linkLabel: 'ディスカッションを見る'
    }
  ]"
  cta-title="今日、最初の安全なトンネルをデプロイしましょう。"
  cta-description="MarMesh をダウンロードして Edge に接続すれば、数分でゼロトラスト入口または WireGuard 仮想 LAN を作成できます。"
  :cta-action="{ text: '今すぐ始める', link: 'https://dash.tunnel6.com/login?redirect=%2F&source=wiki&locale=ja', target: '_blank' }"
  :docs-action="{ text: 'ドキュメントを読む', link: '/ja/guide/what-is-yat.html' }"
/>
