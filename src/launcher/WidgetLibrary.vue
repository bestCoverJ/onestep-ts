<script setup lang="ts">
import { provide } from 'vue'
import { useWorkspace } from './workspace'
import { desktopSizes, widgetSizes } from './desktopLayout'
import { widgetPreviewKey } from './widgetContext'
import DesktopWidget from './DesktopWidget.vue'

provide(widgetPreviewKey, true)
const workspace = useWorkspace()
const emit = defineEmits<{ add: [key: string]; grab: [key: string, event: PointerEvent] }>()
</script>

<template>
  <section class="widget-choices" aria-label="小组件库">
    <div v-for="widget in workspace.availableWidgets" :key="widget.key" class="widget-choice"
      @pointerdown="emit('grab', widget.key, $event)">
      <span inert aria-hidden="true" class="library-sample" :data-size="widgetSizes(widget.key)[0]">
        <DesktopWidget :entry="widget.key" :size="widgetSizes(widget.key)[0]" visible />
      </span>
      <button type="button" @click="emit('add', widget.key)">
        {{ widget.label }} · {{ desktopSizes[widgetSizes(widget.key)[0]].label }}
      </button>
    </div>
    <p v-if="!workspace.availableWidgets.length">当前没有可用的小组件。</p>
  </section>
</template>
