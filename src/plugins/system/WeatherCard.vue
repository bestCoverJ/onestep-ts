<script setup lang="ts">
import { computed } from 'vue'
import { CloudSun } from 'lucide-vue-next'
import { useWidgetOptions } from '@/launcher/widgetContext'
import { useWeather } from './weather'

const options = useWidgetOptions()
const { city, result, loading, ready, error, stale } = useWeather(computed(() => options?.value.city))
</script>
<template>
  <div class="widget-weather">
    <span class="widget-data-heading">{{ city.label }}<CloudSun :size="20" aria-hidden="true" /></span>
    <template v-if="result">
      <strong>{{ result.value.temperature }}°</strong>
      <span>{{ result.value.conditions }}</span>
      <small>{{ stale ? '缓存过期 · ' : '' }}{{ result.value.observedAt }}</small>
      <small v-if="error" role="status">更新失败，可在天气中重试。</small>
    </template>
    <small v-else role="status">{{ loading || !ready ? '加载天气…' : error ? '天气暂不可用，可打开应用重试。' : '暂无天气数据' }}</small>
  </div>
</template>
