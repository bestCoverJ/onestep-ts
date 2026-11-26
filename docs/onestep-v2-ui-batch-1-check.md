# OneStep V2 UI 第 1 批验收

2026-11-26 · Windows · Node 24.14.1 · Edge 158 · Vite 生产预览

覆盖 OpenSpec 5.1–5.6。用户确认后进入第 2 批。 [OpenSpec 任务](../openspec/changes/rebuild-onestep-launcher/tasks.md#5-ui-专项开发) · [UI 开发指南](onestep-v2-ui-development.md)

## Penpot 图层与 Edge 对照

样式编写前已通过 Penpot MCP 读取四组画板与图层。导出 WD03、WM02、AC01 核对壁纸叠层、图标排布及侧栏。Edge 截图使用站点内容，临时收起了本机翻译扩展的悬浮控件。

| 区域 | 画板与图层 | Edge 实测 |
| --- | --- | --- |
| 基础、材质和图标 | 主题、颜色、焦点、四种透明度样片，以及十枚双配色图标。 [S01](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee3&board-id=37d7970b-3147-8066-8008-fe784c212d33) · [S02](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee3&board-id=37d7970b-3147-8066-8008-fe787c8956e2) · [SV01](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=86cc12ba-e553-80f9-8008-fe8ce8ef8c82&board-id=86cc12ba-e553-80f9-8008-fe8cea164968) · [SV02](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=86cc12ba-e553-80f9-8008-fe8ce8ef8c82&board-id=c81dd607-422b-806a-8008-fea23f137204) · [SV03](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=86cc12ba-e553-80f9-8008-fe8ce8ef8c82&board-id=c722c1e8-c0bc-800d-8008-feb66c255852) · [SV04](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=86cc12ba-e553-80f9-8008-fe8ce8ef8c82&board-id=c722c1e8-c0bc-800d-8008-feb670977fb0) | 设置插件列表 32 px，PC Dock 48 px，PC 抽屉 62 px，APP 抽屉 56 px。切换系统外观后 SVG 符号随主题更新。 |
| PC 桌面与抽屉 | 壁纸、Dock、横条、搜索和两行应用。 [WD01](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=86cc12ba-e553-80f9-8008-fe86ab26abde&board-id=86cc12ba-e553-80f9-8008-fe86d7948bfc) · [WD03](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=86cc12ba-e553-80f9-8008-fe86ab26abde&board-id=86cc12ba-e553-80f9-8008-fe86d9e7291b) | 1280 × 800。Dock 232 × 77 px，位置 (524, 691)。抽屉 808 × 456 px，位置 (236, 94)，五列。搜索框位置 (272, 180)。 [截图](assets/ui-batch-1/pc-launcher.jpg) |
| APP 桌面与抽屉 | 壁纸焦点、收起热区、搜索、四列网格、手势横条。 [WM01](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=86cc12ba-e553-80f9-8008-fe86ab26abde&board-id=86cc12ba-e553-80f9-8008-fe875f43eaa0) · [WM02](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=86cc12ba-e553-80f9-8008-fe86ab26abde&board-id=86cc12ba-e553-80f9-8008-fe87604cfb73) | 390 × 844 下 Dock 208 × 80 px，收起热区 44 × 44 px，搜索框 352 × 52 px，手势横条 126 × 4 px。320 × 570 保持四列，应用区纵向可滚动。 [截图](assets/ui-batch-1/app-launcher.jpg) |
| 系统设置 | 标题栏、228 px 左栏、分隔线、分段控件与壁纸卡片。 [AC01](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=dec37811-0550-8097-8009-00005c679475&board-id=dec37811-0550-8097-8009-00005c8c2b93) · [AC04](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=dec37811-0550-8097-8009-00005c679475&board-id=dec37811-0550-8097-8009-0000701d2fc6) | PC 窗体 1080 × 648 px、21 px 圆角，侧栏分隔线延伸至内底边。APP 设置覆盖内容区，分段控件高 44 px，底部手势横条保留，返回桌面后 Dock 恢复。 [截图](assets/ui-batch-1/pc-appearance.jpg) |

- 普通窗口透明度从较低到较高采用厚、常规、薄材质。浅色叠层不透明度为 88%、70%、47%，深色为 79%、57%、40%。Dock 和全部程序采用常规、薄、超薄材质，末档分别为 26%、25%。普通窗口模糊 36 px，启动器和 Dock 30 px，确认弹窗 42 px。
- 壁纸使用真实图像，桌面等比居中，窄屏取 65% 横向位置。Dock 和抽屉的背景采样亮度设为 0.74，深色窗口设为 0.80，提高暖色壁纸高透明度下的文字辨识度。主题字体优先使用本机字体，保留系统回退。十枚图标的作者、来源、许可证及改动说明已进入构建 SVG 的元数据。 [已用图标素材](assets/onestep-system-icons.svg)
- 首批设置提供「外观与壁纸」和实际可操作的「插件」落点。画板的其他设置分类和编辑桌面入口依照后续批次接入。PC 与 APP 截图使用空插件配置，示例「开发文档」在安装后出现。

## 功能验证

- 干净配置进入桌面，Dock 仅有启动器和系统设置。键盘打开全部程序后焦点进入搜索框，可查找时钟或市场，选择时钟后打开窗口，Esc 收起抽屉并回到入口。APP 点击启动器时先聚焦收起按钮，避免直接唤起软键盘。
- V1 夹具恢复原有收藏夹、市场固定项和时钟卡片。搜索能找到已停用的一言，进入系统设置的该插件条目后可以重新启用。写入后的 V2 保留原固定项顺序，V1 IndexedDB 记录及旧镜像仍保有原值。
- V2 优先读取 IndexedDB 的新记录，缺少 V2 时读取 V1，并补齐默认壁纸及透明度。可信镜像加速首帧。写入提交后刷新新镜像，事务失败时保留原记录并显示同步错误。旧备份可读，V2 备份可带三项外观偏好。V1 固定项暂以原 ID 读取，桌面页和小组件实例迁移按后续批次实施。
- Edge 验证三档透明度即时变化，蓝色沙丘、香槟叠影、雾岬可切换，深色与已选档位、壁纸经刷新恢复。跟随系统实测浅深切换。模拟减少透明度后，窗口、Dock 和收藏确认弹窗使用实色且模糊为 `none`；减少动效时过渡时间为零。浏览器缺少背景模糊支持时使用同一组实色变量。
- 本机 ESLint、Vue 类型检查、Vitest 26 项、Vite 生产构建和 OpenSpec 严格校验均通过。Edge 的测试数据写在本机预览来源。

## 首屏资源

Edge 禁用缓存后只统计首屏请求成功的同源资源。表中为十进制单位。传输正文使用 `encodedBodySize`，包含服务端实际压缩结果。

| 资源 | 解码正文 | 传输正文 |
| --- | ---: | ---: |
| JavaScript | 224.14 kB | 81.69 kB |
| CSS | 23.73 kB | 6.31 kB |
| 默认蓝色沙丘 JPEG | 286.59 kB | 286.59 kB |
| 系统图标 SVG | 123.72 kB | 19.45 kB |
| 下载字体 | 0 | 0 |

首屏只请求当前壁纸。打开外观设置才请求另外两张候选壁纸。市场、收藏、天气、时钟、一言和开放插件视图仍按需加载。 [前一阶段首屏记录](onestep-v2-integration-check.md#首屏资源)
