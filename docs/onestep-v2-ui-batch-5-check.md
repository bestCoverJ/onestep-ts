# OneStep V2 UI 第 5 批验收

2026-11-26 · Windows · Node 24.14.1 · Microsoft Edge · Vite 生产预览

覆盖 OpenSpec 5.21–5.24。在两个独立的回环地址使用人工构造的工作区和插件包。 [OpenSpec 任务](../openspec/changes/rebuild-onestep-launcher/tasks.md#5-ui-专项开发)

## 画板对照

开发前通过 Penpot MCP 核对 A01–A05、P01–P09 的画板和文字图层。系统插件通过同一个系统设置窗口按插件 ID 定位。市场沿用三类内容导航，安装和更新沿用同一预览区域，新增权限逐条标注。

| 路径 | 实装与画板 |
| --- | --- |
| 收藏、搜索与最近打开 | 原收藏编辑、分组和打开流程保留，收藏分组页提供设置入口。引擎与联想开关共用设置；最近打开显示用途和记录开关。 [A01](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=37d7970b-3147-8066-8008-fe7a5d045114&board-id=37d7970b-3147-8066-8008-fe7a5e208177) · [A02](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=37d7970b-3147-8066-8008-fe7a5d045114&board-id=37d7970b-3147-8066-8008-fe7ae5c6a74e) · [A04](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=37d7970b-3147-8066-8008-fe7a5d045114&board-id=37d7970b-3147-8066-8008-fe7ae9933c90) |
| 天气、时钟与一言 | 天气选择城市和时钟的 12／24 小时制在应用与系统设置同步。一言的刷新、来源和缓存时间位于一言窗口。打开天气设置只加载城市选择，显示实况的天气窗口和小组件负责实况请求。 [A03](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=37d7970b-3147-8066-8008-fe7a5d045114&board-id=37d7970b-3147-8066-8008-fe7ae715dec5) · [PC 设置截图](assets/ui-batch-5/pc-plugin-settings.jpg) |
| 插件市场 | 发现、已安装、导入共用窗口。导入支持文件选择和拖放，预览标明来源、接口、版本和权限。已安装可进入对应设置，开放插件设置可回到市场的对应条目。 [P02](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=37d7970b-3147-8066-8008-fe79db37a4b3&board-id=37d7970b-3147-8066-8008-fe79dd97210b) · [P04](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=37d7970b-3147-8066-8008-fe79db37a4b3&board-id=37d7970b-3147-8066-8008-fe79e4307867) · [P07](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=37d7970b-3147-8066-8008-fe79db37a4b3&board-id=37d7970b-3147-8066-8008-fe79f2cda4d3) · [P09](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=37d7970b-3147-8066-8008-fe79db37a4b3&board-id=37d7970b-3147-8066-8008-fe7b6b46042a) · [APP 更新截图](assets/ui-batch-5/app-update.jpg) |
| 数据与备份 | 市场入口进入系统设置的数据与备份。导出在同一只读事务中取得已保存数据。导入先展示数量和影响范围，再由用户确认事务恢复。 [A05](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=37d7970b-3147-8066-8008-fe7a5d045114&board-id=37d7970b-3147-8066-8008-fe7aec0df282) · [APP 备份截图](assets/ui-batch-5/app-backup.jpg) |

## Edge 回归结果

- **系统入口与设置。** 从启动器打开六个预装插件。网页搜索默认使用必应，输入测试词和按 Enter 前的联想请求为零。经应用跳至系统设置切换百度并启用维基百科联想，原窗口收到选项更新，模拟联想响应出现，Enter 使用所选引擎。最近打开关闭记录后，打开市场未增加记录。另一份配置记录开启时，市场入口出现在最近打开中。
- **天气、一言与时钟。** 应用跳至天气设置并选上海，天气窗口回读变更。离线夹具显示上海上次观测的 16 °C、多云和时间。一言在失败时保留语句、出处链接与缓存时间。时钟切到 12 小时制显示「下午」，最小化和停用后计时器数降为零。从启动器选择停用的时钟回到对应设置，重新启用恢复应用入口。URL `/#/?settings=plugins&plugin=onestep.weather` 定位到天气设置。
- **安装与更新。** 精选包核对版本、来源和摘要后安装，成功聚焦「已安装」对应条目。目录离线时可进入已安装或本地导入。通过拖放事件传入 API v2 测试包，显示接口不兼容。通过文件输入传入本地示例并安装 1.0.0。1.1.0 更新预览标出新增的 `https://vite.dev` 权限。取消和模拟 IndexedDB 更新失败后，已安装数据仍为 1.0.0，旧入口可正常打开。重试成功定位 1.1.0，市场与设置双向定位同一插件。
- **备份与迁移。** 截获导出按钮生成的 JSON，版本为 2，包含当时的搜索引擎和记录开关。损坏 JSON 显示错误。合法备份经预览后确认，在事务尾部模拟写入错误，原收藏、壁纸和时钟格式保持原值。重试恢复后能从收藏窗口打开恢复的链接。另一个回环来源从旧 `localStorage.links` 和旧 IndexedDB 布局启动，生成 `legacy-1` 收藏和稳定卡片实例，刷新后无重复，旧数据保留。
- **双端与可访问性。** 测试 PC 1280 × 800，APP 390 × 844 和 320 × 570。内容区宽度 720 px 为双栏，约 719 px 为单列，来回切换保留天气设置落点。320 px 下备份面板约 280 px，无横向溢出。系统深色外观生效，减少透明度时窗体模糊为 `none`，减少动效时过渡为 0 秒。
- **夹具范围。** 搜索提交与收藏打开记录了浏览器将打开的 URL。天气、一言和联想使用响应夹具。插件与备份使用测试文件调度文件输入和拖放事件，导出文件内容在浏览器中读取。定位授权提示和真实外部请求未作为本轮验收。托管 CI 和 Vercel 发布留待发布阶段确认。

## 首屏资源

Edge 禁用缓存，统计干净配置首次进入桌面的成功同源请求。表中为十进制 kB，传输正文按 `encodedBodySize`。 [第 1 批首屏基线](onestep-v2-ui-batch-1-check.md#首屏资源)

| 资源 | 第 1 批传输正文 | 第 5 批解码正文 | 第 5 批传输正文 |
| --- | ---: | ---: | ---: |
| JavaScript | 81.69 kB | 282.25 kB | 100.31 kB |
| CSS | 6.31 kB | 41.90 kB | 9.99 kB |
| 默认蓝色沙丘 JPEG | 286.59 kB | 286.59 kB | 286.59 kB |
| 系统图标 SVG | 19.45 kB | 123.72 kB | 19.45 kB |
| 下载字体 | 0 | 0 | 0 |

相对第 1 批，首屏 JavaScript 与 CSS 合计增加约 22.30 kB 传输正文。只请求当前壁纸，首屏对外请求为零。天气、时钟、一言、搜索、市场、收藏表单与包校验模块按需加载。字体沿用已配置的本机字体和系统回退。

## 校验与前四批记录

本机 ESLint、Vue 类型检查、Vitest 34 项、Vite 生产构建和 OpenSpec 严格校验均通过。 [第 1 批桌面视觉](onestep-v2-ui-batch-1-check.md) · [第 2 批窗口和多任务](onestep-v2-ui-batch-2-check.md) · [第 3 批内容与焦点](onestep-v2-ui-batch-3-check.md) · [第 4 批桌面编辑](onestep-v2-ui-batch-4-check.md)
