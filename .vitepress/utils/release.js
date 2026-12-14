// GitHub Release 资产识别与“设备最佳下载”评分：下载页与首页下载按钮共用。
// 资产命名格式固定：MarMesh-{os}[-{arch}]-{version}.{ext}
// 其中 Windows 的安装包固定为 .exe.zip（win / win-x64 / win-arm64）。

export const isReleaseMetaAsset = (asset) => {
  const name = (asset.name || '').toLowerCase()
  return name.includes('.blockmap') || name.endsWith('.yml') || name.endsWith('.yaml')
}

export const guessPlatformFromName = (name) => {
  if (name.includes('win')) return 'win'
  if (name.includes('mac')) return 'mac'
  if (name.includes('linux')) return 'linux'
  return ''
}

export const guessArchFromName = (name) => {
  if (name.includes('universal')) return 'universal'
  if (name.includes('arm64') || name.includes('aarch64')) return 'arm64'
  if (name.includes('x86_64') || name.includes('amd64') || name.includes('x64')) return 'x64'
  if (name.includes('x86')) return 'x86'
  return ''
}

export const getPackageTypeByName = (name) => {
  if (name.endsWith('.appimage.zip')) return 'appimage'
  if (name.endsWith('.appimage')) return 'appimage'
  if (name.endsWith('.deb.zip')) return 'deb'
  if (name.endsWith('.deb')) return 'deb'
  if (name.endsWith('.dmg.zip')) return 'dmg'
  if (name.endsWith('.dmg')) return 'dmg'
  if (name.endsWith('.pkg')) return 'pkg'
  if (name.endsWith('.exe.zip')) return 'exe'
  if (name.endsWith('.exe')) return 'exe'
  if (name.endsWith('.msix')) return 'msix'
  if (name.endsWith('.msi')) return 'msi'
  if (name.endsWith('.snap')) return 'snap'
  if (name.endsWith('.zip')) return 'zip'
  return ''
}

export const parseAsset = (asset) => {
  const name = (asset.name || '').toLowerCase()
  return {
    name,
    platform: guessPlatformFromName(name),
    arch: guessArchFromName(name),
    packageType: getPackageTypeByName(name)
  }
}

export const getClientSystem = () => {
  if (typeof navigator === 'undefined') return { platform: '', arch: '' }
  const ua = navigator.userAgent?.toLowerCase() || ''
  const uadPlatform = navigator.userAgentData?.platform?.toLowerCase() || ''
  const platform = navigator.platform?.toLowerCase() || ''

  let detectedPlatform = ''
  if (uadPlatform.includes('win')) detectedPlatform = 'win'
  else if (uadPlatform.includes('mac')) detectedPlatform = 'mac'
  else if (uadPlatform.includes('linux')) detectedPlatform = 'linux'
  else if (/windows|win32|win64/.test(ua) || platform.includes('win')) detectedPlatform = 'win'
  else if (/mac os x|macintosh|iphone|ipad|ipod/.test(ua) || platform.includes('mac')) detectedPlatform = 'mac'
  else if (/linux|android/.test(ua) || platform.includes('linux')) detectedPlatform = 'linux'

  let detectedArch = ''
  if (/arm64|aarch64/.test(ua)) detectedArch = 'arm64'
  else if (/x86_64|amd64|win64|x64/.test(ua)) detectedArch = 'x64'
  else if (/i[3-6]86|x86/.test(ua)) detectedArch = 'x86'

  return { platform: detectedPlatform, arch: detectedArch }
}

// 用高熵 UA-CH 补全基础 UA 拿不到的架构信息（如 Apple Silicon / Windows on ARM）
export const refineClientArch = async (client) => {
  if (!client || client.arch) return client
  if (typeof navigator === 'undefined' || !navigator.userAgentData?.getHighEntropyValues) return client
  try {
    const values = await navigator.userAgentData.getHighEntropyValues(['architecture', 'bitness'])
    const architecture = values.architecture?.toLowerCase() || ''
    const bitness = values.bitness || ''
    if (bitness === '64' && /^arm/.test(architecture)) client.arch = 'arm64'
    else if (bitness === '64' && architecture.includes('x86')) client.arch = 'x64'
    else if (/arm64|aarch64/.test(architecture)) client.arch = 'arm64'
    else if (architecture.includes('x86')) client.arch = bitness === '64' ? 'x64' : 'x86'
  } catch {
    // 忽略高熵 UA 读取失败，继续使用基础匹配
  }
  return client
}

const packagePriority = {
  win: { exe: 3, msi: 2, msix: 2, zip: 1 },
  mac: { pkg: 3, dmg: 2, zip: 1 },
  linux: { deb: 3, appimage: 2, snap: 2, zip: 1 }
}

export const scoreAsset = (asset, client) => {
  if (isReleaseMetaAsset(asset)) return -1
  const info = parseAsset(asset)
  if (!info.platform || !info.packageType) return -1
  if (client.platform && info.platform !== client.platform) return -1

  let score = info.platform === client.platform ? 20 : 1

  if (client.arch && info.arch === client.arch) {
    score += 10
  } else if (info.arch === 'universal') {
    score += 4
  } else if (!client.arch) {
    if (info.arch === 'x64') score += 5
    else if (info.arch === 'arm64') score += 3
    else if (info.arch === 'x86') score += 2
    else score += 1
  }

  score += packagePriority[info.platform]?.[info.packageType] ?? 1
  return score
}

// 返回与客户端最匹配的资产；设备平台未识别时返回 null
export const pickBestAsset = (assets, client) => {
  if (!assets?.length || !client?.platform) return null
  let bestAsset = null
  let bestScore = -1
  for (const asset of assets) {
    const score = scoreAsset(asset, client)
    if (score > bestScore) {
      bestScore = score
      bestAsset = asset
    }
  }
  return bestAsset
}
