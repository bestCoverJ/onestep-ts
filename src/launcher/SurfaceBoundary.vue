<script setup lang="ts">
import { computed, onErrorCaptured, provide, ref } from 'vue'
import { surfaceVisibility, useSurfaceVisibility } from '@/plugins/visibility'

const props = withDefaults(defineProps<{ visible?: boolean }>(), { visible: true })
const parentVisible = useSurfaceVisibility()
provide(surfaceVisibility, computed(() => parentVisible.value && props.visible))

const failed = ref(false)
onErrorCaptured(() => {
  failed.value = true
  return false
})
</script>

<template>
  <p v-if="failed" class="surface-status" role="alert">此视图运行异常。可关闭后重试。</p>
  <slot v-else />
</template>
