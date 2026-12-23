<template>
  <div class="download-wrapper">
    <div class="loading-state" v-if="loading">
      <div class="skeleton skeleton-meta"></div>
      <div class="skeleton skeleton-hero"></div>
      <div class="skeleton-grid">
        <div class="skeleton skeleton-card" v-for="n in 3" :key="n"></div>
      </div>
      <p class="loading-text">{{ t.loading }}</p>
    </div>

    <div class="error-state" v-else-if="error">
      <p>{{ t.error }}</p>
      <a :href="releasesUrl" target="_blank" class="fallback-link">{{ t.fallbackLink }}</a>
    </div>

    <div class="release-content" v-else-if="latestRelease">
      <div class="release-meta">
        <span class="version-chip">{{ latestRelease.tag_name }}</span>
        <p class="release-date">{{ t.releasedAt }} {{ formatDate(latestRelease.published_at) }}</p>
      </div>

      <div class="downloads-grid" :class="{ 'has-featured': hasFeaturedPlatform }">
        <section
          v-for="platform in platformGroups"
          :key="platform.key"
          class="platform-card"
          :class="{ 'is-best-platform': platform.isClient }"
        >
          <div v-if="platform.lead" class="featured-bar">
            <div class="featured-ident">
              <span class="platform-icon" :class="'icon-' + platform.key" v-html="platformIcons[platform.key]"></span>
              <div class="platform-title">
                <h3>{{ platform.name }}</h3>
                <p class="platform-sub">{{ formatFileCount(platform.assets.length) }}</p>
              </div>
              <span class="platform-chip">{{ t.yourDevice }}</span>
            </div>
            <div class="featured-asset" :title="platform.lead.name">
              <p class="lead-eyebrow">{{ t.recommendedFor }}</p>
              <p class="lead-title">
                {{ getArchLabel(platform.lead) }} · {{ getPackageTypeLabel(platform.lead) }}
                <span class="lead-size">{{ formatSize(platform.lead.size) }} · {{ getTimeAgo(platform.lead.updated_at) }}</span>
              </p>
            </div>
            <a :href="platform.lead.browser_download_url" class="lead-btn" :aria-label="bestMatchLabel" download>
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M12 3v12" />
                <path d="m7 10 5 5 5-5" />
                <path d="M5 21h16" />
              </svg>
              <span>{{ t.download }}</span>
            </a>
          </div>
          <header v-else class="platform-head">
            <span class="platform-icon" :class="'icon-' + platform.key" v-html="platformIcons[platform.key]"></span>
            <div class="platform-title">
              <h3>{{ platform.name }}</h3>
              <p class="platform-sub">{{ formatFileCount(platform.assets.length) }}</p>
            </div>
          </header>
          <div v-if="platform.lead && platform.list.length" class="download-chips">
            <span class="chips-label">{{ t.otherBuilds }}</span>
            <a
              v-for="asset in platform.list"
              :key="asset.id"
              :href="asset.browser_download_url"
              class="download-chip"
              :title="asset.name"
              download
            >
              <span class="chip-arch">{{ getArchLabel(asset) }}</span>
              <span class="chip-meta">{{ getPackageTypeLabel(asset) }} · {{ formatSize(asset.size) }}</span>
              <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M12 3v12" />
                <path d="m7 10 5 5 5-5" />
                <path d="M5 21h16" />
              </svg>
            </a>
          </div>
          <div class="download-list" v-else-if="platform.list.length">
            <div
              class="download-item"
              v-for="asset in platform.list"
              :key="asset.id"
              :title="asset.name"
            >
              <UiTag class="asset-type">{{ getPackageTypeLabel(asset) }}</UiTag>
              <div class="asset-info">
                <div class="asset-name">{{ getArchLabel(asset) }}</div>
                <div class="asset-meta">
                  <span class="asset-size">{{ formatSize(asset.size) }}</span>
                  <span class="asset-time">{{ getTimeAgo(asset.updated_at) }}</span>
                </div>
              </div>
              <a :href="asset.browser_download_url" class="download-btn" download>
                <span class="btn-label">{{ t.download }}</span>
                <svg class="btn-arrow" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M12 3v12" />
                  <path d="m7 10 5 5 5-5" />
                  <path d="M5 21h16" />
                </svg>
              </a>
            </div>
          </div>
        </section>
      </div>

      <section class="extra-card">
        <details>
          <summary>
            <span>{{ t.viewChecksum }}</span>
            <span class="extra-chevron" aria-hidden="true"></span>
          </summary>
          <div class="checksum-list">
            <div class="checksum-item" v-for="asset in validAssets" :key="'sha-' + asset.id">
              <code>{{ asset.name }}: {{ asset.digest || 'N/A' }}</code>
            </div>
          </div>
        </details>
      </section>

      <section class="extra-card">
        <details open>
          <summary>
            <span>{{ t.viewReleaseNotes }}</span>
            <span class="extra-chevron" aria-hidden="true"></span>
          </summary>
          <div class="release-notes" v-if="latestRelease.renderedBody" v-html="latestRelease.renderedBody"></div>
        </details>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useData } from 'vitepress'
