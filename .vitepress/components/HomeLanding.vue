<script setup>
import { useData } from 'vitepress'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import CommunityBrandIcon from './CommunityBrandIcon.vue'
import { getClientSystem, parseAsset, pickBestAsset, refineClientArch } from '../utils/release'

const props = defineProps({
  badge: { type: String, required: true },
  title: { type: String, required: true },
  titleAccent: { type: String, required: true },
  description: { type: String, required: true },
  primaryAction: { type: Object, required: true },
  secondaryAction: { type: Object, required: true },
  githubAction: { type: String, required: true },
  heroChips: { type: Array, required: true },
  capabilityEyebrow: { type: String, required: true },
  capabilityTitle: { type: String, required: true },
  capabilities: { type: Array, required: true },
  workflowEyebrow: { type: String, required: true },
  workflowTitle: { type: String, required: true },
  workflowDescription: { type: String, required: true },
  workflowSteps: { type: Array, required: true },
  terminalTitle: { type: String, required: true },
  terminalLines: { type: Array, required: true },
  useCaseEyebrow: { type: String, required: true },
  useCaseTitle: { type: String, required: true },
  useCases: { type: Array, required: true },
  architectureEyebrow: { type: String, required: true },
  architectureTitle: { type: String, required: true },
  architectureDescription: { type: String, required: true },
  tunnelMode: { type: Object, required: true },
  wireguardMode: { type: Object, required: true },
  communityEyebrow: { type: String, default: '' },
  communityTitle: { type: String, default: '' },
  communityDescription: { type: String, default: '' },
  communityLinks: { type: Array, default: () => [] },
  ctaTitle: { type: String, required: true },
  ctaDescription: { type: String, required: true },
  ctaAction: { type: Object, required: true },
  docsAction: { type: Object, required: true },
  heroHeading: { type: String, default: '' },
  heroSubheading: { type: String, default: '' },
  heroQuickStartAction: { type: Object, default: () => ({ text: 'Quick start', link: '/guide/quick-start' }) },
  heroSourceAction: { type: Object, default: () => ({ text: 'Build from source', link: 'https://github.com/tunnel6/yat' }) }
})

// 商店徽章本地图片按当前语言匹配；Snap 仅有 en/es，其余语言回落到 en
const { lang } = useData()
const badgeLocale = computed(() => {
  switch (String(lang.value || 'en').toLowerCase()) {
    case 'zh-cn':
    case 'zh':
      return 'zh-cn'
    case 'zh-tw':
    case 'zh-hk':
    case 'zh-hant':
      return 'zh-tw'
    case 'es':
      return 'es'
    case 'ja':
      return 'ja'
    default:
      return 'en'
  }
})
const snapcraftBadgeSrc = computed(() => {
  const locale = badgeLocale.value === 'es' ? 'es' : 'en'
  return '/images/badge/snapcraft/' + locale + '-light.svg'
})
const microsoftBadgeSrc = computed(
  () => '/images/badge/microsoft/' + badgeLocale.value + '-light.svg'
)

// 首页“下载客户端”按钮：按 UA 命中设备，直接下载最新 Release 中的最佳资产
// （资产命名固定为 MarMesh-{os}[-{arch}]-{version}.{ext}，Windows 为 .exe.zip）；
// 右侧“其他平台”下拉列出全部构建；未识别（SSR/移动端）或接口失败时回落到下载页。
const downloadClientHref = ref('')
const releaseAssets = ref([])
const downloadMenuOpen = ref(false)
const downloadSplitRef = ref(null)

const resolveDownloadClient = async () => {
  // 移动端 UA 也会命中 linux/mac 规则，但无对应桌面资产，保持回落链接
  if (/android|iphone|ipad|ipod/i.test(navigator.userAgent)) return
  const client = getClientSystem()
  if (!client.platform) return
  try {
    const [response] = await Promise.all([
      // 走同源 nginx 代理（缓存 1 天），避免直连 api.github.com 触发匿名限流
      fetch('/github/releases/latest', {
        headers: { Accept: 'application/vnd.github+json' }
      }),
      refineClientArch(client)
    ])
    if (!response.ok) return
    const release = await response.json()
    releaseAssets.value = release?.assets ?? []
    const best = pickBestAsset(releaseAssets.value, client)
    if (best?.name) {
      // 用 latest/download 别名而非固定版本号，链接始终指向最新版资产
      downloadClientHref.value =
        'https://github.com/tunnel6/yat/releases/latest/download/' + encodeURIComponent(best.name)
    }
  } catch {
    // 获取失败时保持下载页回落链接
  }
}

// “其他平台”下拉：按平台分组列出最新 Release 的全部安装构建
const downloadMenuText = computed(() => {
  const dict = {
    'zh-cn': { allDownloads: '查看全部下载', choosePlatform: '选择其他平台', allArchs: '全架构' },
    'zh-tw': { allDownloads: '查看全部下載', choosePlatform: '選擇其他平台', allArchs: '全架構' },
    es: { allDownloads: 'Ver todas las descargas', choosePlatform: 'Elegir otra plataforma', allArchs: 'Todas las arquitecturas' },
    ja: { allDownloads: 'すべてのダウンロードを見る', choosePlatform: '別のプラットフォームを選択', allArchs: '全アーキテクチャ' },
    en: { allDownloads: 'View all downloads', choosePlatform: 'Choose another platform', allArchs: 'All archs' }
  }
  return dict[badgeLocale.value] ?? dict.en
})

const menuPlatforms = [
  { key: 'win', name: 'Windows' },
  { key: 'mac', name: 'macOS' },
  { key: 'linux', name: 'Linux' }
]
const menuArchOrder = ['x64', 'arm64', 'universal', 'x86', '']
const menuPackageOrder = ['exe', 'msi', 'msix', 'dmg', 'pkg', 'deb', 'appimage', 'snap', 'zip', '']

