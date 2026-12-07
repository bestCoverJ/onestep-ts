<script setup lang="ts" generic="Value extends string">
import { useId } from 'vue'

defineProps<{ label: string; value: Value; options: Record<Value, string>; disabled?: boolean }>()
const emit = defineEmits<{ change: [value: Value] }>()
const name = useId()
</script>

<template>
  <div class="settings-option">
    <strong class="settings-label" :id="name + '-label'">{{ label }}</strong>
    <div class="settings-segments settings-control" role="radiogroup" :aria-labelledby="name + '-label'"
      :style="{ '--settings-segment-count': Object.keys(options).length }">
      <label v-for="(text, option) in options" :key="option">
        <input type="radio" :name="name" :value="option" :checked="value === option" :disabled="disabled"
          @change="emit('change', option as Value)" />
        <span>{{ text }}</span>
      </label>
    </div>
  </div>
</template>
