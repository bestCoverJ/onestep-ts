<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, provide, ref, watch } from 'vue'
import { usePreferredReducedMotion } from '@vueuse/core'
import { ChevronLeft, Maximize2, Minimize2, Minus, X } from 'lucide-vue-next'
import { canSplitWindow, fitWindow, windowPreset, windowPresets } from './windowGeometry'
import AppIcon from './AppIcon.vue'
import { compactWindowKey, sessionKey } from './contract'
import type { AppIcon as IconName, TaskPreview, WindowSize } from './contract'
import type { WorkspaceWindow } from './workspace'
import { surfaceVisibility, useSurfaceVisibility } from '@/plugins/visibility'

const props = defineProps<{
  windowState: WorkspaceWindow
  label: string
  icon: IconName
  art?: Blob
  active: boolean
  compact: boolean
  layer: number
  visible: boolean
}>()
const parentVisible = useSurfaceVisibility()
const reducedMotion = usePreferredReducedMotion()
provide(surfaceVisibility, computed(() => props.visible && parentVisible.value))
provide(sessionKey, props.windowState)
provide(compactWindowKey, computed(() => props.compact))
const emit = defineEmits<{
  focus: []
  move: [point: { x: number; y: number }]
  resize: [size: WindowSize]
  minimize: []
  maximize: []
  close: []
  back: []
}>()

const floating = computed(() => props.compact && props.windowState.floating)
const maximized = computed(() => !props.compact && props.windowState.maximized)
const position = computed(() => floating.value ? props.windowState.floatPosition : props.windowState)
const preset = computed(() => windowPreset(props.windowState.key))
const minimum = computed(() => {
  const base = preset.value.minimum
  // Keep at least one suggestion visible after a manual resize.
  const height = Math.min(props.windowState.contentHeight ?? 0, 232)
  return height > base.height ? { ...base, height } : base
})
const size = computed(() => {
  const initial = preset.value.initial
  const target = props.windowState.size ?? { ...initial, height: props.windowState.contentHeight ?? initial.height }
  return fitWindow(target, minimum.value)
})
const frame = ref<HTMLElement>()
const content = ref<HTMLElement>()
let lastFocus: HTMLElement | undefined
let drag: { id: number; x: number; y: number; start: {x:number; y:number} } | undefined
const snap = ref<'left'|'right'>()
let restore: {x:number; y:number; size: WindowSize} | undefined
function escapeDrag(e: KeyboardEvent) {
  if (e.key !== 'Escape' || !drag) return
  e.preventDefault()
  e.stopPropagation()
  emit('move',drag.start)
  drag = undefined
  snap.value = undefined
  window.removeEventListener('keydown',escapeDrag,true)
}
onBeforeUnmount(() => window.removeEventListener('keydown',escapeDrag,true))
let resizeDrag: { id: number; x: number; y: number; width: number; height: number } | undefined
let geometryMotion: Animation | undefined
let geometryVersion = 0

function stopGeometryMotion() {
  geometryVersion++
  geometryMotion?.cancel()
  geometryMotion = undefined
}