const downloadMenuGroups = computed(() =>
  menuPlatforms
    .map((platform) => ({
      ...platform,
      assets: releaseAssets.value
        .filter((asset) => {
          const info = parseAsset(asset)
          return info.platform === platform.key && info.packageType
        })
        .sort((a, b) => {
          const infoA = parseAsset(a)
          const infoB = parseAsset(b)
          const archDelta = menuArchOrder.indexOf(infoA.arch) - menuArchOrder.indexOf(infoB.arch)
          return archDelta !== 0
            ? archDelta
            : menuPackageOrder.indexOf(infoA.packageType) - menuPackageOrder.indexOf(infoB.packageType)
        })
    }))
    .filter((group) => group.assets.length)
)

const formatDownloadSize = (bytes) => {
  if (!bytes) return ''
  const mb = bytes / (1024 * 1024)
  return mb >= 1024 ? (mb / 1024).toFixed(1) + ' GB' : mb.toFixed(1) + ' MB'
}

const getMenuAssetLabel = (asset) => {
  const info = parseAsset(asset)
  const arch = { arm64: 'ARM64', x64: 'x64', x86: 'x86' }[info.arch] ?? downloadMenuText.value.allArchs
  const pkg = info.packageType === 'appimage' ? 'AppImage' : info.packageType
  return arch + ' · ' + pkg
}

const closeDownloadMenu = () => {
  downloadMenuOpen.value = false
}

const handleDownloadOutsideClick = (event) => {
  if (!downloadMenuOpen.value) return
  if (downloadSplitRef.value && !downloadSplitRef.value.contains(event.target)) closeDownloadMenu()
}

// hero 社区入口与品牌图标白名单（卡片 icon 命中时用内联 SVG，否则保留 emoji）
const heroSocialLinks = [
  { name: 'GitHub', icon: 'github', link: 'https://github.com/tunnel6/yat' },
  {
    name: 'Discord',
    icon: 'discord',
    link: 'https://discord.com/channels/1575096620155150336/1575096620767387730'
  },
  { name: 'X (Twitter)', icon: 'x', link: 'https://x.com/yattool' }
]
const brandIcons = ['github', 'discord', 'x', 'bug']

// 首页产品区轮播：三张截图统一裁切到同一视口比例，忽略原始尺寸差异
const productSlides = [
  {
    src: '/images/snapshot-index-01.png',
    alt: 'MarMesh tunnel management dashboard',
    url: 'app.yat.local'
  },
  {
    src: '/images/screenshot-web-dash.png',
    alt: 'MarMesh web dashboard',
    url: 'app.yat.local'
  },
  {
    src: '/images/snapshot-linux-dash.png',
    alt: 'MarMesh Linux dashboard',
    url: 'yat-desktop'
  }
]
const activeProductSlide = ref(0)
const productCarouselTimer = ref(null)
const PRODUCT_SLIDE_INTERVAL = 5000

// h1 打字机效果：先打主标题再打绿色 accent，隐形占位保证宽度恒定不跳版；
// 打完后光标保持闪烁并停顿 TYPE_HOLD，随后重新打字循环播放
const TYPE_SPEED = 75
const TYPE_HOLD = 2600
const typedCount = ref(0)
const typeTimer = ref(null)
const typedTotal = computed(() => props.title.length + 1 + props.titleAccent.length)
const typedTitle = computed(() => props.title.slice(0, Math.min(typedCount.value, props.title.length)))
const typedSeparator = computed(() => (typedCount.value > props.title.length ? ' ' : ''))
const typedAccent = computed(() =>
  typedCount.value > props.title.length
    ? props.titleAccent.slice(0, typedCount.value - props.title.length - 1)
    : ''
)

onMounted(() => {
  resolveDownloadClient()
  document.addEventListener('click', handleDownloadOutsideClick)

  // 尊重系统减少动效偏好，直接呈现完整标题且不循环
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    typedCount.value = typedTotal.value
    return
  }
  let held = 0
  typeTimer.value = setInterval(() => {
    if (typedCount.value < typedTotal.value) {
      typedCount.value += 1
      return
    }
    held += TYPE_SPEED
    if (held >= TYPE_HOLD) {
      held = 0
      typedCount.value = 0
    }
  }, TYPE_SPEED)

  // 自动轮播尊重减少动效偏好：偏好开启时只保留手动切换
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    productCarouselTimer.value = setInterval(() => {
      activeProductSlide.value = (activeProductSlide.value + 1) % productSlides.length
    }, PRODUCT_SLIDE_INTERVAL)
  }
})

onBeforeUnmount(() => {
  if (typeTimer.value) clearInterval(typeTimer.value)
  if (productCarouselTimer.value) clearInterval(productCarouselTimer.value)
  document.removeEventListener('click', handleDownloadOutsideClick)
})

function selectProductSlide(index) {
  activeProductSlide.value = (index + productSlides.length) % productSlides.length
  // 手动切换后重新计时，避免下一张很快被自动切换
  if (productCarouselTimer.value) {
    clearInterval(productCarouselTimer.value)
    productCarouselTimer.value = setInterval(() => {
      activeProductSlide.value = (activeProductSlide.value + 1) % productSlides.length
    }, PRODUCT_SLIDE_INTERVAL)
  }
}

function pauseProductCarousel() {
  if (productCarouselTimer.value) {
    clearInterval(productCarouselTimer.value)
    productCarouselTimer.value = null
  }
}

function resumeProductCarousel() {
  if (productCarouselTimer.value || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return
  }
  productCarouselTimer.value = setInterval(() => {
    activeProductSlide.value = (activeProductSlide.value + 1) % productSlides.length
  }, PRODUCT_SLIDE_INTERVAL)
}
</script>

