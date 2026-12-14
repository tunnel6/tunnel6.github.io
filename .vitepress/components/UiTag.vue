<template>
  <span class="ui-tag" :class="'ui-tag--' + severity">
    <slot>{{ value }}</slot>
  </span>
</template>

<script setup>
// 轻量 Tag 组件：对齐 PrimeVue Tag 的视觉语义（severity 变体 + 胶囊圆角）。
// wiki 保持零 UI 框架依赖，颜色统一走 VitePress 主题 token，自动适配 dark mode。
defineProps({
  value: { type: [String, Number], default: '' },
  severity: {
    type: String,
    default: 'secondary',
    validator: (v) => ['secondary', 'brand', 'info', 'success', 'warn'].includes(v)
  }
})
</script>

<style scoped>
.ui-tag {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 3px 10px;
  border-radius: 999px;
  background: var(--vp-c-default-soft);
  color: var(--vp-c-text-2);
  font-size: 0.72rem;
  font-weight: 700;
  line-height: 1.4;
  letter-spacing: 0.02em;
  white-space: nowrap;
}

.ui-tag--brand {
  background: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
}

.ui-tag--info {
  background: var(--vp-c-indigo-soft);
  color: var(--vp-c-indigo-1);
}

.ui-tag--success {
  background: var(--vp-c-green-soft);
  color: var(--vp-c-green-1);
}

.ui-tag--warn {
  background: var(--vp-c-yellow-soft);
  color: var(--vp-c-yellow-1);
}
</style>