function animateMode(update: () => void) {
  const node = frame.value
  const from = props.visible && reducedMotion.value !== 'reduce' ? node?.getBoundingClientRect() : undefined
  stopGeometryMotion()
  const version = geometryVersion
  update()
  if (!node || !from?.width || !from.height || !node.animate) return
  void nextTick(() => {
    if (version !== geometryVersion || !props.visible) return
    const to = node.getBoundingClientRect()
    if (!to.width || !to.height) return
    const dx = from.left - to.left
    const dy = from.top - to.top
    const sx = from.width / to.width
    const sy = from.height / to.height
    if (!dx && !dy && sx === 1 && sy === 1) return
    const easing = getComputedStyle(node).getPropertyValue('--motion-spring').trim()
    geometryMotion = node.animate([
      { transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`, transformOrigin: 'top left' },
      { transform: 'none', transformOrigin: 'top left' },
    ], { duration: 300, easing: easing || 'ease-out' })
  })
}

watch([reducedMotion, () => props.visible], ([motion, visible]) => {
  if (motion === 'reduce' || !visible) stopGeometryMotion()
})
onBeforeUnmount(stopGeometryMotion)

function rememberFocus(event: FocusEvent) {
  if (event.target instanceof HTMLElement && event.target !== frame.value) lastFocus = event.target
  emit('focus')
}

function startDrag(event: PointerEvent) {
  if (!frame.value || (props.compact && !floating.value) || maximized.value || event.button !== 0) return
  if (event.target instanceof Element && event.target.closest('button')) return
  if (!(event.currentTarget instanceof HTMLElement)) return
  stopGeometryMotion()
  window.addEventListener('keydown',escapeDrag,true)
  drag = {
    start: { x:frame.value.offsetLeft,y:frame.value.offsetTop },
    id: event.pointerId,
    x: event.clientX - frame.value.offsetLeft,
    y: event.clientY - frame.value.offsetTop,
  }
  event.currentTarget.setPointerCapture(event.pointerId)
}

function dragWindow(event: PointerEvent) {
  if (!drag || drag.id !== event.pointerId || !frame.value?.offsetParent) return
  const area = frame.value.offsetParent
  const canSnap = !props.compact && canSplitWindow({ width: area.clientWidth, height: area.clientHeight }, minimum.value)
  snap.value = !canSnap ? undefined : event.clientX <= 18 ? 'left' : event.clientX >= innerWidth - 18 ? 'right' : undefined
  const maxX = Math.max(8, area.clientWidth - frame.value.offsetWidth - 8)
  const maxY = Math.max(8, area.clientHeight - frame.value.offsetHeight - 8)
  emit('move', {
    x: Math.max(8, Math.min(maxX, event.clientX - drag.x)),
    y: Math.max(8, Math.min(maxY, event.clientY - drag.y)),
  })
}

function stopDrag(event: PointerEvent) {
  if (drag?.id !== event.pointerId) return
  const area = frame.value?.offsetParent
  if (event.type !== 'pointerup') emit('move',drag.start)
  else if (area && snap.value) {
    restore ??= { ...drag.start, size:size.value }
    const width = (area.clientWidth - 24)/2
    emit('resize',{ width, height:area.clientHeight-16 })
    emit('move',{x:snap.value === 'left' ? 8 : 16+width, y:8})
  } else if (restore) {
    emit('resize',restore.size)
    restore = undefined
  }
  drag = undefined
  snap.value = undefined
  window.removeEventListener('keydown',escapeDrag,true)
}

function resizeTo(width: number, height: number) {
  const node = frame.value
  const area = node?.offsetParent
  if (!node || !area) return
  const maxWidth = area.clientWidth - node.offsetLeft - 8
  const maxHeight = area.clientHeight - node.offsetTop - 8
  restore = undefined
  emit('resize', fitWindow({ width, height }, minimum.value, { width: maxWidth, height: maxHeight }))
}

function startResize(event: PointerEvent) {
  if (!frame.value || event.button !== 0 || !(event.currentTarget instanceof HTMLElement)) return
  stopGeometryMotion()
  const rect = frame.value.getBoundingClientRect()
  resizeDrag = { id: event.pointerId, x: event.clientX, y: event.clientY, width: rect.width, height: rect.height }
  event.currentTarget.setPointerCapture(event.pointerId)
  emit('focus')
}

function resizeWindow(event: PointerEvent) {
  if (resizeDrag?.id !== event.pointerId) return
  resizeTo(resizeDrag.width + event.clientX - resizeDrag.x, resizeDrag.height + event.clientY - resizeDrag.y)
}

function stopResize(event: PointerEvent) {
  if (resizeDrag?.id === event.pointerId) resizeDrag = undefined
}

function resizeByKey(event: KeyboardEvent) {
  const step = event.shiftKey ? 1 : 12
  const widths: Record<string, number> = { ArrowLeft: -step, ArrowRight: step }
  const heights: Record<string, number> = { ArrowUp: -step, ArrowDown: step }
  if (!Object.hasOwn(widths, event.key) && !Object.hasOwn(heights, event.key)) return
  event.preventDefault()
  stopGeometryMotion()
  const rect = frame.value?.getBoundingClientRect()
  if (!rect) return
  resizeTo(rect.width + (widths[event.key] ?? 0), rect.height + (heights[event.key] ?? 0))
}

function focus() {
  if (lastFocus?.isConnected && lastFocus.getClientRects().length) lastFocus.focus({ preventScroll: true })
  else frame.value?.focus({ preventScroll: true })
}

function readPreview(): TaskPreview {
  if (props.windowState.dirty) return { heading: '有未保存的内容', lines: [] }
  const summary = content.value?.querySelector<HTMLElement>('[data-summary]')?.dataset.summary
  if (summary) return { heading: summary, lines: [] }
  const heading = content.value?.querySelector('h3')?.textContent?.trim() ?? ''
  const elements = content.value?.querySelectorAll('h4, .app-list-row .row-copy strong, .workspace-note, .empty-bookmarks p, [role="status"]')
  const lines = [...new Set(Array.from(elements ?? [], (element) =>
    (element.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 120)).filter(Boolean))].slice(0, 5)
  return { heading: heading === props.label ? '' : heading, lines: lines.filter(line => line !== props.label && line !== heading).slice(0,2) }
}

defineExpose({ focus, readPreview, animateMode })
</script>

<template>
  <section
    ref="frame"
    class="app-window"
    :inert="!visible"
    :data-minimized="windowState.minimized"
    :class="{ 'app-window--active': active, 'app-window--maximized': maximized, 'app-window--navigation': windowPresets[windowState.key],
      'app-window--floating': floating }"
    :style="{ '--window-x': (position?.x ?? 12) + 'px', '--window-y': (position?.y ?? 12) + 'px',
      '--window-target-width': size.width + 'px', '--window-target-height': size.height + 'px', zIndex: layer }"
    role="dialog"
    :aria-label="label"
    tabindex="-1"
    @pointerdown="emit('focus')"
    @focusin="rememberFocus"
  >
    <Teleport to=".window-layer"><div v-if="snap" class="window-snap" :style="{left: snap === 'left' ? '8px' : 'calc(50% + 4px)'}"></div></Teleport>
    <header
      class="window-bar"
      @dblclick="!compact && !($event.target as Element).closest('button') && emit('maximize')"
      @pointerdown="startDrag"
      @pointermove="dragWindow"
      @pointerup="stopDrag"
      @pointercancel="stopDrag"
      @lostpointercapture="stopDrag"
    >
      <button
        v-if="compact && !floating"
        class="icon-button"
        type="button"
        aria-label="返回桌面"
        @click="emit('back')"
      ><ChevronLeft :size="21" /></button>
      <AppIcon :icon="icon" :art="art" />
      <h2>{{ label }}</h2>
      <div class="window-controls">
        <button
          v-if="!compact || floating"
          class="icon-button"
          type="button"
          :aria-label="'最小化' + label"
          @click="emit('minimize')"
        ><Minus :size="17" /></button>
        <button
          v-if="!compact || floating"
          class="icon-button"
          type="button"
          :aria-label="(floating ? '展开' : maximized ? '还原' : '最大化') + label"
          @click="emit('maximize')"
        >
          <Minimize2 v-if="maximized" :size="15" />
          <Maximize2 v-else :size="15" />
        </button>
        <button class="icon-button window-close" type="button" :aria-label="'关闭' + label" @click="emit('close')">
          <X :size="18" />
        </button>
      </div>
    </header>
    <div ref="content" class="window-content"><slot /></div>
    <button v-if="!compact && !maximized" type="button" class="window-resize"
      :aria-label="'调整' + label + '窗口大小'" aria-description="使用方向键调整，按住 Shift 可逐像素调整"
      @keydown="resizeByKey" @pointerdown.stop="startResize" @pointermove="resizeWindow"
      @pointerup="stopResize" @pointercancel="stopResize" @lostpointercapture="stopResize">
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path d="M2 13 13 2M8 13l5-5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
      </svg>
    </button>
  </section>
</template>