<template>
  <main class="home">
    <!-- <section v-if="heroHeading" class="home-platform-intro">
      <div class="home-container">
        <h1>{{ heroHeading }}</h1>
        <p>{{ heroSubheading }}</p>
        <div class="home-actions">
          <a class="home-button primary" :href="heroQuickStartAction.link">
            {{ heroQuickStartAction.text }}
          </a>
          <a class="home-button secondary" :href="heroSourceAction.link" target="_blank" rel="noopener noreferrer">
            {{ heroSourceAction.text }}
          </a>
        </div>
      </div>
    </section> -->

    <section class="home-hero">
      <div class="home-container home-hero-grid">
        <div
          class="home-carousel"
          role="group"
          aria-label="MarMesh dashboard screenshots"
          aria-roledescription="carousel"
          @mouseenter="pauseProductCarousel"
          @mouseleave="resumeProductCarousel"
          @focusin="pauseProductCarousel"
          @focusout="resumeProductCarousel"
        >
          <div class="home-carousel-stage">
            <img
              v-for="(slide, index) in productSlides"
              :key="slide.src"
              :src="slide.src"
              :alt="slide.alt"
              class="home-carousel-slide"
              :class="{ active: index === activeProductSlide }"
              :aria-hidden="index !== activeProductSlide"
              :loading="index === 0 ? 'eager' : 'lazy'"
              decoding="async"
            />
          </div>
          <div class="home-carousel-dots" aria-label="Select screenshot">
            <button
              v-for="(slide, index) in productSlides"
              :key="`dot-${slide.src}`"
              type="button"
              class="home-carousel-dot"
              :class="{ active: index === activeProductSlide }"
              :aria-label="`Go to screenshot ${index + 1}`"
              :aria-current="index === activeProductSlide"
              @click="selectProductSlide(index)"
            ></button>
          </div>
        </div>

        <div class="home-hero-copy">
          <p class="home-badge">
            <span aria-hidden="true">●</span>
            {{ badge }}
          </p>
          <h1 :aria-label="`${title} ${titleAccent}`">
            <span class="title-ghost" aria-hidden="true">{{ title }} {{ titleAccent }}</span>
            <span class="title-typed" aria-hidden="true"
              >{{ typedTitle }}{{ typedSeparator }}<span>{{ typedAccent }}</span
              ><i class="title-caret"></i
            ></span>
          </h1>
          <p class="home-hero-lede">{{ description }}</p>

          <div class="home-actions">
            <a class="home-button primary" target="_blank" rel="noopener noreferrer" :href="primaryAction.link">
              {{ primaryAction.text }}
            </a>
            <div class="home-download-split" ref="downloadSplitRef" @keydown.esc="closeDownloadMenu">
              <a class="home-button secondary home-download-main" :href="downloadClientHref || secondaryAction.link">
                {{ secondaryAction.text }}
              </a>
              <button
                type="button"
                class="home-download-toggle"
                :aria-expanded="downloadMenuOpen"
                aria-haspopup="menu"
                :aria-label="downloadMenuText.choosePlatform"
                @click="downloadMenuOpen = !downloadMenuOpen"
              >
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </button>
              <transition name="download-menu">
                <div
                  v-if="downloadMenuOpen"
                  class="home-download-menu"
                  role="menu"
                  :aria-label="downloadMenuText.choosePlatform"
                >
                  <div v-for="group in downloadMenuGroups" :key="group.key" class="home-download-menu-group">
                    <p class="home-download-menu-label">{{ group.name }}</p>
                    <a
                      v-for="asset in group.assets"
                      :key="asset.id"
                      class="home-download-menu-item"
                      role="menuitem"
                      :href="'https://github.com/tunnel6/yat/releases/latest/download/' + encodeURIComponent(asset.name)"
                      @click="closeDownloadMenu"
                    >
                      <span class="item-main">{{ getMenuAssetLabel(asset) }}</span>
                      <span class="item-size">{{ formatDownloadSize(asset.size) }}</span>
                    </a>
                  </div>
                  <a
                    class="home-download-menu-item home-download-menu-all"
                    role="menuitem"
                    :href="secondaryAction.link"
                    @click="closeDownloadMenu"
                  >
                    {{ downloadMenuText.allDownloads }} →
                  </a>
                </div>
              </transition>
            </div>
            <a
              class="home-button ghost"
              href="https://github.com/tunnel6/yat"
              target="_blank"
              rel="noopener noreferrer"
            >
              {{ githubAction }}
            </a>
          </div>

          <div class="home-store-badges">
            <a
              class="home-store-badge"
              href="https://tunnel6.com/download"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Download MarMesh Desktop"
            >
              <img src="/images/yat-download-light.svg" alt="Download MarMesh Desktop" height="44" />
            </a>
            <a
              class="home-store-badge"
              href="https://snapcraft.io/yat-network"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Get it from the Snap Store"
            >
              <img
                :src="snapcraftBadgeSrc"
                alt="Get it from the Snap Store"
                height="44"
              />
            </a>
            <a
              class="home-store-badge"
              href="https://get.microsoft.com/installer/download/9N00WFV937MH?referrer=appbadge"
              target="_self"
              aria-label="Get it from Microsoft Store"
            >
              <img
                :src="microsoftBadgeSrc"
                alt="Get it from Microsoft Store"
              />
            </a>
            <a
              class="home-store-badge"
              href="https://github.com/tunnel6/yat-fe-linux"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Get yat-fe-linux on GitHub"
            >
              <img
                src="/images/yat-fe-linux-light.svg"
                alt="Get yat-fe-linux on GitHub"
                height="44"
              />
            </a>
          </div>

          <div class="home-hero-social" role="group" aria-label="Community links">
            <a
              v-for="item in heroSocialLinks"
              :key="item.icon"
              class="home-hero-social-link"
              :href="item.link"
              target="_blank"
              rel="noopener noreferrer"
              :aria-label="item.name"
              :title="item.name"
            >
              <span class="home-hero-social-icon" :class="`icon-${item.icon}`">
                <CommunityBrandIcon :name="item.icon" />
              </span>
            </a>
          </div>

          <ul class="home-hero-chips" aria-label="MarMesh">
            <li v-for="chip in heroChips" :key="chip">{{ chip }}</li>
          </ul>
        </div>

      </div>
    </section>

    <section class="home-section capability-section">
      <div class="home-container">
        <div class="home-section-head">
          <p>{{ capabilityEyebrow }}</p>
          <h2>{{ capabilityTitle }}</h2>
        </div>
        <div class="home-capability-grid">
          <article v-for="capability in capabilities" :key="capability.title" class="home-card">
            <span aria-hidden="true">{{ capability.icon }}</span>
            <h3>{{ capability.title }}</h3>
            <p>{{ capability.description }}</p>
          </article>
        </div>
      </div>
    </section>

    <section class="home-section architecture-section">
      <div class="home-container">
        <div class="home-section-head">
          <p>{{ architectureEyebrow }}</p>
          <h2>{{ architectureTitle }}</h2>
          <p class="home-section-description">{{ architectureDescription }}</p>
        </div>
        <div class="home-architecture-grid">
          <article class="home-architecture-card">
            <div class="home-architecture-head">
              <span aria-hidden="true">{{ tunnelMode.icon }}</span>
              <div>
                <p>{{ tunnelMode.eyebrow }}</p>
                <h3>{{ tunnelMode.title }}</h3>
              </div>
            </div>
            <p>{{ tunnelMode.description }}</p>
            <ul>
              <li v-for="item in tunnelMode.points" :key="item">{{ item }}</li>
            </ul>
            <a class="home-architecture-link" :href="tunnelMode.guideLink">
              {{ tunnelMode.guideLabel }}
            </a>
          </article>
          <article class="home-architecture-card wireguard">
            <div class="home-architecture-head">
              <span aria-hidden="true">{{ wireguardMode.icon }}</span>
              <div>
                <p>{{ wireguardMode.eyebrow }}</p>
                <h3>{{ wireguardMode.title }}</h3>
              </div>
            </div>
            <p>{{ wireguardMode.description }}</p>
            <ul>
              <li v-for="item in wireguardMode.points" :key="item">{{ item }}</li>
            </ul>
            <a class="home-architecture-link" :href="wireguardMode.guideLink">
              {{ wireguardMode.guideLabel }}
            </a>
          </article>
        </div>
      </div>
    </section>

    <section class="home-section workflow-section">
      <div class="home-container home-workflow-grid">
        <div>
          <div class="home-section-head left">
            <p>{{ workflowEyebrow }}</p>
            <h2>{{ workflowTitle }}</h2>
          </div>
          <p class="home-workflow-lede">{{ workflowDescription }}</p>
          <ol class="home-steps">
            <li v-for="(step, index) in workflowSteps" :key="step.title">
              <span>{{ String(index + 1).padStart(2, '0') }}</span>
              <div>
                <h3>{{ step.title }}</h3>
                <p>{{ step.description }}</p>
              </div>
            </li>
          </ol>
        </div>

        <div class="home-terminal">
          <div class="home-terminal-bar">
            <span aria-hidden="true"></span>
            <span aria-hidden="true"></span>
            <span aria-hidden="true"></span>
            <p>{{ terminalTitle }}</p>
          </div>
          <pre>
            <code>
              <span
                v-for="line in terminalLines"
                :key="line"
                :class="{ command: line.startsWith('$') }"
              >{{ line }}
              </span>
            </code>
          </pre>
        </div>
      </div>
    </section>

    <section class="home-section use-case-section">
      <div class="home-container">
        <div class="home-section-head">
          <p>{{ useCaseEyebrow }}</p>
          <h2>{{ useCaseTitle }}</h2>
        </div>
        <div class="home-use-case-grid">
          <article v-for="useCase in useCases" :key="useCase.title" class="home-card use-case">
            <span aria-hidden="true">{{ useCase.icon }}</span>
            <h3>{{ useCase.title }}</h3>
            <p>{{ useCase.description }}</p>
          </article>
        </div>
      </div>
    </section>

    <section v-if="communityLinks.length" class="home-section community-section">
      <div class="home-container">
        <div class="home-section-head">
          <p>{{ communityEyebrow }}</p>
          <h2>{{ communityTitle }}</h2>
          <p class="home-section-description">{{ communityDescription }}</p>
        </div>
        <div class="home-community-grid">
          <a
            v-for="community in communityLinks"
            :key="community.title"
            class="home-community-card"
            :href="community.link"
            target="_blank"
            rel="noopener noreferrer"
          >
            <div class="home-community-head">
              <span class="home-community-icon" :class="`icon-${community.icon}`" aria-hidden="true">
                <CommunityBrandIcon v-if="brandIcons.includes(community.icon)" :name="community.icon" />
                <template v-else>{{ community.icon }}</template>
              </span>
              <h3>{{ community.title }}</h3>
            </div>
            <p>{{ community.description }}</p>
            <span class="home-community-link">{{ community.linkLabel }} →</span>
          </a>
        </div>
      </div>
    </section>

    <section class="home-cta">
      <div class="home-container home-cta-inner">
        <div>
          <h2>{{ ctaTitle }}</h2>
          <p>{{ ctaDescription }}</p>
        </div>
        <div class="home-actions">
          <a class="home-button primary" target="_blank" rel="noopener noreferrer" :href="ctaAction.link">{{ ctaAction.text }}</a>
          <a class="home-button secondary" :href="docsAction.link">{{ docsAction.text }}</a>
        </div>
      </div>
    </section>
  </main>
