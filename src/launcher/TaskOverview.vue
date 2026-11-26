<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ArrowLeft, AppWindow, Ellipsis, Maximize2, Minus, Pin, PinOff, X } from 'lucide-vue-next'
import {
  DropdownMenuContent, DropdownMenuItem, DropdownMenuPortal, DropdownMenuRoot, DropdownMenuTrigger,
} from 'reka-ui'
import AppIcon from './AppIcon.vue'
import type { AppIcon as IconName, SurfaceKey, TaskPreview } from './contract'
import type { WorkspaceWindow } from './workspace'
import { isUpwardGesture, trackTaskPointer } from './taskGesture'

interface Task {
  item: WorkspaceWindow
  app: { label: string; icon: IconName; art?: Blob }
  preview?: TaskPreview
}

const props = defineProps<{ tasks: Task[]; activeKey?: SurfaceKey; compact: boolean }>()
const emit = defineEmits<{
  dismiss: []
  restore: [key: SurfaceKey]
  close: [key: SurfaceKey]
  minimize: [key: SurfaceKey]
  float: [key: SurfaceKey]
  retain: [key: SurfaceKey]
  closeUnretained: []
}>()
const root = ref<HTMLElement>()
const goBack = ref<HTMLButtonElement>()
const selectedKey = ref(props.activeKey)
const direction = ref<'next' | 'previous'>('next')
const selectedIndex = computed(() => props.tasks.findIndex(({ item }) => item.key === selectedKey.value))
const selectedTask = computed(() => props.tasks[selectedIndex.value])
const previousTask = computed(() => props.tasks[selectedIndex.value - 1])
const nextTask = computed(() => props.tasks[selectedIndex.value + 1])
const cards = computed(() => props.compact && selectedTask.value ? [selectedTask.value] : props.tasks)
const hasRetained = computed(() => props.tasks.some(({ item }) => item.retained))
const canClose = computed(() => props.tasks.some(({ item }) => !item.retained))

watch(() => props.tasks.map(({ item }) => item.key), (keys, previous) => {
  if (selectedKey.value && keys.includes(selectedKey.value)) return
  const index = selectedKey.value && previous ? previous.indexOf(selectedKey.value) : 0
  selectedKey.value = keys[Math.max(0, Math.min(index, keys.length - 1))]
}, { immediate: true })

function selectRelative(offset: -1 | 1) {
  const task = props.tasks[selectedIndex.value + offset]
  if (task) selectTask(task.item.key)
}

function selectTask(key: SurfaceKey) {
  const index = props.tasks.findIndex(({ item }) => item.key === key)
  if (index === selectedIndex.value || index < 0) return
  direction.value = index < selectedIndex.value ? 'previous' : 'next'
  selectedKey.value = key
}

const swipe = trackTaskPointer((x, y) => {
  if (!props.compact || !selectedKey.value) return
  if (isUpwardGesture(x, y, 52)) emit('close', selectedKey.value)
  else if (Math.abs(x) >= 44 && Math.abs(x) >= 1.28 * Math.abs(y)) selectRelative(x < 0 ? 1 : -1)
})

function onSwipeStart(event: PointerEvent) {
  if (props.compact) swipe.start(event)
}

function onPreviewClick(event: MouseEvent, key: SurfaceKey) {
  if (swipe.click(event)) emit('restore', key)
}

