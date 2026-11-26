<script setup lang="ts">
defineProps<{ hour12: boolean; ready: boolean }>()
const emit = defineEmits<{ change: [hour12: boolean] }>()
</script>

<template>
  <label class="labeled-toggle">
    <input type="checkbox" :checked="hour12" :disabled="!ready"
      @change="emit('change', ($event.target as HTMLInputElement).checked)" />
    使用 12 小时制
  </label>
</template>