</template>

<style scoped>
.home {
  overflow: hidden;
}

.home-container {
  width: 100%;
  max-width: 1440px;
  margin: 0 auto;
  padding: 0 24px;
}

@media (min-width: 768px) {
  .home-container {
    padding: 0 32px;
  }
}

.home-hero {
  position: relative;
  padding: 96px 0 120px;
  color: #eaf4ff;
  background:
    radial-gradient(circle at 15% 10%, rgba(132, 204, 22, 0.22), transparent 30rem),
    radial-gradient(circle at 90% 5%, rgba(56, 189, 248, 0.08), transparent 30rem),
    linear-gradient(180deg, #050a10 0%, #071527 72%, #0b1d31 100%);
}

.home-platform-intro {
  padding: 88px 0 48px;
  color: #eaf4ff;
  text-align: center;
  background:
    radial-gradient(circle at 50% 0%, rgba(132, 204, 22, 0.05), transparent 32rem),
    linear-gradient(180deg, #050a10 0%, #06121f 100%);
}

.home-platform-intro h1 {
  max-width: 60rem;
  margin: 0 auto 22px;
  color: #eaf4ff;
  font-size: clamp(2.35rem, 4vw, 3.25rem);
  font-weight: 800;
  line-height: 1.08;
  letter-spacing: -0.035em;
}

.home-platform-intro p {
  max-width: 62rem;
  margin: 0 auto 32px;
  color: rgba(226, 238, 252, 0.74);
  font-size: 1.125rem;
  line-height: 1.7;
}

.home-platform-intro .home-actions {
  display: flex;
  justify-content: center;
}

.home-hero::after {
  position: absolute;
  right: -120px;
  bottom: -180px;
  width: 500px;
  height: 500px;
  border: 1px solid rgba(148, 197, 255, 0.08);
  border-radius: 50%;
  content: "";
  box-shadow: inset 0 0 100px rgba(148, 197, 255, 0.04);
}

/* 原版左文右图双栏；宽屏下 h1 越栏单行，截图下移错开避让（交错式） */
.home-hero-grid {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: minmax(0, 0.98fr) minmax(0, 1.02fr);
  gap: 56px;
  align-items: center;
}

.home-hero-copy {
  position: relative;
  z-index: 2;
}

.home-badge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  width: fit-content;
  margin: 0 0 24px;
  padding: 6px 13px;
  border: 1px solid rgba(132, 204, 22, 0.35);
  border-radius: 999px;
  color: #b8f23d;
  background: rgba(132, 204, 22, 0.1);
  font-size: 0.8125rem;
  font-weight: 650;
}

.home-badge span {
  font-size: 0.55rem;
}

.home-hero h1 {
  position: relative;
  margin: 0 0 22px;
  font-size: clamp(2.15rem, 3.35vw, 2.5rem);
  font-weight: 800;
  line-height: 1.04;
  letter-spacing: -0.04em;
}

.home-hero h1 span {
  color: #a3e635;
}

/* 打字机：ghost 隐形占位撑住完整宽度，typed 叠加在上逐字显现 */
.home-hero h1 .title-ghost,
.home-hero h1 .title-typed {
  color: inherit;
}

.home-hero h1 .title-ghost {
  visibility: hidden;
}

.home-hero h1 .title-typed {
  position: absolute;
  top: 0;
  left: 0;
}

.home-hero h1 .title-typed span {
  color: #a3e635;
}

.title-caret {
  display: inline-block;
  width: 2px;
  height: 0.92em;
  margin-left: 3px;
  vertical-align: -0.08em;
  background: #a3e635;
  animation: caret-blink 0.9s steps(1, end) infinite;
}

@keyframes caret-blink {
  50% {
    opacity: 0;
  }
}

.home-hero-lede {
  max-width: 40rem;
  margin: 0 0 32px;
  color: rgba(226, 238, 252, 0.76);
  font-size: 1.1875rem;
  line-height: 1.7;
}

.home-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}

