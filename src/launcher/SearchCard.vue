<script setup lang="ts">
import { Search } from 'lucide-vue-next'
import { engines } from '@/plugins/settings'
import { useSystemSettings } from '@/plugins/system/useSystemSettings'
const { settings } = useSystemSettings()
</script>
<template>
  <button type="button" data-action class="search-chip" aria-label="搜索网页">
    <Search :size="18"/>搜索网页<b>{{ engines[settings.searchEngine][0] }}</b>
  </button>
</template>
