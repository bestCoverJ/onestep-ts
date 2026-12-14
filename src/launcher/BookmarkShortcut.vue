<script setup lang="ts">
import { computed } from 'vue'
import { useBookmarks } from '@/plugins/bookmarkStore'
import { useWidgetOptions } from './widgetContext'
const bookmarks = useBookmarks()
const options = useWidgetOptions()
const group = computed(() => options?.value.group)
const links = computed(() => bookmarks.rows.filter(row => group.value === undefined || row.group === group.value))
function domain(url: string) { try { return new URL(url).hostname } catch { return '' } }
</script>
<template>
  <div class="widget-links">
    <strong><span>{{ group === undefined ? 'OneStep 收藏' : group || '未分组' }}</span>{{ links.length }} ›</strong>
    <button v-for="row in links.slice(0,3)" :key="row.id" type="button" class="widget-row" @click.stop="bookmarks.open(row.id)">
      <i>{{ row.name.slice(0,1) }}</i><span>{{ row.name }}</span><small>{{ domain(row.url) }}</small>
    </button>
    <small v-if="!links.length">{{ group === undefined ? '打开收藏夹添加链接' : '分组已移除' }}</small>
  </div>
</template>
