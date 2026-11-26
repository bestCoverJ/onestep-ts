<script setup lang="ts">
import { ArrowUpRight, Bookmark } from 'lucide-vue-next'
</script>

<template>
  <span class="shortcut-content">
    <Bookmark :size="19" aria-hidden="true" />
    <span>收藏捷径</span>
    <ArrowUpRight :size="17" aria-hidden="true" />
  </span>
</template>
