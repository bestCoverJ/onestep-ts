# OneStep V2 UI 第 2 批验收

2026-11-26 · Windows · Node 24 · Edge 158 · Vite 生产预览

覆盖 OpenSpec 5.7–5.10。验证使用收藏夹与插件市场。 [OpenSpec 任务](../openspec/changes/rebuild-onestep-launcher/tasks.md#5-ui-专项开发) · [第 1 批验收](onestep-v2-ui-batch-1-check.md)

## Penpot 和 Edge 对照

开发前通过 Penpot MCP 读取画板及图层，导出 WD35、WM31、WM36 核对层级与间距。Edge 截图来自本机生产预览，截图时临时收起了浏览器翻译扩展的悬浮控件。

| 场景 | 画板 | 生产预览 |
| --- | --- | --- |
| PC 窗口概览 | [WD35](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=86cc12ba-e553-80f9-8008-fe86ab26abde&board-id=420e6c7c-ec24-802b-8008-ff7997911af9) | 1280 × 800。并排预览约 452 × 367 px，Dock 保持可用。预览高亮当前窗口。 [PC 截图](assets/ui-batch-2/pc-overview.jpg) |
| APP 多任务 | [WM28 入口](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=86cc12ba-e553-80f9-8008-fe86ab26abde&board-id=420e6c7c-ec24-802b-8008-ff7785433606) · [WM31 菜单](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=86cc12ba-e553-80f9-8008-fe86ab26abde&board-id=420e6c7c-ec24-802b-8008-ff77ba03ee4b) | 390 × 844。焦点预览约 253 × 431 px，邻近任务露出边缘。当前任务可通过卡片、选签或方向键操作。 [APP 深色截图](assets/ui-batch-2/app-tasks.jpg) |
| APP 浮窗 | [WM36](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=86cc12ba-e553-80f9-8008-fe86ab26abde&board-id=420e6c7c-ec24-802b-8008-ff78328fcb4b) | 390 × 844 下初始浮窗 255 × 460 px，标题栏与内容分离。320 × 570 下高度收至 421 px，窗口保持在工作区内。 [浮窗截图](assets/ui-batch-2/app-floating.jpg) |

窗口预览读取现有界面的标题及内容摘要，状态体现当前、最小化和保留。首批收藏界面及市场内容继续使用已实现的业务视图。任务概览隐藏后台内容时暂停专用请求。

## 交互结果

- PC 打开收藏与市场，切换时只有一个当前窗口，Dock 运行项保持原顺序。市场拖动后的位置为 (399, 171)，最大化还原、最小化后点 Dock 均恢复原位置。关闭任务会清除 Dock 状态，固定项继续保留。
- 两端横条支持点击及键盘 Enter。PC 测量交互区为 176 × 32 px，APP 为 176 × 38 px。横条上移至少 34 px，且垂直位移至少为横向位移的 1.35 倍，才触发上拖。Edge 实测横拖、短拖及拖动后回原点均保持原视图。APP 真正使用 Edge 触控仿真事件验证上滑。
- APP 卡片横滑达到 44 px 时切换，向上滑动达到 52 px 时关闭对应任务。卡片、两侧预览、应用选签和任务菜单提供点击入口，左右方向键可切换预览。视口和安全区约束浮窗。浮窗拖到 (64, 180) 后，最小化与恢复得到相同的 255 × 460 px 几何，展开回到全屏内容。
- 收藏夹保留后，批量按钮变为「关闭其他任务」，只关闭市场。仅剩保留任务或没有窗口时，批量操作禁用。Edge 验证第一个 Esc 退出任务菜单并回到该菜单触发按钮，第二个 Esc 退出概览并归还入口焦点。
- 在 Edge 中暂停市场目录请求后，最小化窗口及打开概览均触发 `net::ERR_ABORTED`。恢复窗口会重新请求目录并显示精选插件。窗口、保留和浮窗位置均属于当前标签页会话。
- 本机 ESLint、Vue 类型检查、Vitest 31 项、Vite 生产构建、OpenSpec 严格校验均通过。

## 字体与首屏

生产版继续按 `Inter, "Noto Sans SC", system-ui, "Microsoft YaHei", sans-serif` 使用本机可用字体。Edge 禁用缓存的干净桌面实测无字体请求，JavaScript 传输正文 84.76 kB，CSS 7.82 kB。统计同源成功响应的 `encodedBodySize`，以十进制单位表示。市场、收藏及系统插件视图保持按需加载。

可通过 Google Fonts CSS v2 请求 Inter 和 Noto Sans SC 的可变字重。Edge 本机单次冷缓存试验中，两族字重 400–750 的 CSS 返回 HTTP 200，传输约 31.7 kB，约 4.2 秒到达。短中文标签和 Latin 样本文字触发 9 个字体请求，后续 4 秒内未全部加载完成。临时样式已移除，本轮保留零字体下载。 [Google Fonts CSS v2](https://developers.google.com/fonts/docs/css2)

如果后续需要让各设备呈现相同字形，可以从站点自己的 CDN 同源分发 WOFF2。Inter 可先提供 Latin 子集，Noto Sans SC 可按 `unicode-range` 分片，并用 `font-display: optional` 保留系统字体首帧。上线前可比较目标网络的冷缓存和热缓存。 [Web 字体性能指南](https://web.dev/learn/performance/optimize-web-fonts)
