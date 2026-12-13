---
layout: page
sidebar: false
outline: false
title: MarMesh — Túneles Zero-Trust y Redes Privadas Poscuánticas
description: Redes Zero-Trust de código abierto y autoalojables. Publica apps locales con proxy inverso cifrado o crea una LAN poscuántica con WireGuard sin abrir puertos.

---

<HomeLanding
  badge="WireGuard ya está disponible"
  title="Tu red"
  titleAccent="Zero-Trust. / poscuántica. / con túneles seguros."
  description="Publica apps locales y conecta tus dispositivos en una LAN poscuántica sin abrir puertos de entrada. De código abierto y autoalojable, con control total desde escritorio, Linux CLI y panel web."
  :primary-action="{ text: 'Empezar gratis', link: 'https://dash.tunnel6.com/login?redirect=%2F&source=wiki&locale=es', target: '_blank' }"
  :secondary-action="{ text: 'Descargar cliente', link: '/es/download.html' }"
  github-action="Ver GitHub"
  :hero-chips="['Identidad zero trust', 'Tuneles de servicio', 'LAN virtual WireGuard', 'mTLS de extremo a extremo']"
  capability-eyebrow="Capacidades"
  capability-title="Una red privada con el control de infraestructura de producción"
  :capabilities="[
    {
      icon: '🛰️',
      title: 'Túneles y LAN poscuánticas',
      description: 'Publica servicios HTTP, TCP y escritorio remoto mediante túneles cifrados, o conecta dispositivos en una red LAN privada poscuántica.'
    },
    {
      icon: '🔐',
      title: 'Seguridad Zero-Trust mTLS',
      description: 'Autentica cada dispositivo y nodo Edge con TLS mutuo. El acceso depende de la identidad verificada, nunca de IPs ni puertos abiertos.'
    },
    {
      icon: '⚡',
      title: 'Enrutamiento inteligente P2P',
      description: 'Asignación automática de IP y detección de LAN para elegir la ruta directa P2P o relay más rápida desde escritorio, CLI o panel web.'
    },
    {
      icon: '📦',
      title: 'Autoalojable y listo para producción',
      description: 'Despliega tus propios nodos Edge en Linux con scripts de instalación, modo demonio y visibilidad del estado en tiempo real.'
    },
    {
      icon: '🌐',
      title: 'Dominios bajo tu control',
      description: 'Usa tu propio dominio, configura registros CNAME y gestiona la terminación TLS directamente en tus nodos Edge controlados.'
    },
    {
      icon: '🧩',
      title: 'Código abierto y extensible',
      description: 'Arquitectura abierta diseñada para crecer. Amplía el cliente con aplicaciones personalizadas para adaptarlo a cualquier flujo DevOps.'
    }
  ]"
  workflow-eyebrow="Cómo funciona"
  workflow-title="Convierte un servicio local en una entrada pública controlada"
  workflow-description="No cambies el firewall entrante ni reescribas la infraestructura. Inicia el servicio local, conéctalo a MarMesh y publícalo mediante un Edge autenticado."
  :workflow-steps="[
    { title: 'Instala e inicia sesión', description: 'Instala el cliente MarMesh y autentica tu dispositivo con una cuenta segura.' },
    { title: 'Conecta un Edge', description: 'Suscríbete a un relé administrado o despliega tu propio Edge en un servidor público.' },
    { title: 'Crea el túnel', description: 'Elige servicio local, protocolo y Edge; MarMesh genera una dirección remota lista para compartir.' },
    { title: 'Controla el acceso', description: 'Inicia el túnel, supervisa tráfico, comparte la entrada o restríngela a identidades concretas.' }
  ]"
  terminal-title="Inicio rápido"
  :terminal-lines="[
    '$ python3 -m http.server 8080',
    '',
    '# En MarMesh',
    '# Tuneles → Crear túnel → Proxy HTTP',
    '# Puerto local: 8080 · Edge: production',
    '',
    '$ curl https://api.example.myroxy.dev',
    '200 OK · mTLS verificado'
  ]"
  use-case-eyebrow="Casos de uso"
  use-case-title="Pensado para redes reales, no solo demos"
  :use-cases="[
    { icon: '🏠', title: 'Servicios domésticos', description: 'Accede a paneles NAS, herramientas multimedia y aplicaciones internas sin exponer tu red.' },
    { icon: '💻', title: 'Entornos de desarrollo', description: 'Da acceso controlado a APIs locales y entornos de revisión a tu equipo.' },
    { icon: '🖥️', title: 'Escritorio remoto', description: 'Accede de forma segura a ARD y VNC en equipos macOS y Windows.' },
    { icon: '🎮', title: 'Servidores de juego', description: 'Ejecuta partidas multijugador para tu grupo sin abrir puertos en el firewall.' }
  ]"
  architecture-eyebrow="Dos modelos de red"
  architecture-title="Una aplicación para túneles y redes de dispositivos"
  architecture-description="MarMesh separa publicar un servicio de construir una red, para que no tengas que mantener otra herramienta VPN."
  :tunnel-mode="{
    icon: '🛣️',
    eyebrow: 'Acceso a servicios',
    title: 'Modo túnel',
    description: 'Los túneles punto a punto convierten un servicio local en una entrada remota controlada para visitantes seleccionados.',
    points: [
      'Publica HTTP, TCP, ARD y VNC',
      'Enruta por Edge autenticado con mTLS o P2P',
      'Usa dominios propios sin reglas entrantes de firewall',
      'Separa roles de publicador, consumidor y controlador'
    ],
    guideLink: '/es/guide/transport-modes.html',
    guideLabel: 'Leer la guía de túneles'
  }"
  :wireguard-mode="{
    icon: '🛡️',
    eyebrow: 'Interconexión de dispositivos',
    title: 'Redes WireGuard',
    description: 'Crea una LAN virtual cifrada en la que cada dispositivo aprobado recibe una dirección de la misma subred.',
    points: [
      'Asignación automática de IP en subred virtual',
      'Cifrado WireGuard de extremo a extremo en el kernel',
      'Selección automática de ruta LAN, pública o retransmitida',
      'Rendimiento casi nativo para archivos y bases de datos'
    ],
    guideLink: '/es/guide/wireguard-networking.html',
    guideLabel: 'Leer la guía de WireGuard'
  }"
  community-eyebrow="Comunidad"
  community-title="Únete a la comunidad de MarMesh"
  community-description="Comparte ideas de funciones, reporta errores y sigue el desarrollo junto a otros usuarios."
  :community-links="[
    {
      icon: 'discord',
      title: 'Comunidad de Discord',
      description: 'Comenta funciones y casos de uso con otros usuarios en el canal de features.',
      link: 'https://discord.com/channels/1575096620155150336/1575096620767387730',
      linkLabel: 'Unirse a Discord'
    },
    {
      icon: 'bug',
      title: 'Reportar errores',
      description: '¿Encontraste un problema? Repórtalo en el canal de bug report y recibe ayuda rápido.',
      link: 'https://discord.com/channels/1575096620155150336/1575097079980761120',
      linkLabel: 'Reportar un error'
    },
    {
      icon: 'x',
      title: 'X (Twitter)',
      description: 'Sigue a @yattool para noticias de versiones, consejos y novedades.',
      link: 'https://x.com/yattool',
      linkLabel: 'Seguir a @yattool'
    },
    {
      icon: 'github',
      title: 'GitHub Discussions',
      description: 'Haz preguntas y comparte ideas en el foro abierto de discusiones.',
      link: 'https://github.com/orgs/tunnel6/discussions',
      linkLabel: 'Ver discusiones'
    }
  ]"
  cta-title="Despliega hoy tu primer túnel seguro."
  cta-description="Descarga MarMesh, conecta un Edge y crea una entrada zero trust o una LAN virtual WireGuard en minutos."
  :cta-action="{ text: 'Empezar ahora', link: 'https://dash.tunnel6.com/login?redirect=%2F&source=wiki&locale=es', target: '_blank' }"
  :docs-action="{ text: 'Leer la documentación', link: '/es/guide/what-is-yat.html' }"
/>
