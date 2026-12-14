<script setup lang="ts">
import {
  DropdownMenuContent, DropdownMenuItem, DropdownMenuPortal, DropdownMenuRoot, DropdownMenuTrigger,
} from 'reka-ui'
import { ArrowLeft, ArrowRight, Ellipsis, LayoutGrid, Pin, PinOff } from 'lucide-vue-next'
import { inject, computed } from 'vue'
import { openSettingsKey } from './contract'
import type { PinnedSurface } from './workspace'
import { useWorkspace } from './workspace'

const props = defineProps<{
  label: string
  pin: PinnedSurface
}>()
const emit = defineEmits<{ shortcut: [] }>()

const workspace = useWorkspace()

const openSettings = inject(openSettingsKey)
const pluginId = computed(() => workspace.allApps.find(item => item.key === props.pin.key)?.pluginId)
function movable(offset: -1 | 1) {
  const group = workspace.visiblePins.filter((item) => item.kind === props.pin.kind)
  const index = group.findIndex((item) => item.key === props.pin.key)
  return index !== -1 && Boolean(group[index + offset])
}
</script>

<template>
  <DropdownMenuRoot>
    <DropdownMenuTrigger as-child>
      <button class="icon-button entry-menu-trigger" type="button" :aria-label="label + '更多操作'">
        <Ellipsis :size="19" aria-hidden="true" />
      </button>
    </DropdownMenuTrigger>
    <DropdownMenuPortal to="#workspace-portals">
      <DropdownMenuContent class="os-menu" align="end" :side-offset="7" :collision-padding="10">
        <DropdownMenuItem class="os-menu-item" @select="workspace.togglePin(pin)">
          <PinOff v-if="workspace.isPinned(pin)" :size="16" />
          <Pin v-else :size="16" />
          {{ workspace.isPinned(pin) ? '取消固定' : (pin.kind === 'entry' ? '固定到 Dock' : '固定卡片') }}
        </DropdownMenuItem>
        <DropdownMenuItem v-if="movable(-1)" class="os-menu-item" @select="workspace.movePin(pin, -1)">
          <ArrowLeft :size="16" /> 向前移动
        </DropdownMenuItem>
        <DropdownMenuItem v-if="movable(1)" class="os-menu-item" @select="workspace.movePin(pin, 1)">
          <ArrowRight :size="16" /> 向后移动
        </DropdownMenuItem>
        <DropdownMenuItem v-if="pluginId && pluginId !== 'onestep.host'" class="os-menu-item"
          @select="openSettings?.({ section:'plugins',pluginId })">在系统设置中查看</DropdownMenuItem>
        <DropdownMenuItem class="os-menu-item" @select="emit('shortcut')">
          <LayoutGrid :size="16" /> 添加桌面快捷方式
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenuPortal>
  </DropdownMenuRoot>
</template>
