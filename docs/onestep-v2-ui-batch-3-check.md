# OneStep V2 UI 第 3 批验收

2026-11-26 · Windows · Node 24.14.1 · Edge · Vite 生产预览

覆盖 OpenSpec 5.11–5.15。Edge 在独立本机预览地址使用人工构造的收藏数据和仓库插件示例包。 [OpenSpec 任务](../openspec/changes/rebuild-onestep-launcher/tasks.md#5-ui-专项开发) · [第 2 批验收](onestep-v2-ui-batch-2-check.md)

## Penpot 对照

通过 Penpot MCP 读取系统设置、收藏夹与弹窗、插件市场的画板和代表性图层。实装采用共用 228 px 侧栏，与 AC01 的分类与分隔线对齐。收藏与市场共享该尺寸，方便三种窗口使用同一套内容导航。

| 区域 | 画板 | 实装 |
| --- | --- | --- |
| 系统设置 | [AC01 PC 外观](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=dec37811-0550-8097-8009-00005c679475&board-id=dec37811-0550-8097-8009-00005c8c2b93) · [AC03 APP 分类](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=dec37811-0550-8097-8009-00005c679475&board-id=dec37811-0550-8097-8009-00006dab2ad8) | 五个分类共用系统设置窗口。APP 从分类进入详情，再返回原分类，返回栏位于正文滚动区上方。 [APP 设置截图](assets/ui-batch-3/app-settings.jpg) |
| 收藏夹 | [KF04 PC 顺序子菜单](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=3fd464d1-aaf9-808b-8009-00b282eaa129&board-id=3fd464d1-aaf9-808b-8009-00b2a272e342) · [KF07 APP 操作单](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=3fd464d1-aaf9-808b-8009-00b282eaa129&board-id=3fd464d1-aaf9-808b-8009-00b3c97d82ff) | 使用已有收藏数据实现分组、过滤、编辑与同组排序。APP 操作单按钮高度至少 44 px。 [PC 双栏](assets/ui-batch-3/pc-collections.jpg) · [APP 操作单](assets/ui-batch-3/app-sheet.jpg) |
| 插件市场 | [P01 发现](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=37d7970b-3147-8066-8008-fe79db37a4b3&board-id=37d7970b-3147-8066-8008-fe79db67a49b) · [P02 已安装](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=37d7970b-3147-8066-8008-fe79db37a4b3&board-id=37d7970b-3147-8066-8008-fe79dd97210b) · [P03 本机导入](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=37d7970b-3147-8066-8008-fe79db37a4b3&board-id=37d7970b-3147-8066-8008-fe79e1ec69b0) · [P08 目录离线](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=37d7970b-3147-8066-8008-fe79db37a4b3&board-id=37d7970b-3147-8066-8008-fe79f7ba10a3) | 发现、已安装、本机导入共用分类导航与原有包校验。市场的备份入口深链到系统设置。 |

## Edge 操作记录

- PC 使用窗口右下角手柄实际拖动和用 Shift 加方向键缩放，验证内容区跨过 720 px 后切换布局。随后固定窗口其他条件，复测 720.00 px 为双栏、719.00 px 为单列。往返后保留「设计与开发」、筛选 `example.com`，侧栏和正文滚动分别保持约 204 px 与 286 px。侧栏分隔线连接标题栏与窗口底边。
- 系统设置支持内部深链及 `/#/?settings=plugins&plugin=onestep.weather` 形式的地址。Edge 验证同一窗口定位天气插件，APP 从小组件返回后焦点落在原分类。桌面与 Dock 中排序和取消固定生效，系统设置的数据与备份复用现有工作区备份操作。小组件页已有可用项和固定状态，实例编辑按下一批实施。
- PC 右键和 Shift+F10 打开菜单，方向键进入顺序子菜单。Esc 先回「调整顺序」，第二次回对应收藏。Tab 与 Shift+Tab 沿原触发处的顺序继续。Naive UI 编辑表单在 Reka 对话框内初始聚焦名称，支持焦点循环、错误行内宣布、校验后聚焦网址、保存与取消。
- APP 更多与触控长按打开同一操作单。长按 520 ms 后抬手打开，移动超过 10 px 则按滚动手势处理。Edge 验证长按后焦点在「打开链接」，取消后回到原收藏。390 px 单列和 320 px 下的操作单均验证，320 px 操作单左右各留 14 px。
- 删除确认初始聚焦「取消」。删除成功依次验证同组下一条、上一条和「添加链接」。并发修改夹具触发事务校验失败，原收藏保留，错误在弹窗内宣布并接管焦点，取消后回原收藏。
- Edge 中将精选目录请求模拟为离线，市场展示重试入口，已安装仍有六个系统插件。通过文件输入提交项目的示例 ZIP，显示「开发文档」本地包的校验预览，取消后返回导入页。
- ESLint、Vue 类型检查、Vitest 31 项、Vite 生产构建与 OpenSpec 严格校验通过。