.home-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  padding: 10px 20px;
  border-radius: 10px;
  font-size: 1rem;
  font-weight: 700;
  text-decoration: none;
  transition: transform 0.15s ease, border-color 0.15s ease, background 0.15s ease;
}

.home-button.primary {
  color: #07120a;
  background: #a3e635;
  box-shadow: 0 14px 34px rgba(132, 204, 22, 0.24);
}

.home-button.primary:hover {
  background: #b8f23d;
  transform: translateY(-1px);
}

.home-button.secondary,
.home-button.ghost {
  border: 1px solid rgba(197, 224, 255, 0.25);
  color: #eaf4ff;
  background: rgba(255, 255, 255, 0.04);
}

.home-button.secondary:hover,
.home-button.ghost:hover {
  border-color: rgba(197, 224, 255, 0.5);
  transform: translateY(-1px);
}

/* 下载按钮拆分：左侧直装设备最佳资产，右侧“其他平台”下拉列出全部构建 */
.home-download-split {
  position: relative;
  display: inline-flex;
  align-items: stretch;
}

.home-download-split .home-download-main {
  border-top-right-radius: 0;
  border-bottom-right-radius: 0;
}

.home-download-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0 10px;
  border: 1px solid rgba(197, 224, 255, 0.25);
  border-left: 1px solid rgba(197, 224, 255, 0.16);
  border-radius: 0 10px 10px 0;
  background: rgba(255, 255, 255, 0.04);
  color: #eaf4ff;
  font-family: inherit;
  font-size: 0.9rem;
  font-weight: 650;
  cursor: pointer;
  transition: border-color 0.15s ease, background 0.15s ease;
}

