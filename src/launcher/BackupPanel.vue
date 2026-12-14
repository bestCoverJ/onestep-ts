<script setup lang="ts">
import { useBookmarks } from '@/plugins/bookmarkStore'
import { computed, nextTick, ref, shallowRef } from 'vue'
import { backupLimit, createBackup, readBackup, restoreBackup } from '@/plugins/backup'
import type { WorkspaceBackup } from '@/plugins/backup'
import { useWorkspace } from './workspace'

const workspace = useWorkspace()
const preview = shallowRef<WorkspaceBackup>()
const bookmarks = useBookmarks()
const missing = computed(() => preview.value?.layout.desktop.pages.flatMap(page => page.items)
  .filter(item => item.kind === 'widget' && !workspace.allWidgets.some(widget => widget.key === item.key)) ?? [])
const fileInput = ref<HTMLInputElement>()
const previewHeading = ref<HTMLElement>()
const feedback = ref<HTMLElement>()
const status = ref('')
const busy = ref(false)
const failed = ref(false)

function showMessage(message: string, error = false, focus = false) {
  status.value = message
  failed.value = error
  if (focus) void nextTick(() => feedback.value?.focus())
}

async function download() {
  if (busy.value) return
  busy.value = true
  status.value = ''
  try {
    await workspace.waitForLayout()
    const data = await createBackup(workspace.preferences)
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    if (blob.size > backupLimit) throw new Error('工作区超过单份备份的体积上限。')
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'onestep-workspace-' + new Date().toISOString().slice(0, 10) + '.json'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    showMessage('已生成工作区备份。')
  } catch (error) {
    showMessage(error instanceof Error ? error.message : '导出失败。', true)
  } finally {
    busy.value = false
  }
}

async function choose(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file || busy.value) return
  preview.value = undefined
  status.value = ''
  busy.value = true
  try {
    if (file.size > backupLimit) throw new Error('备份文件超过 16 MiB。')
    preview.value = readBackup(await file.text())
    void nextTick(() => previewHeading.value?.focus())
  } catch (error) {
    showMessage(error instanceof SyntaxError ? '备份文件不是有效 JSON。'
      : error instanceof Error ? error.message : '无法读取备份。', true, true)
  } finally {
    busy.value = false
  }
}

function cancel() {
  preview.value = undefined
  status.value = ''
  void nextTick(() => fileInput.value?.focus())
}

async function restore() {
  if (!preview.value || busy.value) return
  busy.value = true
  status.value = ''
  try {
    await workspace.waitForLayout()
    await restoreBackup(preview.value)
    await workspace.refreshLayout()
    preview.value = undefined
    showMessage('工作区已恢复。', false, true)
  } catch {
    showMessage('恢复失败，请检查本地存储后重试。', true, true)
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <section class="workspace-app settings-backup-panel" aria-label="工作区备份">
    <h4 class="plugin-title">工作区备份</h4>
    <ul class="backup-contents">
      <li>收藏及分组</li>
      <li>桌面页、固定入口与小组件</li>
      <li>外观、插件偏好与记录开关</li>
    </ul>
    <div class="plugin-actions">
      <button class="secondary-button" type="button" :disabled="busy" @click="download">导出工作区</button>
      <label class="upload-field">导入备份
        <input ref="fileInput" type="file" accept=".json,application/json" :disabled="busy" @change="choose" />
      </label>
    </div>
    <div v-if="preview" class="plugin-preview">
      <h5 ref="previewHeading" tabindex="-1">备份预览</h5>
      <p>备份含 {{ preview.bookmarks.length }} 条收藏、{{ preview.layout.desktop.pages.length }} 页桌面、
        {{ preview.layout.desktop.pages.reduce((count, page) => count + page.items.length, 0) }} 个桌面项目、
        {{ preview.layout.pins.length }} 个 Dock 固定位置和系统设置。</p>
      <p>当前有 {{ bookmarks.rows.length }} 条收藏、{{ workspace.preferences.desktop.pages.length }} 页桌面、
        {{ workspace.preferences.desktop.pages.reduce((n,p) => n+p.items.length,0) }} 个桌面项目、{{ workspace.preferences.pins.length }} 个固定位置。</p>
      <p v-if="missing.length">本机缺少 {{ missing.length }} 张卡片所需的插件。{{ [...new Set(missing.map(row => row.key.split(':')[0]))].join('、') }}</p>
      <p>恢复会替换当前工作区的这些内容。</p>
      <div class="plugin-actions">
        <button class="primary-button" type="button" :disabled="busy" @click="restore">确认恢复</button>
        <button class="secondary-button" type="button" :disabled="busy" @click="cancel">取消</button>
      </div>
    </div>
    <p v-if="status" ref="feedback" class="workspace-note" :class="{ 'error-note': failed }" tabindex="-1"
      :role="failed ? 'alert' : 'status'">{{ status }}</p>
    <p v-else-if="workspace.layoutError" class="workspace-note" role="status">{{ workspace.layoutError }}</p>
  </section>
</template>
