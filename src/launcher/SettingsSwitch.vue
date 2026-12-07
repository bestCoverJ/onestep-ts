<script setup lang="ts">
import { useId } from 'vue'

const props = defineProps<{ label: string; description?: string; checked: boolean; disabled?: boolean }>()
const emit = defineEmits<{ change: [checked: boolean] }>()
const id = useId()

function change(event: Event) {
  const input = event.target as HTMLInputElement
  const checked = input.checked
  input.checked = props.checked
  emit('change', checked)
}
</script>

<template>
  <label class="settings-option settings-option--switch">
    <span class="settings-copy">
      <strong class="settings-label" :id="id + '-label'">{{ label }}</strong>
      <span v-if="description" class="settings-help" :id="id + '-description'">{{ description }}</span>
    </span>
    <span class="settings-switch">
      <input type="checkbox" role="switch" :aria-labelledby="id + '-label'"
        :aria-describedby="description ? id + '-description' : undefined" :checked="checked" :disabled="disabled"
        @change="change" />
      <span aria-hidden="true"></span>
    </span>
  </label>
</template>
