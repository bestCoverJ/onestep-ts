<script setup lang="ts">
import { Clock3 } from 'lucide-vue-next'
import PluginSettingsButton from '@/launcher/PluginSettingsButton.vue'
import { useClock } from './clock'

const { time, date, error } = useClock()
</script>
<template>
  <div class="workspace-app">
    <header class="app-content-heading">
      <span class="content-heading-icon"><Clock3 :size="22" /></span>
      <div><h3>本地时间</h3></div>
      <PluginSettingsButton plugin-id="onestep.clock" />
    </header>
    <div class="plugin-metric"><strong>{{ time }}</strong><span>{{ date }}</span></div>
    <p v-if="error" class="error-note" role="status">{{ error }}</p>
  </div>
</template>
