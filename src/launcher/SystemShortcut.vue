<script setup lang="ts">
import { ArrowUpRight } from 'lucide-vue-next'

defineProps<{ label: string; text?: string }>()
</script>
<template>
  <span class="shortcut-content">
    <span class="row-copy"><strong>{{ label }}</strong><span v-if="text" class="shortcut-text">{{ text }}</span></span>
    <ArrowUpRight :size="16" aria-hidden="true" />
  </span>
</template>
