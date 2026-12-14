<script setup lang="ts">
import { computed, inject, ref, watch } from 'vue'
import { openEntryKey } from '@/launcher/contract'
import { useWidgetOptions } from '@/launcher/widgetContext'
import { useWorkspace } from '@/launcher/workspace'
import { useBookmarks } from '../bookmarkStore'
import { subscribe } from '../database'
import { getHistory } from '../history'
import type { History } from '../history'
import { useSurfaceVisibility } from '../visibility'

const openEntry = inject(openEntryKey)
const workspace = useWorkspace()
const bookmarks = useBookmarks()
const visible = useSurfaceVisibility()
const options = useWidgetOptions()
const history = ref<History>()
const error = ref('')
const rows = computed(() => (history.value?.entries ?? []).flatMap((entry) => {
  const label = entry.kind === 'entry' ? workspace.availableApps.find((item) => item.key === entry.id)?.label
    : workspace.isPluginEnabled('onestep.bookmarks') ? bookmarks.rows.find((item) => item.id === entry.id)?.name : undefined
  return label ? [{ label, entry }] : []
}).slice(0, options?.value.limit ?? 3))
const formatter = new Intl.DateTimeFormat('zh-CN', { hour: '2-digit', minute: '2-digit' })

watch(visible, (showing, _, cleanup) => {
  if (!showing) return
  let active = true
  const load = async () => {
    try {
      const result = await getHistory()
      if (active) { history.value = result; error.value = '' }
    } catch { if (active) error.value = '无法读取最近打开。' }
  }
  const stop = subscribe('history', () => { void load() })
  void load()
  cleanup(() => { active = false; stop() })
}, { immediate: true })
</script>
<template>
  <div class="widget-links">
    <strong>最近打开<span>›</span></strong>
    <button v-for="{entry,label} in rows" :key="entry.kind+entry.id" class="widget-row"
      @click.stop="entry.kind === 'bookmark' ? bookmarks.open(entry.id) : openEntry?.(entry.id,$event.currentTarget as HTMLElement)">
      <span>{{ label }}</span><time>{{ formatter.format(entry.openedAt) }}</time>
    </button>
    <small v-if="!rows.length" role="status">{{ error || (history ? '暂无记录' : '加载记录…') }}</small>
  </div>
</template>
