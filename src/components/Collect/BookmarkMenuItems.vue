<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { ArrowDown, ArrowDownUp, ArrowUp, ArrowUpRight, ChevronRight, Pencil, Pin, PinOff, Trash2 } from 'lucide-vue-next'
import {
  ContextMenuItem, ContextMenuPortal, ContextMenuSub, ContextMenuSubContent, ContextMenuSubTrigger,
  DropdownMenuItem, DropdownMenuPortal, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger,
} from 'reka-ui'

const props = defineProps<{ context?: boolean; pinned: boolean; up: boolean; down: boolean }>()
const emit = defineEmits<{ action: [action: 'open' | 'edit' | 'pin' | 'delete' | -1 | 1]; tab: [event: KeyboardEvent] }>()
const subOpen = ref(false)
const components = computed(() => props.context
  ? { item: ContextMenuItem, sub: ContextMenuSub, trigger: ContextMenuSubTrigger,
    portal: ContextMenuPortal, content: ContextMenuSubContent }
  : { item: DropdownMenuItem, sub: DropdownMenuSub, trigger: DropdownMenuSubTrigger,
    portal: DropdownMenuPortal, content: DropdownMenuSubContent })
function escapeSubmenu(event: KeyboardEvent) {
  const trigger = event.currentTarget instanceof HTMLElement ? event.currentTarget.getAttribute('aria-labelledby') : undefined
  subOpen.value = false
  if (trigger) void nextTick(() => document.getElementById(trigger)?.focus())
}
</script>

<template>
  <component :is="components.item" class="os-menu-item" @select="emit('action', 'open')">
    <ArrowUpRight :size="16" /> 打开链接
  </component>
  <component :is="components.item" class="os-menu-item" @select="emit('action', 'edit')">
    <Pencil :size="16" /> 编辑链接
  </component>
  <component :is="components.item" class="os-menu-item" @select="emit('action', 'pin')">
    <PinOff v-if="pinned" :size="16" /><Pin v-else :size="16" />
    {{ pinned ? '从桌面取消固定' : '固定到桌面' }}
  </component>
  <component :is="components.sub" v-model:open="subOpen">
    <component :is="components.trigger" class="os-menu-item" :disabled="!up && !down">
      <ArrowDownUp :size="16" /> 调整顺序 <ChevronRight :size="15" class="bookmark-menu-chevron" />
    </component>
    <component :is="components.portal" to="#workspace-portals">
      <component :is="components.content" class="os-menu bookmark-menu" :collision-padding="10"
        :side-offset="6" @keydown.esc.capture.stop.prevent="escapeSubmenu" @keydown.tab.capture="emit('tab', $event)">
        <component :is="components.item" class="os-menu-item" :disabled="!up" @select="emit('action', -1)">
          <ArrowUp :size="16" /> 向上移动
        </component>
        <component :is="components.item" class="os-menu-item" :disabled="!down" @select="emit('action', 1)">
          <ArrowDown :size="16" /> 向下移动
        </component>
      </component>
    </component>
  </component>
  <component :is="components.item" class="os-menu-item os-menu-item--danger" @select="emit('action', 'delete')">
    <Trash2 :size="16" /> 删除链接
  </component>
</template>
