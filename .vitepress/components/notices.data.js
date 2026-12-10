import { createContentLoader } from 'vitepress'

// notice/<locale>/notice-*.md 是通知内容源；exclude 后只通过 data loader 注入，
// 不渲染为独立页面。每个文件支持 icon / message / cta / link / enabled / date。
const supportedLocales = new Set(['en', 'zh', 'zh-TW', 'ja', 'es'])
const localeAliases = new Map([
  ['zh-cn', 'zh'],
  ['zh-hans', 'zh'],
  ['zh-hant', 'zh-TW']
])

function normalizeLocale(value) {
  const locale = String(value || 'en').trim()
  return supportedLocales.has(locale)
    ? locale
    : localeAliases.get(locale.toLowerCase()) ?? 'en'
}

function extractInlineHtml(html) {
  // VitePress 会把 Markdown 正文渲染为 <p>。通知栏只需要行内片段，
  // 这里取第一段并去掉块级包裹，便于与图标/CTA 组成单行。
  const paragraph = String(html || '').match(/<p[^>]*>([\s\S]*?)<\/p>/)
  return (paragraph?.[1] ?? html ?? '').trim()
}

function parseNotice({ url, frontmatter, html }) {
  const match = url.match(/^\/notice\/([^/]+)\/([^/]+?)(?:\.md|\.html)?$/)
  if (!match) return null

  const locale = normalizeLocale(frontmatter.locale ?? match[1])
  const id = String(frontmatter.id ?? match[2]).trim()
  const link = String(frontmatter.link ?? '').trim()

  return {
    id,
    locale,
    icon: frontmatter.icon ?? '✨',
    html: extractInlineHtml(html),
    cta: frontmatter.cta ?? '',
    link: link || '/guide/what-is-yat',
    linkTarget: frontmatter.linkTarget === '_blank' ? '_blank' : undefined,
    rel: frontmatter.linkTarget === '_blank' ? 'noopener noreferrer' : undefined,
    enabled: frontmatter.enabled !== false,
    date: frontmatter.date ?? ''
  }
}

export default createContentLoader('notice/*/*.md', {
  includeSrc: true,
  render: true,
  transform: data =>
    data
      .map(parseNotice)
      .filter(notice => Boolean(notice) && notice.enabled)
      .sort(
        (left, right) =>
          String(right.date ?? '').localeCompare(String(left.date ?? '')) ||
          right.id.localeCompare(left.id)
      )
})
