<template>
  <a
    v-if="notice"
    class="global-banner"
    :href="notice.link"
    :target="notice.linkTarget"
    :rel="notice.rel"
    :aria-label="notice.cta || 'Learn more'"
  >
    <span aria-hidden="true">{{ notice.icon }}</span>
    <span class="global-banner-text">
      <span v-html="notice.html"></span>
    </span>
    <span v-if="notice.cta" class="global-banner-cta">{{ notice.cta }} →</span>
  </a>
</template>

<script setup>
import { computed } from 'vue'
import { useData } from 'vitepress'
import { data as notices } from './notices.data.js'

const { localeIndex } = useData()

function normalizeLocale(value) {
  const locale = String(value || 'root').toLowerCase()
  if (locale === 'root' || locale === 'en' || locale.startsWith('en-')) return 'en'
  if (locale.startsWith('zh')) {
    return /hant|tw|hk|mo/.test(locale) ? 'zh-TW' : 'zh'
  }
  return locale
}

// 每个 locale 取最新且 enabled 的通知；缺失翻译时回落到英文。
const notice = computed(() => {
  const locale = normalizeLocale(localeIndex.value)
  return (
    notices.find(item => item.locale === locale) ??
    notices.find(item => item.locale === 'en')
  )
})
</script>

<style scoped>
/* 细通知栏：fixed 脱离文档流，高度严格等于 --vp-layout-top-height，紧贴固定导航上方；
   深色底 + 小字号，醒目但不挤占版面 */
.global-banner {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: var(--vp-z-index-layout-top);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: var(--vp-layout-top-height, 32px);
  padding: 0 20px;
  overflow: hidden;
  color: rgba(226, 238, 252, 0.72);
  font-size: 0.75rem;
  font-weight: 600;
  line-height: 1;
  text-align: center;
  text-decoration: none;
  background:
    linear-gradient(90deg, rgba(132, 204, 22, 0.12), rgba(56, 189, 248, 0.08)),
    #060f1a;
  border-bottom: 1px solid rgba(132, 204, 22, 0.26);
}

.global-banner > span[aria-hidden="true"] {
  flex-shrink: 0;
  font-size: 0.75rem;
}

.global-banner-text {
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.global-banner-text strong {
  color: #a3e635;
  font-weight: 700;
}

.global-banner-cta {
  flex-shrink: 0;
  color: #a3e635;
  font-weight: 700;
  white-space: nowrap;
}

.global-banner:hover .global-banner-cta,
.global-banner:hover .global-banner-text strong {
  color: #b8f23d;
}

@media (max-width: 720px) {
  .global-banner {
    gap: 6px;
    padding: 0 12px;
    font-size: 0.6875rem;
  }

  /* 窄屏保留单行细条：隐藏图标，正文省略号截断，避免撑高影响布局 */
  .global-banner > span[aria-hidden="true"] {
    display: none;
  }

  .global-banner-cta {
    font-size: 0.6875rem;
  }
}
</style>