function onArrowKey(event: KeyboardEvent) {
  if (!props.compact || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
  event.preventDefault()
  selectRelative(event.key === 'ArrowRight' ? 1 : -1)
}

function focus(control: 'back' | 'card' = 'back') {
  const target = control === 'card' ? root.value?.querySelector<HTMLButtonElement>('[data-task-preview]') : undefined
  const controlTarget = target ?? goBack.value
  controlTarget?.focus({ preventScroll: true })
}

defineExpose({ focus })
</script>

<template>
  <section id="task-overview" ref="root" class="task-overview" :data-task-direction="direction"
    aria-labelledby="task-overview-title" @keydown="onArrowKey">
    <header class="task-overview-header">
      <button ref="goBack" type="button" class="task-control task-back" aria-label="退出任务概览" @click="emit('dismiss')">
        <ArrowLeft :size="21" /><span v-if="!compact">返回窗口</span>
      </button>
      <h1 id="task-overview-title">{{ compact ? '多任务' : '窗口概览' }}</h1>
      <span class="task-count" aria-live="polite">{{ tasks.length }} {{ compact ? '项' : '项任务' }}</span>
    </header>

    <div v-if="!tasks.length" class="task-empty">
      <AppWindow :size="39" aria-hidden="true" />
      <h2>没有打开的{{ compact ? '应用' : '窗口' }}</h2>
      <p>从启动器打开应用后，可在这里切换</p>
    </div>

    <div v-else class="task-overview-body">
      <div class="task-list">
        <template v-if="compact">
          <button v-if="previousTask" type="button" class="task-peek task-peek--previous"
            :aria-label="'选中' + previousTask.app.label" @click="selectRelative(-1)">
            <AppIcon :icon="previousTask.app.icon" :art="previousTask.app.art" />
          </button>
          <button v-if="nextTask" type="button" class="task-peek task-peek--next"
            :aria-label="'选中' + nextTask.app.label" @click="selectRelative(1)">
            <AppIcon :icon="nextTask.app.icon" :art="nextTask.app.art" />
          </button>
        </template>

        <article v-for="{ item, app, preview } in cards" :key="compact ? 'selected-task' : item.key" class="task-card">
          <header class="task-card-header">
            <AppIcon :icon="app.icon" :art="app.art" />
            <div class="task-card-title">
              <h2>{{ app.label }}</h2>
              <span v-if="item.minimized || item.retained">
                {{ [item.minimized ? '已最小化' : '', item.retained ? '已保留' : ''].filter(Boolean).join(' · ') }}
              </span>
            </div>
            <DropdownMenuRoot :key="item.key" :modal="false">
              <DropdownMenuTrigger as-child>
                <button type="button" class="task-control" :aria-label="app.label + '任务菜单'"><Ellipsis :size="20" /></button>
              </DropdownMenuTrigger>
              <DropdownMenuPortal to="#workspace-portals">
                <DropdownMenuContent class="os-menu task-menu" data-task-menu align="end"
                  :side-offset="7" :collision-padding="10">
                  <DropdownMenuItem v-if="compact && !item.floating" class="os-menu-item" @select="emit('float', item.key)">
                    <Maximize2 :size="16" /> 浮窗打开
                  </DropdownMenuItem>
                  <DropdownMenuItem class="os-menu-item" @select="emit('retain', item.key)">
                    <PinOff v-if="item.retained" :size="16" /><Pin v-else :size="16" />
                    {{ item.retained ? '取消保留' : '保留任务' }}
                  </DropdownMenuItem>
                  <DropdownMenuItem v-if="!item.minimized" class="os-menu-item" @select="emit('minimize', item.key)">
                    <Minus :size="16" /> 最小化
                  </DropdownMenuItem>
                  <DropdownMenuItem class="os-menu-item os-menu-item--danger" @select="emit('close', item.key)">
                    <X :size="16" /> 关闭任务
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenuPortal>
            </DropdownMenuRoot>
            <button v-if="!compact" type="button" class="task-control" :aria-label="'关闭任务' + app.label"
              @click="emit('close', item.key)"><X :size="20" /></button>
          </header>
          <button type="button" class="task-preview" data-task-preview :aria-label="'恢复' + app.label"
            :data-minimized="item.minimized" :data-current="item.key === activeKey"
            @click="onPreviewClick($event, item.key)"
            @pointerdown="onSwipeStart" @pointermove="swipe.move" @pointerup="swipe.end"
            @pointercancel="swipe.cancel" @lostpointercapture="swipe.cancel">
            <Transition name="task-preview-scene" :css="compact">
              <span :key="compact ? item.key : 'content'" class="task-preview-scene" aria-hidden="true">
                <span class="task-preview-bar"><AppIcon :icon="app.icon" :art="app.art" />{{ app.label }}</span>
                <span class="task-preview-content">
                  <strong v-if="preview?.heading">{{ preview.heading }}</strong>
                  <span v-for="line in preview?.lines" :key="line">{{ line }}</span>
                  <AppIcon v-if="!preview?.heading && !preview?.lines.length" :icon="app.icon" :art="app.art" />
                </span>
              </span>
            </Transition>
          </button>
        </article>
      </div>

      <nav v-if="compact && tasks.length > 1" class="task-switcher" aria-label="切换任务预览">
        <button v-for="{ item, app } in tasks" :key="item.key" class="task-control"
          :aria-pressed="item.key === selectedKey" type="button" @click="selectTask(item.key)">{{ app.label }}</button>
      </nav>
    </div>

    <div class="task-overview-footer">
      <button type="button" class="task-control task-bulk-close" :disabled="!canClose" @click="emit('closeUnretained')">
        {{ hasRetained ? '关闭其他任务' : '关闭全部' }}
      </button>
    </div>
  </section>
</template>
