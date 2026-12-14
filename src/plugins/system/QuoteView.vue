<script setup lang="ts">
import { inject, ref, watch } from 'vue'
import { sessionKey } from '@/launcher/contract'
import { useQuote } from './quote'
const { result, loading, error, refresh } = useQuote()
const session = inject(sessionKey)
const feedback = ref('')
watch(result, value => {
  if (session) session.contentHeight = Math.min(450, 204 + Math.ceil((value?.value.text.length ?? 1) / 22) * 30)
  feedback.value = ''
}, { immediate:true })
async function copy() {
  if (!result.value) return
  try {
    await navigator.clipboard.writeText(result.value.value.text)
    feedback.value = '已复制'
  } catch { feedback.value = '请选中正文复制' }
}
</script>
<template>
  <div class="quote-page" :data-summary="result?.value.text.slice(0,40)">
    <blockquote v-if="result">
      <p>{{ result.value.text }}</p>
      <small v-if="result.value.source">{{ result.value.source }}</small>
    </blockquote>
    <span role="status">{{ error || (loading ? '正在加载…' : feedback) }}</span>
    <div class="plugin-actions">
      <a v-if="result" class="plugin-link" :href="result.value.url" target="_blank" rel="noopener noreferrer">查看出处 · 一言</a>
      <button v-if="result" class="secondary-button" @click="copy">复制</button>
      <button class="primary-button" :disabled="loading" @click="refresh">{{ error ? '重试' : '换一句' }}</button>
    </div>
  </div>
</template>
<style scoped>
.quote-page {display:grid;grid-template-rows:minmax(64px,1fr) auto auto;height:100%;padding:18px;gap:8px}
blockquote {overflow:auto;user-select:text;margin:0}
p {font-size:1.25rem;line-height:1.55;margin:0 0 6px;overflow-wrap:anywhere}
small,[role=status] {color:var(--muted);font-size:.84rem}
a {margin-right:auto}
</style>