.home-download-toggle:hover {
  border-color: rgba(197, 224, 255, 0.5);
  background: rgba(255, 255, 255, 0.08);
}

.home-download-toggle svg {
  transition: transform 0.18s ease;
}

.home-download-toggle[aria-expanded="true"] svg {
  transform: rotate(180deg);
}

.home-download-menu {
  position: absolute;
  top: calc(100% + 10px);
  left: 0;
  z-index: 40;
  min-width: 284px;
  padding: 8px;
  border: 1px solid rgba(197, 224, 255, 0.16);
  border-radius: 14px;
  background: rgba(10, 16, 28, 0.97);
  box-shadow: 0 22px 48px rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(12px);
}

.home-download-menu-group + .home-download-menu-group {
  margin-top: 4px;
  padding-top: 4px;
  border-top: 1px solid rgba(197, 224, 255, 0.08);
}

.home-download-menu-label {
  margin: 0;
  padding: 6px 10px 4px;
  color: rgba(226, 238, 252, 0.5);
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.home-download-menu-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 7px 10px;
  border-radius: 8px;
  color: #eaf4ff;
  font-size: 0.9rem;
  text-decoration: none;
  transition: background 0.12s ease, color 0.12s ease;
}

.home-download-menu-item:hover {
  background: rgba(163, 230, 53, 0.12);
  color: #d9f99d;
}

.home-download-menu-item .item-size {
  color: rgba(226, 238, 252, 0.5);
  font-size: 0.78rem;
  white-space: nowrap;
}

.home-download-menu-all {
  margin-top: 4px;
  padding-top: 9px;
  border-top: 1px solid rgba(197, 224, 255, 0.12);
  font-weight: 650;
}

.download-menu-enter-active,
.download-menu-leave-active {
  transition: opacity 0.16s ease, transform 0.16s ease;
}

.download-menu-enter-from,
.download-menu-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

/* 四枚 badge 单行排布：列宽按各自原始宽高比分配（176/161/143/176），
   img 宽度 100% + height auto 等比缩放，任何时候高度一致且不折行；
   容器达到 686px（656 + 3×10 gap）时回归 44px 原生高度 */
.home-store-badges {
  display: grid;
  grid-template-columns: 176fr 143fr 161fr 176fr;
  gap: 10px;
  max-width: 686px;
  align-items: center;
  margin-top: 18px;
}

.home-store-badge {
  display: block;
  border-radius: 8px;
  transition: transform 0.15s ease, opacity 0.15s ease;
}

.home-store-badge:hover {
  transform: translateY(-1px);
}

.home-store-badge img {
  display: block;
  width: 100%;
  height: auto;
}

.home-hero-social {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 26px;
}

.home-hero-social-link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border: 1px solid rgba(197, 224, 255, 0.18);
  border-radius: 10px;
  color: rgba(226, 238, 252, 0.68);
  background: rgba(255, 255, 255, 0.04);
  transition: color 0.15s ease, border-color 0.15s ease, transform 0.15s ease;
}

.home-hero-social-link:hover {
  border-color: rgba(197, 224, 255, 0.5);
  color: #eaf4ff;
  transform: translateY(-1px);
}

.home-hero-social-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
}

/* hero 背景固定深色，品牌图标用原色 */
.home-hero-social-icon.icon-discord {
  color: #5865f2;
}

.home-hero-social-icon.icon-github,
.home-hero-social-icon.icon-x {
  color: #f0f6fc;
}

.home-hero-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin: 38px 0 0;
  padding: 0;
  list-style: none;
}

.home-hero-chips li {
  padding: 6px 11px;
  border: 1px solid rgba(197, 224, 255, 0.14);
  border-radius: 8px;
  color: rgba(226, 238, 252, 0.68);
  background: rgba(255, 255, 255, 0.03);
  font-size: 0.875rem;
}

.home-terminal {
  overflow: hidden;
  border: 1px solid rgba(197, 224, 255, 0.16);
  border-radius: 16px;
  background: rgba(5, 12, 20, 0.82);
  box-shadow: 0 42px 110px rgba(2, 8, 20, 0.42);
  backdrop-filter: blur(12px);
}

.home-terminal-bar {
  display: flex;
  align-items: center;
  gap: 7px;
  min-height: 40px;
  padding: 0 14px;
  border-bottom: 1px solid rgba(197, 224, 255, 0.11);
  background: rgba(255, 255, 255, 0.035);
}

.home-terminal-bar span {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: rgba(197, 224, 255, 0.22);
}

.home-terminal-bar span:nth-child(1) {
  background: #ff5f57;
}

.home-terminal-bar span:nth-child(2) {
  background: #febc2e;
}

.home-terminal-bar span:nth-child(3) {
  background: #28c840;
}

.home-terminal-bar p {
  margin: 0 auto;
  color: rgba(226, 238, 252, 0.52);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 0.75rem;
}

.home-carousel {
  position: absolute;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  border-radius: 28px;
  pointer-events: none;
}

@media (min-width: 901px) {
  /* 宽屏下缩小为右侧背景卡：宽度对齐右栏，垂直居中，不再铺满整个容器 */
  .home-carousel {
    top: 50%;
    right: clamp(24px, 4vw, 32px);
    bottom: auto;
    left: auto;
    width: min(80%, 1080px);
    height: 600px;
    aspect-ratio: 16 / 10;
    transform: translateY(-50%);
  }
}

.home-carousel-stage {
  position: absolute;
  inset: 0;
  overflow: hidden;
}

.home-carousel-slide {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  object-fit: cover;
  object-position: top center;
  transition: opacity 0.45s ease;
}

.home-carousel-slide.active {
  opacity: 1;
}

