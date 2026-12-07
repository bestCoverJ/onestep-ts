<script setup lang="ts">
import { computed, provide, ref, watch } from 'vue'
import AppIcon from './AppIcon.vue'
import DesktopWidget from './DesktopWidget.vue'
import { widgetPreviewKey } from './widgetContext'
import WidgetOptionsFields from './WidgetOptionsFields.vue'
import { desktopSizes, placeDesktopItem, widgetSizes } from './desktopLayout'
import type { DesktopItem, DesktopPage, DesktopSize, WidgetOptions } from './desktopLayout'
import { useWorkspace } from './workspace'
import { surfaceVisibility, useSurfaceVisibility } from '@/plugins/visibility'
import './desktop.css'

const props = withDefaults(defineProps<{ pages: DesktopPage[]; pageId: string; busy?: boolean; heading?: boolean; active?: boolean }>(),
  { active: true })
const emit = defineEmits<{ add: [item: DesktopItem, pageId: string] }>()
const workspace = useWorkspace()
const showing = useSurfaceVisibility()
provide(surfaceVisibility, computed(() => showing.value && props.active))
provide(widgetPreviewKey, true)
const selected = ref('')
const target = ref(props.pageId)
const size = ref<DesktopSize>('square')
const options = ref<WidgetOptions>({})
const widgets = computed(() => workspace.availableWidgets)
const widget = computed(() => widgets.value.find((item) => item.key === selected.value))
const app = computed(() => workspace.availableApps.find((item) => item.key === widget.value?.entryKey))
const page = computed(() => props.pages.find((item) => item.id === target.value))
const choices = computed(() => widgetSizes(selected.value))
const placement = computed(() => widget.value && page.value ? placeDesktopItem(page.value.items,
  { id: 'new-widget', kind: 'widget', key: selected.value, size: size.value, options: options.value }) : undefined)
const previewStyle = computed(() => ({ '--span-x': desktopSizes[size.value].columns, '--span-y': desktopSizes[size.value].rows }))

watch(widgets, (items) => {
  if (!items.some((item) => item.key === selected.value)) selected.value = items[0]?.key ?? ''
}, { immediate: true })
watch(selected, (key) => { size.value = widgetSizes(key)[0]; options.value = {} }, { immediate: true })
watch(() => props.pages.map((item) => item.id), (ids) => {
  if (!ids.includes(target.value)) target.value = ids[0] ?? ''
})

function add() {
  if (props.busy || !placement.value) return
  emit('add', { ...placement.value, id: crypto.randomUUID() }, target.value)
}
</script>

<template>
  <section class="widget-library" aria-label="小组件库">
    <h4 v-if="heading">小组件库</h4>
    <label class="plugin-field-label">添加到
      <select v-model="target" class="workspace-field">
        <option v-for="(entry, index) in pages" :key="entry.id" :value="entry.id">第 {{ index + 1 }} 页</option>
      </select>
    </label>
    <nav v-if="widgets.length" class="widget-library-list" aria-label="选择小组件">
      <button v-for="item in widgets" :key="item.key" class="secondary-button" type="button"
        :aria-pressed="selected === item.key" @click="selected = item.key">{{ item.label }}</button>
    </nav>
    <p v-else class="workspace-note" role="status">当前没有可用的小组件。</p>
    <template v-if="widget">
      <div class="widget-library-preview" :style="previewStyle" aria-label="小组件预览">
        <DesktopWidget :entry="widget.key" :size="size" :options="options" :visible="showing" />
      </div>
      <div class="widget-library-fields">
        <label class="plugin-field-label">尺寸
          <select v-model="size" class="workspace-field">
            <option v-for="shape in choices" :key="shape" :value="shape">{{ desktopSizes[shape].label }}
              {{ desktopSizes[shape].columns }} × {{ desktopSizes[shape].rows }}</option>
          </select>
        </label>
        <WidgetOptionsFields v-model="options" :entry="widget.key" />
      </div>
      <div class="plugin-actions">
        <AppIcon v-if="app" :icon="app.icon" :art="app.art" />
        <button class="primary-button" type="button" :disabled="!placement || busy" @click="add">添加到桌面</button>
      </div>
      <p v-if="!placement" class="workspace-note" role="status">这一页没有适合当前尺寸的空位。</p>
    </template>
  </section>
</template>
