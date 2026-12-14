<script setup lang="ts">
import { computed, inject, ref } from 'vue'
import { History as HistoryIcon } from 'lucide-vue-next'
import { openEntryKey } from '@/launcher/contract'
import { useWorkspace } from '@/launcher/workspace'
import { useBookmarks } from '../bookmarkStore'
import { clearHistory, removeHistory } from '../history'
import type { RecentTarget } from '../history'
import { useRecentHistory } from './useRecentHistory'

const workspace = useWorkspace()
const bookmarks = useBookmarks()
const openEntry = inject(openEntryKey)
const { history, error, ready, saving, run } = useRecentHistory()
const confirmingClear = ref(false)

const filter = ref('all')
const rows = computed(() => history.value.entries.filter(entry => filter.value === 'all' || filter.value === entry.kind).map((entry) => ({
  entry,
  domain: entry.kind === 'bookmark' && workspace.isPluginEnabled('onestep.bookmarks')
    ? bookmarks.rows.find(row => row.id === entry.id)?.url.split('/')[2] : '',
  label: entry.kind === 'entry' ? workspace.availableApps.find((item) => item.key === entry.id)?.label
    : workspace.isPluginEnabled('onestep.bookmarks') ? bookmarks.rows.find((item) => item.id === entry.id)?.name : undefined,
})))

const groups = computed(() => {
  const today = new Date(), yesterday = new Date()
  yesterday.setDate(today.getDate()-1)
  const result = { 今天: [] as typeof rows.value, 昨天: [] as typeof rows.value, 更早: [] as typeof rows.value }
  for (const row of rows.value) {
    const day = new Date(row.entry.openedAt).toDateString()
    result[day === today.toDateString() ? '今天' : day === yesterday.toDateString() ? '昨天' : '更早'].push(row)
  }
  return result
})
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
    <div class="plugin-actions">
      <button v-for="(label,key) in { all:'全部',entry:'应用',bookmark:'收藏' }" :key="key"
        :class="filter===key ? 'primary-button' : 'secondary-button'" @click="filter = key">{{ label }}</button>
      <button class="secondary-button" :disabled="!history.entries.length || saving" @click="confirmingClear = true">清空记录</button>
    </div>
    <small v-if="ready && !history.enabled">已暂停记录</small>
    <div v-if="confirmingClear" class="plugin-actions" role="group" aria-label="确认清空">
      <span>清空所有最近打开记录？</span>
      <button class="danger-button" type="button" :disabled="saving" @click="confirmClear">确认清空</button>
      <button class="secondary-button" type="button" :disabled="saving" @click="confirmingClear = false">取消</button>
    </div>
    <p v-if="error" class="error-note" role="status">{{ error }}</p>
    <p v-if="ready && !rows.length" class="workspace-note">暂无记录。</p>
    <template v-for="(items,name) in groups" :key="name">
      <section v-if="items.length">
        <h4>{{ name }}</h4>
        <ul class="app-list">
          <li v-for="{entry,label,domain} in items" :key="entry.kind+entry.id" class="app-list-row">
            <HistoryIcon :size="18"/>
            <button class="row-copy recent-link" :disabled="!label" @click="open(entry,$event)">
              <strong>{{ label ?? '入口已停用或移除' }}</strong>
              <span>{{ domain || (entry.kind === 'entry' ? '应用' : '收藏') }} · {{ new Date(entry.openedAt).toLocaleString('zh-CN') }}</span>
            </button>
            <button class="secondary-button" :disabled="saving" @click="run(() => removeHistory(entry))">移除</button>
          </li>
        </ul>
      </section>
    </template>
  </div>
</template>
<style scoped>
.recent-link {border:0;background:none;color:inherit;text-align:start;flex:1;min-height:44px}
h4{margin:0 0 8px}
</style>
