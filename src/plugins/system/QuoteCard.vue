<script setup lang="ts">
import { Quote } from 'lucide-vue-next'
import { useQuote } from './quote'
const { result, loading, error, stale } = useQuote()
const time = new Intl.DateTimeFormat('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })
</script>
<template>
  <div class="widget-quote">
    <Quote :size="20" aria-hidden="true" />
    <span>
      <strong>{{ result?.value.text ?? (loading ? '加载一言…' : error || '暂无语录') }}</strong>
      <small v-if="result">{{ result.value.source || '一言' }}{{ stale ? ' · 缓存 ' + time.format(result.time) : '' }}{{ error ? ' · 可在一言中重试' : '' }}</small>
    </span>
  </div>
</template>
