## Why

桌面移动需要进入编辑页并点击空位，应用与设置重复，卡片经常丢失入口上下文。按 [第三版评审](../../../docs/onestep-os-experience-review.md) 将添加缩短到两次点击、移动缩短到一次拖放，统一六个系统应用在 PC 和窄屏的行为。

## What Changes

- 桌面直接放置、交换、撤销，保留旧坐标和开放插件。
- 统一时钟表盘、六种卡片的内容与启动目标，系统设置独占偏好写入。
- 统一窗口几何、任务摘要、焦点恢复与市场职责。

## Capabilities

### New Capabilities

- `os-workspace`：桌面、卡片、应用设置和窗口交互。

### Modified Capabilities

无已归档基线变更。

## Impact

Vue 启动器、系统插件、IndexedDB 校验、备份兼容与前端测试。保留原数据键，无服务端依赖。
