<script setup lang="ts">
import { computed, inject, ref, watch } from 'vue'
import { BookOpen, Clock, CloudSun, Folder, History, LayoutGrid, Package, Quote, Search, Settings, Store } from 'lucide-vue-next'
import { appearanceKey } from './appearance'
import type { AppIcon } from './contract'
import { systemIcon } from './systemIcon'

const props = defineProps<{ icon: AppIcon; art?: Blob }>()
const theme = inject(appearanceKey)
const glyphs = {
  launcher: LayoutGrid, settings: Settings, bookmarks: Folder, 'developer-docs': BookOpen,
  weather: CloudSun, search: Search, market: Store, clock: Clock, package: Package, quote: Quote, recent: History,
}
const custom = ref('')
const failed = ref('')
const image = computed(() => custom.value || systemIcon(props.icon, theme?.value ?? 'light'))
const hasImage = computed(() => !!image.value && image.value !== failed.value)
watch(() => props.art, (blob, _, cleanup) => {
  const url = blob ? URL.createObjectURL(blob) : ''
  custom.value = url
  if (url) cleanup(() => URL.revokeObjectURL(url))
}, { immediate: true })
</script>

<template>
  <span class="app-icon" :class="{ 'app-icon--art': hasImage }" :data-icon="icon" aria-hidden="true">
    <img v-if="hasImage" :key="image" :src="image" alt="" draggable="false"
      @error="failed = ($event.currentTarget as HTMLImageElement).src" />
    <component :is="glyphs[icon] || Package" v-else :stroke-width="1.9" />
  </span>
</template>
<style scoped>
.app-icon[data-icon="quote"]:not(.app-icon--art) {background:linear-gradient(160deg,#f29757,#b74321)}
.app-icon[data-icon="recent"]:not(.app-icon--art) {background:linear-gradient(155deg,#22868c,#0b4356)}
</style>
