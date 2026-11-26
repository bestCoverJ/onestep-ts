<script setup lang="ts">
import { ref } from 'vue'
import { ArrowUpRight } from 'lucide-vue-next'
import { httpsTarget } from './package'
import type { OpenView } from './package'

const props = defineProps<{ view: OpenView; grants: string[] }>()
const denied = ref(false)

function open(event: MouseEvent, raw: string) {
  const url = httpsTarget(raw)
  if (!event.isTrusted || !url || !props.grants.includes(url.origin)) {
    denied.value = true
    return
  }
  denied.value = false
  window.open(url.href, '_blank', 'noopener,noreferrer')
}
</script>

<template>
  <div class="workspace-app">
    <h3 class="plugin-title">{{ view.title }}</h3>
    <template v-for="(block, index) in view.blocks" :key="index">
      <p v-if="block.type === 'text'" class="declarative-text">{{ block.text }}</p>
      <ul v-else-if="block.type === 'links'" class="app-list">
        <li v-for="(link, linkIndex) in block.items" :key="linkIndex">
          <button class="secondary-button" type="button" @click="open($event, link.url)">
            {{ link.label }} <ArrowUpRight :size="14" aria-hidden="true" />
          </button>
        </li>
      </ul>
      <div v-else>
        <button class="primary-button" type="button" @click="open($event, block.url)">
          {{ block.label }} <ArrowUpRight :size="14" aria-hidden="true" />
        </button>
      </div>
    </template>
    <p v-if="denied" class="error-note" role="alert">该跳转缺少授权。</p>
  </div>
</template>
