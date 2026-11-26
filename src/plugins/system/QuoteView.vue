<script setup lang="ts">
import { Quote } from 'lucide-vue-next'
import PluginSettingsButton from '@/launcher/PluginSettingsButton.vue'
import { useQuote } from './quote'

const { result, loading, error, stale, refresh } = useQuote()
const savedTime = new Intl.DateTimeFormat('zh-CN', { dateStyle: 'short', timeStyle: 'short' })
</script>
<template>
  <div class="workspace-app">
    <header class="app-content-heading">
      <span class="content-heading-icon"><Quote :size="22" /></span>
      <div><h3>一言</h3></div>
      <div class="plugin-actions app-heading-actions">
        <button class="secondary-button" type="button" :disabled="loading" @click="refresh">换一句</button>
        <PluginSettingsButton plugin-id="onestep.quote" />
      </div>
    </header>
    <blockquote v-if="result" class="plugin-quote">
      <p>{{ result.value.text }}</p>
      <a class="plugin-link" :href="result.value.url" target="_blank" rel="noopener noreferrer">
        {{ result.value.source || '一言' }}
      </a>
    </blockquote>
    <p v-if="loading || stale || error" class="workspace-note" role="status">
      <span v-if="result && (stale || error)">显示缓存语句 · {{ savedTime.format(result.time) }}。 </span>
      {{ loading ? '正在加载一言…' : error }}
    </p>
    <a class="workspace-note plugin-link" href="https://hitokoto.cn/" target="_blank" rel="noopener noreferrer">语句来自一言</a>
  </div>
</template>
