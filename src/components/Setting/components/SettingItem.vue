<template>
  <div class="component-setting-item">
    <n-form :model="model" label-placement="left">
      <n-form-item
        v-for="item in formItems"
        :key="item.value"
        :label="item.label"
        :path="item.value"
      >
        <n-input v-if="item.type === 'input'" v-model:value="model[item.value]" />
        <n-select
          v-else-if="item.type === 'select'"
          v-model:value="model[item.value]"
          :options="formOptions[item.value]"
        />
      </n-form-item>
    </n-form>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import searchSetting from '@/components/Search/setting/index.json'

const formOptions = searchSetting.options
type SettingField = keyof typeof formOptions

function isSettingField(value: string): value is SettingField {
  return Object.hasOwn(formOptions, value)
}

const formItems = searchSetting.label.flatMap((item) =>
  isSettingField(item.value) ? [{ ...item, value: item.value }] : [],
)
const model = ref<Partial<Record<SettingField, string | null>>>({})
</script>