/* 背景层上加暗色渐变，保证前景文案仍可读 */
.home-carousel::after {
  position: absolute;
  inset: 0;
  z-index: 1;
  content: "";
  background: linear-gradient(
    90deg,
    rgba(5, 10, 16, 0.94) 0%,
    rgba(5, 10, 16, 0.72) 48%,
    rgba(5, 10, 16, 0.28) 100%
  );
}

.home-carousel-dots {
  position: absolute;
  right: 12px;
  bottom: 12px;
  z-index: 3;
  display: flex;
  gap: 7px;
  padding: 8px 10px;
  border-radius: 999px;
  background: rgba(6, 16, 27, 0.72);
  backdrop-filter: blur(6px);
}

.home-carousel-dot {
  width: 8px;
  height: 8px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: rgba(226, 238, 252, 0.35);
  cursor: pointer;
  pointer-events: auto;
  transition: background 0.15s ease, transform 0.15s ease;
}

.home-carousel-dot.active {
  background: #a3e635;
  transform: scale(1.2);
}

.home-carousel-dot:hover,
.home-carousel-dot:focus-visible {
  background: rgba(226, 238, 252, 0.65);
}

.home-carousel-dot.active:hover,
.home-carousel-dot.active:focus-visible {
  background: #a3e635;
}

@media (prefers-reduced-motion: reduce) {
  .home-carousel-slide,
  .home-carousel-dot {
    transition: none;
  }
}

.home-section {
  padding: 96px 0;
}

.capability-section {
  background: var(--vp-c-bg);
}

.workflow-section {
  background: var(--vp-c-bg-alt);
}

.use-case-section {
  background: var(--vp-c-bg);
}

.community-section {
  background: var(--vp-c-bg);
}

.architecture-section {
  background: var(--vp-c-bg-alt);
}

.home-section-head {
  max-width: none;
  margin: 0 auto 56px;
  text-align: center;
}

.home-section-head.left {
  margin: 0 0 24px;
  text-align: left;
}

/* 仅 eyebrow 吃强调样式，副标题由 .home-section-description 接管 */
.home-section-head > p:first-of-type {
  margin: 0 0 10px;
  color: var(--vp-c-brand-1);
  font-size: 0.875rem;
  font-weight: 750;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.home-section-head h2 {
  max-width: none;
  margin: 0;
  color: var(--vp-c-text-1);
  font-size: clamp(1.75rem, 2.85vw, 2.2rem);
  font-weight: 800;
  line-height: 1.16;
  letter-spacing: -0.03em;
}

.home-capability-grid,
.home-use-case-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;
}

.home-use-case-grid {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

.home-community-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 20px;
}

.home-card {
  padding: 27px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 16px;
  background: var(--vp-c-bg);
  box-shadow: 0 16px 44px rgba(15, 23, 42, 0.05);
  transition: transform 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease;
}

.home-community-card {
  display: flex;
  flex-direction: column;
  padding: 22px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 16px;
  color: inherit;
  background: var(--vp-c-bg);
  box-shadow: 0 16px 44px rgba(15, 23, 42, 0.05);
  text-decoration: none;
  transition: transform 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease;
}

.home-card:hover {
  border-color: var(--vp-c-brand-1);
  transform: translateY(-3px);
  box-shadow: 0 24px 60px rgba(15, 23, 42, 0.09);
}

.home-community-card:hover {
  border-color: var(--vp-c-brand-1);
  transform: translateY(-3px);
  box-shadow: 0 24px 60px rgba(15, 23, 42, 0.09);
}

.workflow-section .home-card {
  background: var(--vp-c-bg);
}

.home-card > span {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  margin-bottom: 19px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  background: var(--vp-c-brand-soft);
  font-size: 1.25rem;
}

.home-community-head {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 11px;
}

.home-card h3 {
  margin: 0 0 9px;
  color: var(--vp-c-text-1);
  font-size: 1.125rem;
  white-space: nowrap;
  line-height: 1.35;
}

.home-community-head h3 {
  min-width: 0;
  margin: 0;
  color: var(--vp-c-text-1);
  font-size: 1.0625rem;
  line-height: 1.35;
}

.home-card p {
  margin: 0;
  color: var(--vp-c-text-2);
  font-size: 1rem;
  line-height: 1.65;
}

.home-community-card p {
  margin: 0 0 18px;
  color: var(--vp-c-text-2);
  font-size: 0.9375rem;
  line-height: 1.65;
}

.home-community-icon {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 21px;
  height: 21px;
  font-size: 1.1rem;
  line-height: 1;
}

/* 品牌原色：Discord blurple；GitHub/X 官方为黑白标识，随 light/dark 翻转 */
.home-community-icon.icon-discord {
  color: #5865f2;
}

.home-community-icon.icon-github {
  color: #181717;
}

.home-community-icon.icon-x {
  color: #000000;
}

.home-community-icon.icon-bug {
  color: var(--vp-c-text-2);
}

html.dark .home-community-icon.icon-github {
  color: #f0f6fc;
}

html.dark .home-community-icon.icon-x {
  color: #ffffff;
}

.home-community-link {
  margin-top: auto;
  color: var(--vp-c-brand-1);
  font-size: 0.875rem;
  font-weight: 700;
}

.home-section-description {
  max-width: 46rem;
  margin: 18px auto 0;
  color: var(--vp-c-text-2);
  font-size: 1.0625rem;
  line-height: 1.7;
}

.home-architecture-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 24px;
}

.home-architecture-card {
  display: flex;
  flex-direction: column;
  padding: 32px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 18px;
  background: var(--vp-c-bg);
  box-shadow: 0 20px 60px rgba(15, 23, 42, 0.05);
}

.home-architecture-card.wireguard {
  border-color: color-mix(in srgb, var(--vp-c-brand-1) 45%, transparent);
  background: linear-gradient(180deg, var(--vp-c-brand-soft), var(--vp-c-bg) 70%);
}

