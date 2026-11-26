<script setup lang="ts">
import { computed, provide } from 'vue'
import { LayoutGrid } from 'lucide-vue-next'
import SurfaceBoundary from './SurfaceBoundary.vue'
import { widgetOptionsKey } from './widgetContext'
import { widgetType } from './desktopLayout'
import type { DesktopSize, WidgetOptions } from './desktopLayout'
import { useWorkspace } from './workspace'

const props = defineProps<{ entry: string; size: DesktopSize; options?: WidgetOptions; visible: boolean }>()
const workspace = useWorkspace()
const registration = computed(() => workspace.availableWidgets.find((item) => item.key === props.entry))
provide(widgetOptionsKey, computed(() => props.options ?? {}))
</script>

<template>
  <div class="desktop-widget" :data-widget="widgetType(entry)" :data-size="size">
    <SurfaceBoundary v-if="registration && visible" :visible="visible">
      <component :is="registration.component" :label="registration.label" />
    </SurfaceBoundary>
    <div v-else class="widget-placeholder"><LayoutGrid :size="22" aria-hidden="true" /><span>{{ registration?.label }}</span></div>
  </div>
</template>
