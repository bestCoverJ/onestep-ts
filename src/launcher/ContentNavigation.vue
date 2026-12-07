<script setup lang="ts">
import { computed, inject, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ChevronLeft } from 'lucide-vue-next'
import { compactWindowKey } from './contract'
import './content-navigation.css'

defineProps<{ label: string; backLabel: string; hideBack?: boolean }>()
const emit = defineEmits<{ 'detail-visible': [visible: boolean] }>()
const detail = defineModel<boolean>('detail', { default: false })
const compact = inject(compactWindowKey, ref(false))
const root = ref<HTMLElement>()
const rail = ref<HTMLElement>()
const page = ref<HTMLElement>()
const width = ref(0)
const split = computed(() => !compact.value && width.value >= 720)
const showRail = computed(() => split.value || !detail.value)
const showPage = computed(() => split.value || detail.value)
let resizeObserver: ResizeObserver | undefined
let opener: HTMLElement | undefined
let railScroll = 0
let pageScroll = 0

onMounted(() => {
  if (!root.value) return
  width.value = root.value.getBoundingClientRect().width
  resizeObserver = new ResizeObserver(([entry]) => {
    if (entry.contentRect.width > 0) width.value = entry.contentRect.width
  })
  resizeObserver.observe(root.value)
})
onBeforeUnmount(() => resizeObserver?.disconnect())

watch(showPage, (visible) => {
  emit('detail-visible', visible)
  if (visible) void nextTick(() => { if (page.value) page.value.scrollTop = pageScroll })
}, { immediate: true })
watch(showRail, (visible) => {
  if (visible) void nextTick(() => { if (rail.value) rail.value.scrollTop = railScroll })
})

watch(split, (wide) => {
  if (wide) return
  const active = document.activeElement
  if (detail.value && rail.value?.contains(active)) focusHeading()
  if (!detail.value && page.value?.contains(active)) focusRail()
})

function focusHeading() {
  void nextTick(() => page.value?.querySelector<HTMLElement>('[data-content-heading]')?.focus({ preventScroll: true }))
}

function focusRail() {
  void nextTick(() => {
    const selected = rail.value?.querySelector<HTMLElement>('[aria-current="page"], button')
    const target = opener?.isConnected && opener.getClientRects().length
      ? opener : rail.value?.querySelector<HTMLElement>('[aria-current="page"]') ?? selected
    target?.focus({ preventScroll: true })
  })
}

function open(event?: Event, resetScroll = false) {
  opener = event?.currentTarget instanceof HTMLElement ? event.currentTarget : undefined
  detail.value = true
  if (resetScroll) {
    pageScroll = 0
    if (page.value) page.value.scrollTop = 0
  }
  focusHeading()
}

function back() {
  detail.value = false
  focusRail()
}

function setPageScroll(top: number) {
  pageScroll = top
  if (page.value) page.value.scrollTop = top
}
function readPageScroll() { return page.value?.scrollTop ?? pageScroll }

defineExpose({ open, focusHeading, readPageScroll, setPageScroll })
</script>

<template>
  <section ref="root" class="content-navigation" :data-layout="split ? 'split' : 'single'">
    <Transition name="content-rail" :css="!split">
      <nav v-show="showRail" ref="rail" class="content-rail" :aria-label="label" :inert="!showRail"
        @scroll="showRail && (railScroll = ($event.currentTarget as HTMLElement).scrollTop)">
        <slot name="navigation" :split="split" />
      </nav>
    </Transition>
    <Transition name="content-detail" :css="!split">
      <section v-show="showPage" class="content-detail" :inert="!showPage">
        <button v-if="!split && !hideBack" type="button" class="content-back secondary-button" @click="back">
          <ChevronLeft :size="18" aria-hidden="true" /> {{ backLabel }}
        </button>
        <div ref="page" class="content-page" @scroll="showPage && (pageScroll = ($event.currentTarget as HTMLElement).scrollTop)">
          <slot />
        </div>
      </section>
    </Transition>
  </section>
</template>
