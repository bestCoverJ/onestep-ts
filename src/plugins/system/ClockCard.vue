<script setup lang="ts">
import { computed } from 'vue'
import { useWidgetOptions } from '@/launcher/widgetContext'
import { useClock } from './clock'

const options = useWidgetOptions()
const { now, time, date } = useClock(computed(() => options?.value.clock12))
const hands = computed(() => ({
  '--hour-hand': (now.value.getHours() * 30 + now.value.getMinutes() / 2) + 'deg',
  '--minute-hand': now.value.getMinutes() * 6 + 'deg',
}))
</script>
<template>
  <div class="widget-clock">
    <span class="widget-clock-face" :style="hands" aria-hidden="true"><i></i><b></b></span>
    <span><strong>{{ time }}</strong><small>{{ date }}</small></span>
  </div>
</template>
