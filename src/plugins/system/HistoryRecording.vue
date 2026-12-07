<script setup lang="ts">
import SettingsSwitch from '@/launcher/SettingsSwitch.vue'
import { recordHistory } from '../history'
import { useRecentHistory } from './useRecentHistory'

const { history, ready, error, saving, run } = useRecentHistory()

async function change(enabled: boolean) {
  await run(() => recordHistory(enabled))
}
</script>

<template>
  <div class="settings-options">
    <SettingsSwitch label="记录最近打开" description="记录通过 OneStep 打开的启动项和收藏。"
      :checked="history.enabled" :disabled="!ready || saving" @change="change" />
    <p v-if="error" class="settings-option error-note" role="status">{{ error }}</p>
  </div>
</template>