import UiTag from './UiTag.vue'
import { getClientSystem, isReleaseMetaAsset, parseAsset, pickBestAsset, refineClientArch } from '../utils/release'

const { lang } = useData()
const latestRelease = ref(null)
const loading = ref(true)
const error = ref(null)
const releasesUrl = 'https://github.com/tunnel6/yat/releases'
let markdownRendererPromise

// 多语言配置
const translations = {
  zh: {
    loading: '正在获取最新版本信息...',
    error: '无法获取版本信息，请直接访问 GitHub Releases',
    fallbackLink: '直接访问 GitHub Releases →',
    latestVersion: '最新版本:',
    releasedAt: '发布于',
    download: '下载',
    viewChecksum: "查看 SHA256 校验和",
    viewReleaseNotes: '查看发布说明',
    bestMatch: '最佳匹配',
    recommendedFor: '为你的设备推荐',
    yourDevice: '你的设备',
    allArchs: '全架构',
    otherBuilds: '其他构建',
    files: '{n} 个文件',
    minutesAgo: '分钟前',
    hoursAgo: '小时前',
    daysAgo: '天前',
    justNow: '刚刚'
  },
  en: {
    loading: 'Fetching latest version...',
    error: 'Failed to fetch version info. Please visit GitHub Releases directly.',
    fallbackLink: 'Visit GitHub Releases →',
    latestVersion: 'Latest Version:',
    releasedAt: 'Released',
    download: 'Download',
    viewChecksum: 'View SHA256 Checksums',
    viewReleaseNotes: 'View Release Notes',
    bestMatch: 'Best match',
    recommendedFor: 'Recommended for your device',
    yourDevice: 'Your device',
    allArchs: 'All archs',
    otherBuilds: 'Other builds',
    files: '{n} files',
    minutesAgo: 'mins ago',
    hoursAgo: 'hours ago',
    daysAgo: 'days ago',
    justNow: 'just now'
  },
  'zh-TW': {
    loading: '正在取得最新版本資訊…',
    error: '無法取得版本資訊，請直接前往 GitHub Releases',
    fallbackLink: '直接前往 GitHub Releases →',
    latestVersion: '最新版本:',
    releasedAt: '發布於',
    download: '下載',
    viewChecksum: '查看 SHA256 校驗和',
    viewReleaseNotes: '查看發布說明',
    bestMatch: '最佳配對',
    recommendedFor: '為你的裝置推薦',
    yourDevice: '你的裝置',
    allArchs: '全架構',
    otherBuilds: '其他建置',
    files: '{n} 個檔案',
    minutesAgo: '分鐘前',
    hoursAgo: '小時前',
    daysAgo: '天前',
    justNow: '剛剛'
  },
  es: {
    loading: 'Obteniendo la última versión…',
    error: 'No se pudo obtener la información de la versión. Visita GitHub Releases directamente.',
    fallbackLink: 'Ir a GitHub Releases →',
    latestVersion: 'Última versión:',
    releasedAt: 'Publicado',
    download: 'Descargar',
    viewChecksum: 'Ver sumas SHA256',
    viewReleaseNotes: 'Ver notas de versión',
    bestMatch: 'Mejor opción',
    recommendedFor: 'Recomendado para tu dispositivo',
    yourDevice: 'Tu dispositivo',
    allArchs: 'Todas las arquitecturas',
    otherBuilds: 'Otras compilaciones',
    files: '{n} archivos',
    minutesAgo: 'min',
    hoursAgo: 'h',
    daysAgo: 'd',
    justNow: 'ahora mismo'
  },
  ja: {
    loading: '最新バージョンを取得しています…',
    error: 'バージョン情報を取得できませんでした。GitHub Releases へ直接アクセスしてください。',
    fallbackLink: 'GitHub Releases へ移動 →',
    latestVersion: '最新バージョン:',
    releasedAt: 'リリース日',
    download: 'ダウンロード',
    viewChecksum: 'SHA256 チェックサムを見る',
    viewReleaseNotes: 'リリースノートを見る',
    bestMatch: '最適',
    recommendedFor: 'お使いのデバイスにおすすめ',
    yourDevice: 'このデバイス',
    allArchs: '全アーキテクチャ',
    otherBuilds: 'その他のビルド',
    files: '{n} ファイル',
    minutesAgo: '分前',
    hoursAgo: '時間前',
    daysAgo: '日前',
    justNow: 'たった今'
  }
}

// 获取当前语言的翻译
const t = computed(() => {
  const currentLang = lang.value === 'zh-CN' || lang.value === 'zh' ? 'zh' : lang.value
  return translations[currentLang] ?? translations.en
})

const formatFileCount = (count) => t.value.files.replace('{n}', String(count))

