# OneStep V2 UI 第 4 批验收

2026-11-26 · Windows · Node 24.14.1 · Microsoft Edge · Vite 生产预览

覆盖 OpenSpec 5.16–5.20。浏览器使用本机预览两个独立来源和人工构造的工作区数据。 [OpenSpec 任务](../openspec/changes/rebuild-onestep-launcher/tasks.md#5-ui-专项开发)

## Penpot 对照

开发前通过 Penpot MCP 读取桌面编辑、组件库、桌面分页及放置状态画板，并检查网格、卡片尺寸、面板与按钮图层。

| 区域 | 画板 | 实装 |
| --- | --- | --- |
| 桌面编辑与分页 | [WD19 PC 编辑](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=86cc12ba-e553-80f9-8008-fe86ab26abde&board-id=f94f01a4-d478-80e5-8008-ff666d8b7e98) · [WM13 APP 分页](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=86cc12ba-e553-80f9-8008-fe86ab26abde&board-id=f94f01a4-d478-80e5-8008-ff7180f7a794) | 「全部程序 → 编辑桌面」进入草稿。通过页码、加号和缩略图选页或建页。桌面项目支持取消、完成、移动、移除和撤销。 |
| 组件库 | [WD22 PC 组件库](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=86cc12ba-e553-80f9-8008-fe86ab26abde&board-id=f94f01a4-d478-80e5-8008-ff720c55e9fe) · [WM15 APP 组件库](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=86cc12ba-e553-80f9-8008-fe86ab26abde&board-id=f94f01a4-d478-80e5-8008-ff718bc0be12) | 1280 px 下右侧面板约 542 × 682 px。390 px 下 APP 底部面板约 368 × 686 px，左右各留 11 px，底部保留 8 px 安全间距。两种面板与系统设置共用实际卡片预览。 |
| 网格及卡片 | [WD17 PC 布局](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=86cc12ba-e553-80f9-8008-fe86ab26abde&board-id=f94f01a4-d478-80e5-8008-ff664942bee0) · [WM24 APP 放置](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=86cc12ba-e553-80f9-8008-fe86ab26abde&board-id=f94f01a4-d478-80e5-8008-ff72b1733736) · [WG03 小组件样例](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=091ce516-70d8-80f5-8008-fff4f5300ca8&board-id=091ce516-70d8-80f5-8008-fff58fd72e91) | PC 11 列、APP 4 列。时钟和天气默认方卡，一言默认通栏短卡，最近打开默认宽卡。仅兼容位置可选，卡片角上提供移除入口。 |

## Edge 操作记录

- 从启动器建立空白页，通过缩略图选择目标页，在编辑态添加时钟、天气、一言及最近打开。两张时钟分别显示 12 小时制和 24 小时制。APP 触控移动卡片时只更新 APP 坐标，PC 原坐标保持。将方卡调整为宽卡、选取兼容格位并保存，刷新后尺寸和位置仍在。更改时钟格式后取消编辑，已保存选项继续生效。
- 验证 PC 右键、APP 触控长按、短按和菜单「打开」。长按抬手只打开菜单。APP 的触控放置按钮可确认高亮空位。桌面快捷方式移除后，Dock 固定仍在。撤销恢复桌面快捷方式，卡片角标移除也可以撤销。
- 系统设置的小组件库可选第 1 页、为天气选上海并提交。第 2 页的天气沿用独立北京配置。模拟上海请求挂起和北京请求失败，实际看到加载、过期缓存、观测时间和失败反馈。切换到其他桌面页或启动器时，时钟停止计时，挂起的天气请求被取消。320 px 下组件库可以纵向滚动，页面宽度保持 320 px，添加按钮为 44 px。
- 同一预览来源写入旧布局并刷新，历史卡片按顺序获得稳定 `legacy:` 实例 ID，旧 Dock 项仍显示。双标签页分别打开编辑，先保存的一页会同步给另一页，旧草稿保存时显示冲突提示。取消后看到已提交布局。
- 本机 Vitest 验证 V1 和旧 V2 备份兼容、重复恢复、并发草稿保护、收藏写入失败时事务回滚、插件停用保留位置、启用恢复、卸载清理。ESLint、Vue 类型检查、Vitest 33 项、Vite 生产构建与 OpenSpec 严格校验通过。

[PC 小组件面板](assets/ui-batch-4/pc-widgets.jpg) · [APP 小组件面板](assets/ui-batch-4/app-widgets.jpg) · [APP 放置状态](assets/ui-batch-4/app-position.jpg)