.home-architecture-head {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  margin-bottom: 22px;
}

.home-architecture-head span {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  border-radius: 13px;
  background: var(--vp-c-brand-soft);
  font-size: 1.35rem;
}

.home-architecture-head p {
  margin: 0 0 4px;
  color: var(--vp-c-brand-1);
  font-size: 0.8125rem;
  font-weight: 750;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.home-architecture-head h3 {
  margin: 0;
  color: var(--vp-c-text-1);
  font-size: 1.35rem;
  line-height: 1.25;
}

.home-architecture-card > p {
  margin: 0 0 22px;
  color: var(--vp-c-text-2);
  font-size: 1rem;
  line-height: 1.7;
}

.home-architecture-card ul {
  display: grid;
  gap: 11px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.home-architecture-card li {
  position: relative;
  padding-left: 23px;
  color: var(--vp-c-text-1);
  font-size: 0.9375rem;
  line-height: 1.6;
}

.home-architecture-card li::before {
  position: absolute;
  top: 0.55em;
  left: 0;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--vp-c-brand-1);
  content: "";
}

.home-architecture-link {
  margin-top: auto;
  padding-top: 26px;
  color: var(--vp-c-brand-1);
  font-size: 0.9375rem;
  font-weight: 700;
  text-decoration: none;
}

.home-architecture-link:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}

.home-workflow-grid {
  display: grid;
  grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
  gap: 52px;
  align-items: center;
}

.home-workflow-lede {
  max-width: 34rem;
  margin: 0 0 36px;
  color: var(--vp-c-text-2);
  font-size: 1.125rem;
  line-height: 1.7;
}

.home-steps {
  margin: 0;
  padding: 0;
  list-style: none;
}

.home-steps li {
  display: flex;
  gap: 18px;
  padding: 22px 0;
  border-top: 1px solid var(--vp-c-divider);
}

.home-steps span {
  color: var(--vp-c-brand-1);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 0.875rem;
  font-weight: 750;
}

.home-steps h3 {
  margin: 0 0 6px;
  color: var(--vp-c-text-1);
  font-size: 1.0625rem;
  white-space: nowrap;
}

.home-steps p {
  margin: 0;
  color: var(--vp-c-text-2);
  font-size: 0.9375rem;
  line-height: 1.6;
}

.home-terminal {
  color: #d8e9ff;
  background: rgba(6, 15, 26, 0.96);
}

.home-terminal pre {
  margin: 0;
  padding: 26px;
  overflow-x: auto;
  font-size: 0.9rem;
  line-height: 1.85;
}

.home-terminal code {
  display: block;
  color: rgba(216, 233, 255, 0.72);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  white-space: pre;
}

.home-terminal .command {
  color: #b8f23d;
}

.home-cta {
  padding: 96px 0;
  color: #eaf4ff;
  background:
    radial-gradient(circle at 85% 20%, rgba(132, 204, 22, 0.2), transparent 28rem),
    linear-gradient(135deg, #061324, #0b2237);
}

.home-cta-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 36px;
}

.home-cta h2 {
  max-width: none;
  margin: 0 0 10px;
  font-size: clamp(1.8rem, 2.85vw, 2.25rem);
  line-height: 1.12;
  letter-spacing: -0.03em;
}

.home-cta p {
  max-width: 38rem;
  margin: 0;
  color: rgba(226, 238, 252, 0.72);
  font-size: 1.0625rem;
  line-height: 1.7;
}

@media (min-width: 1100px) {
  /* h1 越栏单行：宽度放开到内容自然结束（不撞右栏图片列），靠 z-index 与
     下移的截图互不遮挡；其他语言更短同样安全，更窄视口自然换行 */
  .home-hero-grid {
    align-items: stretch;
  }

  /* 左栏填满行高：标题/文案/按钮靠顶，chips 吸底，底部与截图对齐 */
  .home-hero-copy {
    display: flex;
    flex-direction: column;
  }

  .home-hero-chips {
    margin-top: auto;
    padding-top: 38px;
  }

  .home-hero h1 {
    position: relative;
    z-index: 2;
    width: max-content;
    max-width: none;
    white-space: nowrap;
  }

}

@media (min-width: 768px) {
  /* hero 标题随语言长度自适应换行，不参与 nowrap，避免溢出遮挡产品图 */
  .home-section-head h2,
  .home-cta h2 {
    white-space: nowrap;
  }
}

@media (max-width: 1100px) {
  .home-community-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .home-use-case-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 900px) {
  .home-cta-inner {
    display: grid;
  }

  .home-hero {
    padding: 62px 0 86px;
  }

  .home-hero-grid,
  .home-workflow-grid,
  .home-cta-inner {
    grid-template-columns: 1fr;
  }

  .home-hero-grid {
    gap: 46px;
  }

  .home-capability-grid {
    grid-template-columns: 1fr;
  }

  .home-architecture-grid {
    grid-template-columns: 1fr;
  }

  .home-community-grid {
    grid-template-columns: 1fr;
  }

  .home-section {
    padding: 72px 0;
  }

  .home-cta-inner {
    align-items: flex-start;
  }

  .home-cta .home-actions {
    width: 100%;
  }
}

@media (max-width: 640px) {
  .home-container {
    padding: 0 18px;
  }

  .home-actions {
    align-items: stretch;
    flex-direction: column;
  }

  .home-button {
    width: 100%;
  }

  .home-download-split {
    width: 100%;
  }

  .home-download-split .home-download-main {
    flex: 1;
  }

  .home-download-menu {
    width: 100%;
    min-width: 0;
  }

  .home-use-case-grid {
    grid-template-columns: 1fr;
  }

  .home-carousel-dots {
    right: 10px;
    bottom: 12px;
    gap: 6px;
    padding: 7px 9px;
  }
}
</style>