// 平台展示元信息与品牌图标（静态内联 SVG，避免额外静态资源请求）
const platforms = [
  { key: 'win', name: 'Windows' },
  { key: 'mac', name: 'macOS' },
  { key: 'linux', name: 'Linux' }
]

const platformIcons = {
  win: '<svg viewBox="-0.5 0 257 257" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid"><path d="M0,36.3573818 L104.619084,22.1093454 L104.664817,123.02292 L0.0955693151,123.618411 L0,36.3573818 Z M104.569248,134.650129 L104.650452,235.651651 L0.0812046021,221.274919 L0.0753414539,133.972642 L104.569248,134.650129 Z M117.25153,20.2454506 L255.967753,6.21724894e-15 L255.967753,121.739477 L117.25153,122.840723 L117.25153,20.2454506 Z M256,135.599959 L255.96746,256.791232 L117.251237,237.213007 L117.056874,135.373055 L256,135.599959 Z" fill="#00ADEF" /></svg>',
  mac: '<svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg"><path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/></svg>',
  linux: '<svg viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg" fill="none"><path fill="#202020" d="M13.338 12.033c-.1-.112-.146-.319-.197-.54-.05-.22-.107-.457-.288-.61v-.001a.756.756 0 00-.223-.134c.252-.745.153-1.487-.1-2.157-.312-.823-.855-1.54-1.27-2.03-.464-.586-.918-1.142-.91-1.963.014-1.254.138-3.579-2.068-3.582-.09 0-.183.004-.28.012-2.466.198-1.812 2.803-1.849 3.675-.045.638-.174 1.14-.613 1.764-.515.613-1.24 1.604-1.584 2.637-.162.487-.24.984-.168 1.454-.023.02-.044.041-.064.063-.151.161-.263.357-.388.489-.116.116-.282.16-.464.225-.183.066-.383.162-.504.395v.001a.702.702 0 00-.077.339c0 .108.016.217.032.322.034.22.068.427.023.567-.144.395-.163.667-.061.865.102.199.31.286.547.335.473.1 1.114.075 1.619.342l.043-.082-.043.082c.54.283 1.089.383 1.526.284a.99.99 0 00.706-.552c.342-.002.717-.146 1.318-.18.408-.032.918.145 1.503.113a.806.806 0 00.068.183l.001.001c.227.455.65.662 1.1.627.45-.036.928-.301 1.315-.762l-.07-.06.07.06c.37-.448.982-.633 1.388-.878.203-.123.368-.276.38-.499.013-.222-.118-.471-.418-.805z"/><path fill="#F8BF11" d="M13.571 12.828c-.007.137-.107.24-.29.35-.368.222-1.019.414-1.434.918-.362.43-.802.665-1.19.696-.387.03-.721-.13-.919-.526v-.002c-.123-.233-.072-.6.031-.987s.251-.785.271-1.108v-.001c.02-.415.044-.776.114-1.055.07-.28.179-.468.373-.575a.876.876 0 01.027-.014c.022.359.2.725.514.804.343.09.838-.204 1.047-.445l.122-.004c.184-.005.337.006.495.143v.001c.121.102.179.296.229.512.05.217.09.453.239.621.287.32.38.534.371.672zM6.592 13.843v.003c-.034.435-.28.672-.656.758-.377.086-.888 0-1.398-.266-.565-.3-1.237-.27-1.667-.36-.216-.045-.357-.113-.421-.238-.064-.126-.066-.345.071-.72v-.001l.001-.002c.068-.209.018-.438-.015-.653-.033-.214-.049-.41.024-.546l.001-.001c.094-.181.232-.246.403-.307.17-.062.373-.11.533-.27l.001-.001h.001c.148-.157.26-.353.39-.492.11-.117.22-.195.385-.196h.005a.61.61 0 01.093.008c.22.033.411.187.596.437l.533.971v.001c.142.296.441.622.695.954.254.333.45.666.425.921z"/><path fill="#D6A312" d="M9.25 4.788c-.043-.084-.13-.164-.28-.225-.31-.133-.444-.142-.617-.254-.28-.181-.513-.244-.706-.244a.834.834 0 00-.272.047c-.236.08-.392.25-.49.342-.02.019-.044.035-.104.08-.06.043-.15.11-.28.208-.117.086-.154.2-.114.332.04.132.167.285.4.417h.001c.145.085.244.2.358.291a.801.801 0 00.189.117c.072.031.156.052.26.058.248.015.43-.06.59-.151.16-.092.296-.204.452-.255h.001c.32-.1.548-.301.62-.493a.324.324 0 00-.008-.27z"/><path fill="#202020" d="M8.438 5.26c-.255.133-.552.294-.869.294-.316 0-.566-.146-.745-.289-.09-.07-.163-.142-.218-.193-.096-.075-.084-.181-.045-.178.066.008.076.095.117.134.056.052.126.12.211.187.17.135.397.266.68.266.284 0 .614-.166.816-.28.115-.064.26-.179.379-.266.09-.067.087-.147.162-.138.075.009.02.089-.085.18-.105.092-.27.214-.403.283z"/><path fill="#ffffff" d="M12.337 10.694a1.724 1.724 0 00-.104 0h-.01c.088-.277-.106-.48-.621-.713-.534-.235-.96-.212-1.032.265-.005.025-.009.05-.011.076a.801.801 0 00-.12.054c-.252.137-.389.386-.465.692-.076.305-.098.674-.119 1.09-.013.208-.099.49-.186.79-.875.624-2.09.894-3.122.19-.07-.11-.15-.22-.233-.328a13.85 13.85 0 00-.16-.205.65.65 0 00.268-.05.34.34 0 00.186-.192c.063-.17 0-.408-.202-.68-.201-.273-.542-.58-1.043-.888-.368-.23-.574-.51-.67-.814-.097-.305-.084-.635-.01-.96.143-.625.51-1.233.743-1.614.063-.046.023.086-.236.567-.232.44-.667 1.455-.072 2.248.016-.564.15-1.14.377-1.677.329-.747 1.018-2.041 1.072-3.073.029.02.125.086.169.11.126.075.221.184.344.283a.85.85 0 00.575.2c.24 0 .427-.079.582-.168.17-.096.304-.204.433-.245.27-.085.486-.235.608-.41.21.83.7 2.027 1.014 2.611.167.31.5.969.643 1.762.091-.002.191.01.299.038.375-.973-.319-2.022-.636-2.314-.128-.124-.135-.18-.07-.177.343.304.795.917.96 1.608.075.315.09.646.01.973.04.017.08.034.12.054.603.293.826.548.719.897z"/><path fill="#E6E6E6" d="M8.04 8.062c-.556.002-1.099.251-1.558.716-.46.464-.814 1.122-1.018 1.888l.061.038v.004c.47.298.805.598 1.012.878.219.296.316.584.223.834a.513.513 0 01-.27.283l-.041.015c.074.097.146.197.213.3.944.628 2.042.396 2.867-.172.08-.278.153-.536.163-.698.021-.415.042-.792.124-1.12.082-.33.242-.63.544-.795.017-.01.034-.015.051-.023a.756.756 0 01.022-.094c-.242-.622-.591-1.14-1.01-1.5-.42-.36-.897-.551-1.382-.554zm2.37 2.155l-.002.005v-.002l.001-.004z"/><path fill="#ffffff" d="M9.278 3.833a1.05 1.05 0 01-.215.656 4.119 4.119 0 00-.218-.09l-.127-.045c.029-.035.085-.075.107-.127a.669.669 0 00.05-.243l.001-.01a.673.673 0 00-.035-.236.434.434 0 00-.108-.184.223.223 0 00-.156-.07H8.57a.228.228 0 00-.151.06.434.434 0 00-.122.175.676.676 0 00-.05.243v.01a.718.718 0 00.009.14 1.773 1.773 0 00-.354-.12 1.196 1.196 0 01-.01-.133v-.013a1.035 1.035 0 01.088-.447.793.793 0 01.25-.328.554.554 0 01.346-.123h.006c.125 0 .232.036.342.116a.78.78 0 01.257.324c.063.138.094.273.097.433l.001.012zM7.388 3.997a1.05 1.05 0 00-.277.125.623.623 0 00.002-.15v-.008a.651.651 0 00-.048-.192.37.37 0 00-.096-.141.158.158 0 00-.119-.045c-.042.004-.077.024-.11.065a.372.372 0 00-.07.156.626.626 0 00-.013.205v.008a.634.634 0 00.048.193.367.367 0 00.116.156l-.102.08-.078.056a.706.706 0 01-.16-.24c-.053-.12-.082-.24-.09-.381v-.001a1.071 1.071 0 01.045-.39.668.668 0 01.167-.292.359.359 0 01.264-.118c.084 0 .158.028.235.09a.68.68 0 01.199.271c.053.12.08.24.089.382v.001c.003.06.003.115-.002.17z"/><path fill="#202020" d="M7.806 4.335c.01.034.065.029.097.045.027.014.05.045.08.046.03.001.076-.01.08-.04.005-.038-.052-.063-.088-.077-.047-.019-.107-.028-.151-.003-.01.005-.021.018-.018.03zM7.484 4.335c-.01.034-.065.029-.096.045-.028.014-.05.045-.081.046-.03.001-.076-.01-.08-.04-.005-.038.052-.063.088-.077.047-.019.108-.028.152-.003.01.005.02.018.017.03z"/></svg>'
}

