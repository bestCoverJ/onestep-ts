<script setup lang="ts">
import { computed, inject, ref } from 'vue'
import { History as HistoryIcon } from 'lucide-vue-next'
import { openEntryKey } from '@/launcher/contract'
import PluginSettingsButton from '@/launcher/PluginSettingsButton.vue'
import { useWorkspace } from '@/launcher/workspace'
import { useBookmarks } from '../bookmarkStore'
import { clearHistory, removeHistory } from '../history'
import type { RecentTarget } from '../history'
import HistoryRecording from './HistoryRecording.vue'
import { useRecentHistory } from './useRecentHistory'

const workspace = useWorkspace()
const bookmarks = useBookmarks()
const openEntry = inject(openEntryKey)
const { history, error, ready, saving, run } = useRecentHistory()
const confirmingClear = ref(false)

const rows = computed(() => history.value.entries.map((entry) => ({
  entry,
  label: entry.kind === 'entry' ? workspace.availableApps.find((item) => item.key === entry.id)?.label
    : workspace.isPluginEnabled('onestep.bookmarks') ? bookmarks.rows.find((item) => item.id === entry.id)?.name : undefined,
})))

function open(entry: RecentTarget, event: MouseEvent) {
  if (entry.kind === 'bookmark') bookmarks.open(entry.id)
  else openEntry?.(entry.id, event.currentTarget as HTMLElement)
}

async function confirmClear() {
  if (await run(clearHistory)) confirmingClear.value = false
}
</script>
<template>
  <div class="workspace-app">
    <header class="app-content-heading">
      <span class="content-heading-icon"><HistoryIcon :size="22" /></span>
      <div><h3>最近打开</h3><p>只记录通过 OneStep 打开的启动项和收藏。</p></div>
      <div class="plugin-actions app-heading-actions">
        <button class="secondary-button" type="button" :disabled="!rows.length || saving"
          @click="confirmingClear = true">清空记录</button>
        <PluginSettingsButton plugin-id="onestep.recent" />
      </div>
    </header>
    <HistoryRecording />
    <div v-if="confirmingClear" class="plugin-actions" role="group" aria-label="确认清空">
      <span>清空所有最近打开记录？</span>
      <button class="danger-button" type="button" :disabled="saving" @click="confirmClear">确认清空</button>
      <button class="secondary-button" type="button" :disabled="saving" @click="confirmingClear = false">取消</button>
    </div>
    <p v-if="error" class="error-note" role="status">{{ error }}</p>
    <p v-if="ready && !rows.length" class="workspace-note">暂无记录。</p>
    <ul v-else class="app-list">
      <li v-for="{ entry, label } in rows" :key="entry.kind + entry.id" class="app-list-row">
        <span class="row-copy"><strong>{{ label ?? '入口已停用或移除' }}</strong>
          <span>{{ entry.kind === 'bookmark' ? '收藏' : '应用' }} · {{ new Date(entry.openedAt).toLocaleString('zh-CN') }}</span>
        </span>
        <button v-if="label" class="secondary-button" type="button" @click="open(entry, $event)">打开</button>
        <button v-else class="secondary-button" type="button" :disabled="saving" @click="run(() => removeHistory(entry))">移除记录</button>
      </li>
    </ul>
  </div>
</template>
