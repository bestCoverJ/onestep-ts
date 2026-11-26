<script setup lang="ts">
import { recordHistory } from '../history'
import { useRecentHistory } from './useRecentHistory'

const { history, ready, error, saving, run } = useRecentHistory()

async function change(event: Event) {
  const input = event.target as HTMLInputElement
  if (!await run(() => recordHistory(input.checked))) input.checked = history.value.enabled
}
</script>

<template>
  <div class="plugin-preference-fields">
    <label class="labeled-toggle">
      <input type="checkbox" :checked="history.enabled" :disabled="!ready || saving" @change="change" />
      记录最近打开
    </label>
    <p v-if="error" class="error-note" role="status">{{ error }}</p>
  </div>
</template>