const fetchLatestRelease = async () => {
  try {
    loading.value = true
    error.value = null
    // 走同源 nginx 代理（缓存 1 天），避免直连 api.github.com 触发匿名限流
    const response = await fetch('/github/releases/latest', {
      headers: {
        Accept: 'application/vnd.github.full+json'
      }
    })
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`)
    const data = await response.json()
    const cleanedReleaseNotes = cleanReleaseNotes(data.body || '')
    const renderedBody = data.body_html || await renderReleaseNotes(cleanedReleaseNotes)

    data.assets = data.assets.map(asset => ({
      ...asset,
      sha256: extractSha256(asset.name, data.body)
    }))
    latestRelease.value = {
      ...data,
      renderedBody
    }
  } catch (err) {
    console.error('Failed to fetch release:', err)
    error.value = t.value.error
  } finally {
    loading.value = false
  }
}

const extractSha256 = (filename, body) => {
  if (!body) return null
  const lines = body.split('\n')
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes(filename) && i + 1 < lines.length) {
      const shaLine = lines[i + 1]
      const match = shaLine.match(/sha256:([a-f0-9]{64})/i)
      if (match) return match[1]
    }
  }
  return null
}

const isBestAsset = (asset) => asset.id === bestMatchAsset.value?.id

const getAssetsByPlatform = (platform) => {
  if (!latestRelease.value) return []
  const assets = latestRelease.value.assets
    .filter(asset => {
      if (isReleaseMetaAsset(asset)) return false
      const info = parseAsset(asset)
      return info.platform === platform && info.packageType
    })

  return bestMatchAsset.value
    ? assets.sort((a, b) => Number(isBestAsset(b)) - Number(isBestAsset(a)))
    : assets
}

const platformGroups = computed(() => {
  const groups = platforms.map((platform) => {
    const assets = getAssetsByPlatform(platform.key)
    const lead = assets.find(isBestAsset) || null
    return {
      ...platform,
      assets,
      lead,
      list: lead ? assets.filter((asset) => asset !== lead) : assets,
      isClient: Boolean(lead)
    }
  })
  // 命中设备的平台卡排到首位，作为 Bento 主卡横跨整行
  return groups.sort((a, b) => Number(b.isClient) - Number(a.isClient))
})

const hasFeaturedPlatform = computed(() => platformGroups.value.some((platform) => platform.isClient))

const clientSystem = ref(getClientSystem())

const detectClientSystem = async () => {
  clientSystem.value = await refineClientArch(getClientSystem())
}

const bestMatchAsset = computed(() => pickBestAsset(latestRelease.value?.assets, clientSystem.value))

const validAssets = computed(() => {
  if (!latestRelease.value) return []
  return latestRelease.value.assets.filter(asset => {
    const name = asset.name.toLowerCase()
    return !name.includes('.blockmap') && !name.endsWith('.yml') && !name.endsWith('.yaml') && !name.endsWith('.zsync')
  })
})

const formatLabelParts = (parts) => parts.filter(Boolean).join(' · ')

const getOsLabel = (asset) => {
  const labels = { win: 'Windows', mac: 'macOS', linux: 'Linux' }
  return labels[parseAsset(asset).platform] || ''
}

const getArchLabel = (asset) => {
  const arch = parseAsset(asset).arch
  const labels = { arm64: 'ARM64', x64: 'x64', x86: 'x86' }
  return labels[arch] ?? t.value.allArchs
}

const getPackageTypeLabel = (asset) => {
  const labels = {
    appimage: 'AppImage',
    deb: 'deb',
    dmg: 'dmg',
    pkg: 'pkg',
    exe: 'exe',
    msi: 'msi',
    msix: 'msix',
    snap: 'snap',
    zip: 'zip'
  }
  return labels[parseAsset(asset).packageType] || ''
}

const getFullAssetLabel = (asset) => formatLabelParts([getOsLabel(asset), getArchLabel(asset), getPackageTypeLabel(asset)]) || asset.name

const bestMatchLabel = computed(() => bestMatchAsset.value ? getFullAssetLabel(bestMatchAsset.value) : t.value.download)

const formatSize = (bytes) => {
  if (!bytes) return 'Unknown'
  const mb = bytes / (1024 * 1024)
  return mb >= 1024 ? `${(mb / 1024).toFixed(2)} GB` : `${mb.toFixed(1)} MB`
}

const formatDate = (dateString) => {
  const date = new Date(dateString)
  return date.toLocaleDateString(lang.value, { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}

const getTimeAgo = (dateString) => {
  const date = new Date(dateString)
  const now = new Date()
  const diffMs = now - date
  const diffMins = Math.floor(diffMs / 60000)
  if (diffMins < 1) return t.value.justNow
  if (diffMins < 60) return `${diffMins} ${t.value.minutesAgo}`
  const diffHours = Math.floor(diffMins / 60)
  if (diffHours < 24) return `${diffHours} ${t.value.hoursAgo}`
  const diffDays = Math.floor(diffHours / 24)
  return `${diffDays} ${t.value.daysAgo}`
}

const cleanReleaseNotes = (body) => body
    .split('\n')
    .filter(line => !line.includes('sha256:') && !line.match(/\d+\.\d+ (MB|GB)/) && !line.includes('minutes ago') && !line.includes('hours ago'))
    .join('\n')

const fallbackMarkdownToHtml = (markdown) => markdown
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/\n/g, '<br>')

const renderReleaseNotes = async (markdown) => {
  if (!markdown.trim()) return ''
  try {
    if (!markdownRendererPromise) {
      markdownRendererPromise = import('vitepress').then(({ createMarkdownRenderer }) => createMarkdownRenderer(process.cwd()))
    }

    const md = await markdownRendererPromise
    return md.render(markdown)
  } catch {
    return fallbackMarkdownToHtml(markdown)
  }
}

onMounted(async () => {
  await detectClientSystem()
  await fetchLatestRelease()
})
</script>

<style scoped>
.download-wrapper {
  position: relative;
  width: 100%;
  /* 与页面正文共用同一版心变量；组件不再单独收宽，避免与标题、安装指南错位 */
  max-width: var(--download-content-width, 1120px);
  margin: 0 auto;
  padding: 8px 0 24px;
}

/* ---- loading skeleton / error ---- */
.skeleton {
  position: relative;
  overflow: hidden;
  border: 1px solid var(--vp-c-divider);
  border-radius: 20px;
  background: var(--vp-c-bg-soft);
}

.skeleton::after {
  position: absolute;
  inset: 0;
  content: "";
  background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--vp-c-bg) 65%, transparent), transparent);
  transform: translateX(-100%);
  animation: shimmer 1.4s ease infinite;
}

@keyframes shimmer {
  100% { transform: translateX(100%); }
}

@keyframes fade-up {
  from { opacity: 0; transform: translateY(8px); }
}

.skeleton-meta { width: 210px; height: 30px; margin-bottom: 20px; border-radius: 999px; }
.skeleton-hero { height: 116px; margin-bottom: 36px; }
.skeleton-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; }
.skeleton-card { height: 240px; }

.loading-text {
  margin: 18px 0 0;
  color: var(--vp-c-text-3);
  font-size: 0.9rem;
  text-align: center;
}

.error-state {
  max-width: 540px;
  margin: 48px auto;
  padding: 40px 28px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 20px;
  background: var(--vp-c-bg-soft);
  text-align: center;
}

.fallback-link {
  display: inline-flex;
  margin-top: 8px;
  padding: 10px 20px;
  border-radius: 10px;
  background: var(--vp-c-brand);
  color: #fff;
  font-weight: 650;
}

.fallback-link:hover {
  background: var(--vp-c-brand-dark);
  color: #fff;
  text-decoration: none;
}

/* ---- release meta ---- */
.release-content { animation: fade-up 0.4s ease; }

.release-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
}

.version-chip {
  padding: 5px 14px;
  border: 1px solid color-mix(in srgb, var(--vp-c-brand) 26%, transparent);
  border-radius: 999px;
  background: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
  font-size: 0.875rem;
  font-weight: 700;
}

.release-date {
  margin: 0;
  color: var(--vp-c-text-3);
  font-size: 0.875rem;
}

/* ---- featured bar（Bento 主卡：标题与推荐资产合并为单行紧凑条） ---- */
.featured-bar {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 10px 16px;
  padding: 10px 18px;
  border-bottom: 1px solid var(--vp-c-divider);
  background: linear-gradient(90deg, color-mix(in srgb, var(--vp-c-brand-soft) 65%, transparent), color-mix(in srgb, var(--vp-c-brand-soft) 20%, transparent));
}

.featured-ident {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.featured-ident .platform-chip {
  margin-left: 2px;
}

.featured-asset {
  min-width: 0;
  padding-left: 16px;
  border-left: 1px dashed color-mix(in srgb, var(--vp-c-brand) 30%, var(--vp-c-divider));
}

.lead-eyebrow {
  margin: 0 0 1px;
  color: var(--vp-c-brand-1);
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.lead-title {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 2px 8px;
  margin: 0;
  color: var(--vp-c-text-1);
  font-size: 0.98rem;
  font-weight: 750;
  letter-spacing: -0.01em;
  line-height: 1.3;
}

.lead-size {
  color: var(--vp-c-text-3);
  font-size: 0.76rem;
  font-weight: 500;
}

.lead-btn {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 9px 18px;
  border-radius: 10px;
  background: var(--vp-c-brand);
  color: #fff;
  font-size: 0.88rem;
  font-weight: 700;
  white-space: nowrap;
  box-shadow: 0 8px 18px color-mix(in srgb, var(--vp-c-brand) 24%, transparent);
  transition: background 0.2s ease, transform 0.2s ease, box-shadow 0.2s ease;
}

.lead-btn:hover {
  background: var(--vp-c-brand-dark);
  color: #fff;
  text-decoration: none;
  transform: translateY(-1px);
  box-shadow: 0 12px 24px color-mix(in srgb, var(--vp-c-brand) 30%, transparent);
}

.platform-icon :deep(svg) { width: 18px; height: 18px; display: block; }

.icon-mac { color: var(--vp-c-text-1); }

/* Tux 自带深色部件，固定浅色底板保证 dark mode 下可辨识 */
.platform-icon.icon-linux {
  border-color: rgba(15, 23, 42, 0.1);
  background: #f3f6fa;
}

/* ---- platform cards ---- */
.downloads-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 310px), 1fr));
  gap: 14px;
  align-items: stretch;
  margin-bottom: 14px;
}

/* 命中设备时：主卡通栏，其余两卡并排成 Bento 网格 */
.downloads-grid.has-featured {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.downloads-grid.has-featured .platform-card.is-best-platform {
  grid-column: 1 / -1;
}

.platform-card {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--vp-c-divider);
  border-radius: 16px;
  background: var(--vp-c-bg);
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
  transition: border-color 0.2s ease, transform 0.2s ease, box-shadow 0.2s ease;
}

.platform-card:hover {
  border-color: color-mix(in srgb, var(--vp-c-brand) 45%, var(--vp-c-divider));
  transform: translateY(-2px);
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.09);
}

.platform-card.is-best-platform {
  border-color: color-mix(in srgb, var(--vp-c-brand) 55%, var(--vp-c-divider));
  box-shadow: 0 14px 36px color-mix(in srgb, var(--vp-c-brand) 12%, transparent);
}

.platform-head {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 11px 18px;
  border-bottom: 1px solid var(--vp-c-divider);
  background: linear-gradient(180deg, color-mix(in srgb, var(--vp-c-brand-soft) 26%, transparent), transparent);
}

.platform-card.is-best-platform .platform-head {
  background: linear-gradient(180deg, color-mix(in srgb, var(--vp-c-brand-soft) 65%, transparent), transparent);
}

.platform-icon {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 10px;
  background: var(--vp-c-bg-soft);
}

.platform-title { min-width: 0; }

.platform-title h3 {
  margin: 0;
  color: var(--vp-c-text-1);
  font-size: 0.98rem;
  font-weight: 750;
  letter-spacing: -0.01em;
  line-height: 1.3;
}

.platform-sub {
  margin: 1px 0 0;
  color: var(--vp-c-text-3);
  font-size: 0.74rem;
  line-height: 1.4;
}

.platform-chip {
  display: inline-flex;
  flex: none;
  align-items: center;
  padding: 4px 10px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--vp-c-brand) 15%, transparent);
  color: var(--vp-c-brand-1);
  font-size: 0.72rem;
  font-weight: 700;
  line-height: 1;
  white-space: nowrap;
}

.platform-head .platform-chip { margin-left: auto; }

/* ---- 主卡内其余构建：胶囊 chip，避免通栏行的空白 ---- */
.download-chips {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 10px 18px 12px;
}

.chips-label {
  margin-right: 2px;
  color: var(--vp-c-text-3);
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.download-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px;
  border: 1px solid color-mix(in srgb, var(--vp-c-brand) 28%, var(--vp-c-divider));
  border-radius: 999px;
  background: var(--vp-c-bg);
  color: var(--vp-c-text-2);
  font-size: 0.8rem;
  white-space: nowrap;
  transition: border-color 0.18s ease, background 0.18s ease, color 0.18s ease;
}

.download-chip:hover {
  border-color: var(--vp-c-brand);
  background: color-mix(in srgb, var(--vp-c-brand-soft) 55%, var(--vp-c-bg));
  color: var(--vp-c-brand-1);
  text-decoration: none;
}

.chip-arch {
  color: var(--vp-c-text-1);
  font-weight: 650;
}

.download-chip:hover .chip-arch {
  color: var(--vp-c-brand-1);
}

.chip-meta {
  color: var(--vp-c-text-3);
  font-size: 0.74rem;
}

.download-chip svg {
  flex: none;
  color: var(--vp-c-text-3);
}

.download-chip:hover svg {
  color: var(--vp-c-brand-1);
}

.download-list {
  display: flex;
  flex: 1;
  flex-direction: column;
}

.download-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 7px 18px;
  transition: background 0.15s ease;
}

.download-item + .download-item {
  border-top: 1px solid color-mix(in srgb, var(--vp-c-divider) 65%, transparent);
}

.download-item:hover {
  background: color-mix(in srgb, var(--vp-c-brand-soft) 30%, transparent);
}

/* 行内格式标签：视觉由 UiTag（Tag 组件）提供；固定列宽 + 居中，保证后续 asset-name 左对齐 */
.asset-type {
  flex: none;
  width: 78px;
  justify-content: center;
}

.asset-info {
  display: flex;
  flex: 1;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  min-width: 0;
}

.asset-name {
  min-width: 0;
  overflow: hidden;
  color: var(--vp-c-text-1);
  font-size: 0.88rem;
  font-weight: 650;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 体积/时间右对齐，紧邻下载按钮，消除行内大段空白 */
.asset-meta {
  display: flex;
  flex: none;
  gap: 8px;
  color: var(--vp-c-text-3);
  font-size: 0.74rem;
  white-space: nowrap;
}

.download-btn {
  display: inline-grid;
  flex: none;
  align-items: center;
  justify-items: center;
  padding: 5px 13px;
  border: 1px solid color-mix(in srgb, var(--vp-c-brand) 35%, var(--vp-c-divider));
  border-radius: 8px;
  background: transparent;
  color: var(--vp-c-brand-1);
  font-size: 0.8rem;
  font-weight: 650;
  white-space: nowrap;
  transition: border-color 0.18s ease, background 0.18s ease, color 0.18s ease;
}

/* 文字与箭头的切换：两层同格叠放，hover 时文字下潜、箭头从上方滑入 */
.download-btn .btn-label,
.download-btn .btn-arrow {
  grid-area: 1 / 1;
  transition: opacity 0.16s ease, transform 0.24s cubic-bezier(0.34, 1.2, 0.64, 1);
}

.download-btn .btn-arrow {
  opacity: 0;
  transform: translateY(-9px);
}

.download-btn:hover {
  border-color: var(--vp-c-brand);
  background: transparent;
  color: var(--vp-c-brand-1);
  text-decoration: none;
}

.download-btn:hover .btn-label {
  opacity: 0;
  transform: translateY(9px);
}

.download-btn:hover .btn-arrow {
  opacity: 1;
  transform: translateY(0);
}

/* ---- checksum & release notes ---- */
.extra-card {
  margin-top: 12px;
  overflow: hidden;
  border: 1px solid var(--vp-c-divider);
  border-radius: 16px;
  background: var(--vp-c-bg-soft);
}

.extra-card summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 18px;
  color: var(--vp-c-text-1);
  cursor: pointer;
  font-size: 0.9rem;
  font-weight: 650;
  list-style: none;
}

.extra-card summary::-webkit-details-marker { display: none; }

.extra-card details[open] > summary {
  border-bottom: 1px solid var(--vp-c-divider);
}

.extra-chevron {
  flex: none;
  width: 8px;
  height: 8px;
  margin-top: -3px;
  border-right: 1.6px solid var(--vp-c-text-3);
  border-bottom: 1.6px solid var(--vp-c-text-3);
  transform: rotate(45deg);
  transition: transform 0.2s ease;
}

.extra-card details[open] .extra-chevron {
  margin-top: 3px;
  transform: rotate(-135deg);
}

.checksum-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 16px 20px;
}

.checksum-item code {
  display: block;
  padding: 12px;
  border-radius: 8px;
  background: var(--vp-c-bg);
  font-size: 0.82rem;
  word-break: break-all;
}

.release-notes {
  padding: 10px 24px 22px;
  line-height: 1.75;
}

.release-notes :deep(h1),
.release-notes :deep(h2),
.release-notes :deep(h3) {
  margin: 1.6em 0 0.6em;
  padding-top: 0;
  color: var(--vp-c-text-1);
  font-size: 1.15rem;
  line-height: 1.4;
}

.release-notes :deep(img) { max-width: 100%; }
.release-notes :deep(p) { color: var(--vp-c-text-2); }
.release-notes :deep(a) { color: var(--vp-c-brand-1); }

/* ---- dark mode：主按钮改深色文字 + 亮青柠底，提升对比度 ---- */
.dark .lead-btn,
.dark .fallback-link {
  background: var(--vp-c-brand-2);
  color: #0b1405;
}

.dark .lead-btn:hover,
.dark .fallback-link:hover {
  background: var(--vp-c-brand-3);
  color: #0b1405;
}

.dark .download-btn:hover {
  border-color: var(--vp-c-brand-2);
  background: var(--vp-c-brand-2);
  color: #0b1405;
}

/* ---- responsive ---- */
@media (max-width: 900px) {
  .downloads-grid.has-featured { grid-template-columns: 1fr; }
  .skeleton-grid { grid-template-columns: 1fr; }
  .featured-bar { grid-template-columns: minmax(0, 1fr) auto; }
  .featured-asset {
    grid-row: 2;
    grid-column: 1 / -1;
    padding-left: 0;
    border-left: 0;
  }
}

@media (max-width: 640px) {
  .downloads-grid { grid-template-columns: 1fr; }
  .platform-head { padding: 10px 14px; }
  .download-item { padding: 8px 14px; }
  .featured-bar {
    grid-template-columns: 1fr;
    gap: 8px;
    padding: 10px 14px;
  }
  .download-chips { padding: 10px 14px 12px; }
  .lead-btn { justify-content: center; }
  .checksum-list { padding: 14px 16px; }
  .release-notes { padding: 8px 16px 18px; }
}

@media (prefers-reduced-motion: reduce) {
  .release-content,
  .skeleton::after,
  .platform-card,
  .download-btn,
  .lead-btn {
    animation: none;
    transition: none;
  }
}

</style>
