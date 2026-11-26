# OneStep 桌面界面设计

## 首期目标

OneStep 打开后默认显示桌面。首次进入时显示壁纸、底部 Dock 和手势横条，桌面不显示 Logo、主题切换、顶部导航或默认卡片。用户可以从 Dock 打开「启动器」和「系统设置」，也可以按需添加桌面快捷方式与小组件。

宽屏沿用 macOS 风格的工作区、Dock 和窗口切换。窄屏采用浮动 Dock、全屏应用抽屉和分级设置导航，桌面与小组件参考 AmeOS 16。两端共享 OneStep 的视觉变量、插件、收藏和布局数据。

## Penpot 设计稿目录

组件落点、状态迁移和实装验收见 [OneStep V2 UI 开发指南](onestep-v2-ui-development.md)。

### 设计体系规范

- 主题、色彩、字体、基础控件和参考映射。 [基础与总览](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee3)
- 应用图标的浅色与深色样式、窗口材质。 [图标、材质与焦点](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=86cc12ba-e553-80f9-8008-fe8ce8ef8c82)
- PC 和 APP 的小组件尺寸、安全区、内容与数据状态。 [小组件](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=091ce516-70d8-80f5-8008-fff4f5300ca8)

### 应用设计

- 桌面与启动器、系统设置入口、桌面及小组件编辑、多任务与 Dock。 [桌面、启动器与多任务](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=86cc12ba-e553-80f9-8008-fe86ab26abde)
- PC 双列、APP 单列以及外观和小组件设置。 [内容页与系统设置](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=dec37811-0550-8097-8009-00005c679475)
- 收藏项焦点、上下文菜单、浅深主题对照及删除确认。 [收藏夹与弹窗](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=3fd464d1-aaf9-808b-8009-00b282eaa129)
- 收藏编辑、网页搜索、天气与时钟、最近打开、备份与恢复。 [系统插件与数据](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=37d7970b-3147-8066-8008-fe7a5d045114)
- 发现、已安装、导入、校验与更新。 [插件市场与导入](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=37d7970b-3147-8066-8008-fe79db37a4b3)

### 旧版归档

- 首版 PC 启动器、窗口、收藏菜单与本地查找。 [早期 PC 启动器与窗口](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=37d7970b-3147-8066-8008-fe7933130c2f)
- 首版 APP 启动器、收藏、安装和任务切换。 [早期移动端与安装样例](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=37d7970b-3147-8066-8008-fe7b1ecbbbaa)

## 界面结构

| 区域 | 首期设计 |
|---|---|
| **桌面** | 壁纸铺满工作区，底部保留浮动 Dock。用户添加的快捷方式和小组件在壁纸上按布局显示，打开的应用窗口位于其上。桌面菜单可跳转至「系统设置 → 小组件」。触屏用户可直接从 Dock 进入系统设置。 |
| **启动器** | 点击 Dock 的「启动器」后打开「全部程序」。网格提供常驻的系统设置与插件市场，以及所有已安装插件的程序入口。停用的程序显示「已停用」，其操作进入插件设置。查找程序仅匹配本地应用，网页搜索由对应应用提供。Escape 或关闭按钮退出，打开程序后自动收起。 |
| **桌面 Dock** | 常驻「启动器」与「系统设置」，并排显示用户固定入口和已打开的应用，区分普通、运行中和当前聚焦状态。点击已打开的应用将对应窗口置顶或从最小化恢复。 |
| **小组件** | 通过「系统设置 → 小组件」浏览预览、选择尺寸和添加桌面实例。已添加实例可调整顺序、尺寸、实例配置或移除。点击小组件可打开关联程序。系统插件和开放插件提供的受支持小组件共用同一套管理。 |
| **系统设置** | 通过 Dock 或启动器进入同一个设置窗口。宽屏为侧栏与内容区，窄屏为分类列表与下级页面。系统配置均在这里修改，应用窗口可提供指向相应设置项的入口。 |
| **PC 应用窗口** | 宽窗口使用双栏，左栏组织分类、列表或索引，右栏显示选中内容。标题栏提供应用名称和窗口操作。相同启动项复用现有窗口。 |
| **移动端应用** | 内容页使用单列。分类或列表页点选后进入独立的详情页，返回时恢复原列表的位置。应用默认全屏，可从多任务菜单打开浮窗。 |
| **上下文菜单** | 收藏入口可通过右键和键盘打开操作菜单。窄屏提供可见的更多操作按钮，以便在触屏环境下执行同一组动作。 |

## 应用内容页布局

PC 应用窗口采用「左侧导航或列表＋右侧内容」。左栏建议宽 216–248 px，容纳分组、搜索和选中状态。右栏随窗口伸缩，放置页面标题、当前页操作与正文。切换左栏条目时，焦点和选中状态有明确反馈，长列表与详情各自滚动。左栏材质比正文略深，分隔线延伸到窗口内底边。

移动端每屏只呈现一个层级。列表占满正文宽度，点选后进入独立的单列详情，顶部工具栏提供上一级入口。返回时恢复原来的搜索、选中项和滚动位置。常用操作跟随当前页，最小触控区域为 44 × 44 px。

双栏按应用窗口的可用宽度判断。PC 窗口窄于 720 px 时收为单列，保留当前详情和筛选条件。重新扩宽时恢复侧栏并定位到对应条目。只有一个主任务的应用可在宽屏使用紧凑索引，承载真实的分类、切换项或状态信息。

| 应用 | PC 左栏与右栏 | 移动端进入顺序 |
| --- | --- | --- |
| 系统设置 | 设置分类＋所选分类的表单 | 分类列表 → 设置详情 |
| 收藏夹 | 分组＋分组内的收藏列表 | 分组列表 → 收藏列表 → 编辑 |
| 插件市场 | 发现、已安装、导入＋所选页面 | 分类页 → 所选列表 → 插件详情或导入 |

[Penpot · PC 双栏](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=dec37811-0550-8097-8009-00005c679475&board-id=dec37811-0550-8097-8009-00005c8c2b93) · [Penpot · 移动端分类](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=dec37811-0550-8097-8009-00005c679475&board-id=dec37811-0550-8097-8009-00006dab2ad8) · [Penpot · 移动端详情](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=dec37811-0550-8097-8009-00005c679475&board-id=dec37811-0550-8097-8009-0000701d2fc6)

## 系统设置分类

| 分类 | 管理内容 |
|---|---|
| **外观与壁纸** | 跟随系统、浅色、深色，三档窗口透明度，以及桌面壁纸与预览。切换后直接预览并保存到工作区。 |
| **桌面与 Dock** | 桌面快捷方式、Dock 固定项和排序，保留启动器与系统设置入口。 |
| **插件** | 已安装插件的状态、启停、授权和功能设置。例如搜索引擎、天气的默认城市，以及最近打开的记录开关。插件市场承接发现、安装、导入和更新。 |
| **小组件** | 已在桌面的小组件，以及来自已安装且启用插件的小组件库。每个实例可调整尺寸、排序和插件支持的选项，例如时钟格式或天气显示城市。 |
| **数据与备份** | 收藏与布局的导入、导出和恢复，含桌面、Dock 和小组件实例。最近打开的记录管理由「插件 → 最近打开」提供。 |

首期小组件使用网格排布。小组件设置和摆放状态按插件 ID、组件 ID 和实例 ID 保存。插件停用时隐藏实例并释放资源，重新启用恢复布局。卸载插件时清理相应实例。现有固定卡片迁移为桌面小组件，保留原有配置和相对顺序。

## 桌面布局与快捷菜单

首次进入时，壁纸铺满工作区，底部 Dock 居中浮起，保留启动器和系统设置。横条位于 Dock 下方，继续承担多任务入口。Dock 用同位置的壁纸模糊、中性叠层、内缘高光和接触阴影表现玻璃厚度，颜色随底图变化。

已配置桌面用收藏夹和插件市场演示新增固定项。PC 将大尺寸小组件布在左侧，右侧用三列呈现桌面快捷方式，底部为 Dock 和窗口留出空间。移动端沿用四列图标，组件在上，快捷方式与底部控件按同一网格对齐。Dock 上方的「查找程序」打开本地应用抽屉，独立的「网页搜索」仍由对应插件提供。暖色示例使用原创「香槟叠影」壁纸，首次进入采用「蓝色沙丘」。 [香槟叠影壁纸](assets/onestep-wallpaper-champagne-folds.jpg)

PC 右键和移动端长按收藏夹快捷方式时，菜单靠近图标，并保持在视口内。菜单提供「打开收藏夹」「编辑桌面」「从桌面移除」。移除只改当前桌面的快捷方式，Dock 固定项仍可打开收藏夹。移除后的提示提供「撤销」。Penpot 用点击快捷方式演示菜单状态，可点空白关闭。

[PC 已配置桌面](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=86cc12ba-e553-80f9-8008-fe86ab26abde&board-id=f94f01a4-d478-80e5-8008-ff664942bee0) · [PC 快捷菜单](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=86cc12ba-e553-80f9-8008-fe86ab26abde&board-id=7d35a06b-80a8-8099-8008-ffbd1544c7e6) · [移动端已配置桌面](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=86cc12ba-e553-80f9-8008-fe86ab26abde&board-id=f94f01a4-d478-80e5-8008-ff61065aec16) · [移动端快捷菜单](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=86cc12ba-e553-80f9-8008-fe86ab26abde&board-id=7d35a06b-80a8-8099-8008-ffbd3a349cc7)

## 窄屏桌面与小组件

390 px 画板使用 19 px 左右留白。首次进入显示全屏壁纸、靠底部安全区的两入口玻璃 Dock，以及位于 Dock 下方的手势横条。打开启动器后，顶部的收起按钮与胶囊查找框留在应用抽屉上方，四列应用网格可纵向滚动。每个入口至少保留 44 × 44 px 的触控区域。搜索框查找本地程序，网格内的「网页搜索」仍是单独的程序。

时钟和天气采用并排的 170 × 170 px 方卡，间距为 12 px。一言使用 352 × 79 px 通栏短卡，最近打开使用 352 × 170 px 宽卡。用户可在「系统设置 → 小组件」查看预览并添加实例。小组件下方可以放置快捷方式。

组件库复用桌面卡片的材质和内容层级，选中轮廓和底部「添加到桌面」反馈当前预览。更窄的屏幕按可用宽度缩放两列卡片和四列程序，同时保留触控区域。

[首次进入](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=86cc12ba-e553-80f9-8008-fe86ab26abde&board-id=86cc12ba-e553-80f9-8008-fe875f43eaa0) · [已添加首个时钟](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=86cc12ba-e553-80f9-8008-fe86ab26abde&board-id=86cc12ba-e553-80f9-8008-fe879f1f706e) · [浅色组件桌面](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=86cc12ba-e553-80f9-8008-fe86ab26abde&board-id=f94f01a4-d478-80e5-8008-ff61065aec16) · [深色组件桌面](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=86cc12ba-e553-80f9-8008-fe86ab26abde&board-id=f94f01a4-d478-80e5-8008-ff61160ece2d) · [全部程序](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=86cc12ba-e553-80f9-8008-fe86ab26abde&board-id=86cc12ba-e553-80f9-8008-fe87604cfb73) · [小组件库](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=86cc12ba-e553-80f9-8008-fe86ab26abde&board-id=86cc12ba-e553-80f9-8008-fe879c6ebd26)

桌面布局、时钟刻度、卡片玻璃边缘和编辑控件参考由 maksieku、Arka 和 Joke_Bamb 发布的 *AmeOS 16 | Our best OS Concept yet!*。OneStep 调整了网格、尺寸、配色和内容，壁纸采用据此重新生成的原创素材。 [Figma Community 原始设计](https://www.figma.com/community/file/1551950445003316620) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

## PC 与移动端小组件规范

PC 的 1280 px 画板用 94 px 单格与 16 px 格间距。移动端的 390 px 画板用 79 px 单格与 12 px 格间距，两侧各留 19 px。卡片每个方向的尺寸为「单格 × 跨格数 + 间距 ×（跨格数 − 1）」。窄屏按可用宽度重新计算单格，缩减内容时优先收起辅助信息。

| 形态 | PC 宽 × 高／圆角／内容安全区 | 移动端宽 × 高／圆角／内容安全区 | 当前设计用途 |
| --- | --- | --- | --- |
| 微型 1 × 1 | 94 × 94／21／12 px | 79 × 79／19／10 px | 单一数值的扩展模板 |
| 紧凑横卡 2 × 1 | 204 × 94／23／14 px | 170 × 79／21／12 px | 进度与走势的扩展模板 |
| 方卡 2 × 2 | 204 × 204／26／18 px | 170 × 170／24／16 px | 时钟、天气 |
| 通栏短卡 4 × 1 | 424 × 94／24／16 px | 352 × 79／22／14 px | 一言 |
| 宽卡 4 × 2 | 424 × 204／28／20 px | 352 × 170／24／16 px | 最近打开 |
| 长卡 4 × 6 | — | 352 × 534／24／16 px | 纵向长内容的扩展模板 |

规范画板的虚线标出正文和数据的安全区。卡名位于卡外时采用 14 px 字号，与外沿相距 6 px，单独计入布局。主数值使用 46–65 px，组件名称使用 15–19 px，辅助信息使用 12–13 px。实线和颜色陪同文字说明选中、过期等状态。编辑态移除控件位于卡片角上，移动端操作热区至少为 44 × 44 px。

卡片复用壁纸同位置的局部模糊，以较窄的内缘高光和短阴影表现厚度。主题透色保留组件识别度，减少透明度时使用相应主题的实色底。时钟用冰白或深蓝表盘，集中显示时间和日期。天气突出气温，城市、天气状况和观测时间各有固定位置。一言采用暖色卡面与引号，长内容可进入详情。最近打开采用标题、记录、时间分栏，规范样例显示三项。

组件库预览沿用桌面的内容层级。等待更新时显示明确状态，有历史数据时标注最近观测时间，读取失败时在有空间的卡片提供重试入口。微型、紧凑横卡与移动长卡作为扩展模板记录，当前系统组件样例使用方卡、通栏短卡和宽卡。

[PC 尺寸与安全区](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=091ce516-70d8-80f5-8008-fff4f5300ca8&board-id=091ce516-70d8-80f5-8008-fff4f588ffb2) · [移动端尺寸与安全区](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=091ce516-70d8-80f5-8008-fff4f5300ca8&board-id=091ce516-70d8-80f5-8008-fff579441c64) · [内容排版与数据状态](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=091ce516-70d8-80f5-8008-fff4f5300ca8&board-id=091ce516-70d8-80f5-8008-fff58fd72e91)

[PC 浅色桌面](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=86cc12ba-e553-80f9-8008-fe86ab26abde&board-id=f94f01a4-d478-80e5-8008-ff664942bee0) · [PC 深色桌面](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=86cc12ba-e553-80f9-8008-fe86ab26abde&board-id=f94f01a4-d478-80e5-8008-ff665bcc803e) · [PC 组件库](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=86cc12ba-e553-80f9-8008-fe86ab26abde&board-id=86cc12ba-e553-80f9-8008-fe871dd22112) · [PC 编辑状态](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=86cc12ba-e553-80f9-8008-fe86ab26abde&board-id=f94f01a4-d478-80e5-8008-ff666d8b7e98) · [移动端编辑状态](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=86cc12ba-e553-80f9-8008-fe86ab26abde&board-id=f94f01a4-d478-80e5-8008-ff651f54c53b)

## 启动器与桌面编辑

从「全部程序 → 编辑桌面」进入布局编辑。顶部使用「页面编辑」和蓝色「完成」，底部玻璃工具区提供「小组件」「我的桌面」「设置」。页码点切换桌面，「＋」进入新增的空白页。空位以低对比度圆形或圆角框标识，方便辨认可以安放图标和组件的位置。

「我的桌面」展示可选的页面缩略图。点选页面打开对应编辑状态。移动端的小组件库从底部展开，PC 以右侧面板打开。面板标出添加目标页，四种系统组件各有预览和独立的「添加」按钮。

原型用两页演示新增与切换。选择组件后可在第二页预览，点击减号回到空白页。移动以天气为例，先选择「移动」，再点高亮空位，点击「完成」返回组件处于新位置的桌面。设置入口沿用「桌面与 Dock」，移动端使用浅色分组列表。

移动过程可从「选择天气组件位置」画板开始查看。 [移动端位置选择](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=86cc12ba-e553-80f9-8008-fe86ab26abde&board-id=f94f01a4-d478-80e5-8008-ff72b1733736) · [PC 位置选择](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=86cc12ba-e553-80f9-8008-fe86ab26abde&board-id=f94f01a4-d478-80e5-8008-ff72bca4ac94)

[移动端编辑](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=86cc12ba-e553-80f9-8008-fe86ab26abde&board-id=f94f01a4-d478-80e5-8008-ff651f54c53b) · [移动端组件面板](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=86cc12ba-e553-80f9-8008-fe86ab26abde&board-id=f94f01a4-d478-80e5-8008-ff718bc0be12) · [PC 编辑](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=86cc12ba-e553-80f9-8008-fe86ab26abde&board-id=f94f01a4-d478-80e5-8008-ff666d8b7e98) · [PC 组件面板](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=86cc12ba-e553-80f9-8008-fe86ab26abde&board-id=f94f01a4-d478-80e5-8008-ff720c55e9fe)

## 多任务、窗口概览与浮窗

PC 与移动端在屏幕底部中央显示一条短横条。点击横条或从横条向上滑动可打开多任务列表，PC 也支持用鼠标按住横条上拖。列表展开后，点击横条或按 Esc 返回工作区。「多任务」展示本工作区的运行窗口，「收藏夹」管理已保存的网页，「最近打开」展示访问历史。打开同一应用会激活已有窗口。

移动端参考 AmeOS 16，使用蓝色沙丘的模糊和压暗背景衬托叠放的任务卡片。焦点卡片显示应用图标、名称和内容预览，邻近卡片露出边缘。点卡片恢复应用，点任务名称切换焦点。布局允许在卡片区域横滑切换、上滑关闭，同时提供「更多」与可点击的替代入口。

PC 的运行任务放在 Dock 内。打开的程序立即出现在栏内，已固定的程序沿用原图标并显示运行状态。短条表示当前窗口，圆点表示后台窗口，弱化的短划表示已最小化。点击程序可置顶或恢复，关闭后移除临时项或清除固定项的运行标记。展开多任务时，Dock 保留在窗口预览下方，便于直接切换。

任务菜单提供「浮窗打开」「保留任务」「最小化」「关闭任务」。浮窗覆盖在桌面上，可从标题工具区最小化、展开或关闭。最小化的任务仍在多任务列表和 Dock 的运行区，恢复时沿用先前的全屏或浮窗尺寸。PC 保留并行窗口和标题栏操作，概览中的预览可置顶或恢复对应窗口。

「关闭全部」根据任务的保留状态工作。有保留任务时显示「关闭其他任务」，批量关闭后仍可恢复保留窗口。最小化、保留任务和固定到 Dock 是独立状态。空列表说明当前没有打开的应用，批量关闭按钮进入禁用状态。「Esc」先关闭任务菜单，再退出任务概览。

原型使用「系统设置」和「收藏夹」演示任务状态。Penpot 通过点击热区展示横条开合、Dock 切换和窗口状态。浏览器交互预览也可用鼠标上拖或触控上滑打开列表，横向移动和短距离拖动不会打开。

[移动端多任务入口](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=86cc12ba-e553-80f9-8008-fe86ab26abde&board-id=420e6c7c-ec24-802b-8008-ff7785433606) · [任务菜单](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=86cc12ba-e553-80f9-8008-fe86ab26abde&board-id=420e6c7c-ec24-802b-8008-ff77ba03ee4b) · [桌面浮窗](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=86cc12ba-e553-80f9-8008-fe86ab26abde&board-id=420e6c7c-ec24-802b-8008-ff78328fcb4b) · [PC 窗口概览](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=86cc12ba-e553-80f9-8008-fe86ab26abde&board-id=420e6c7c-ec24-802b-8008-ff7997911af9)

## 组件分工

| 层级 | 选型与用法 |
|---|---|
| **桌面外壳** | 用 Vue 和 CSS 实现启动器、Dock、应用网格、标题栏和窗口容器。窗口管理器统一处理拖动、聚焦、置顶、最小化、恢复、最大化和关闭，普通应用窗口可与其他窗口交互。 |
| **通用交互** | Reka UI 用于右键菜单、下拉菜单和确认弹窗等复杂交互。由 Reka UI 提供相应的焦点和键盘行为，项目负责样式、位置和命名。删除等需要用户确认的操作使用模态弹窗。 |
| **现有表单** | 收藏编辑和设置表单在首期复用 Naive UI，随对应窗口按需加载。将表单内容从旧有的 `NModal` 容器中提取，经 `NConfigProvider` 的公开主题配置与新桌面统一。 |
| **新控件样式** | 由 OneStep 统一维护按钮、输入、分隔线、焦点环和空状态的样式。Reka UI 使用现有的 UnoCSS 和 CSS，无需引入第二套工具类框架。按该界面使用的组件引入依赖。 |

参考 [Reka UI 右键菜单](https://reka-ui.com/docs/components/context-menu) · [Reka UI Dialog](https://reka-ui.com/docs/components/dialog) · [Naive UI 主题定制](https://www.naiveui.com/zh-CN/docs/customize-theme.md)

## 视觉与交互规则

- 当前 Penpot 桌面设计使用原创「蓝色沙丘」作为默认壁纸。宽屏与窄屏等比填充，窄屏取中部偏右的沙脊。顶部与底部使用较深的蓝色，让小组件与 Dock 清晰可见。 [蓝色沙丘壁纸](assets/onestep-wallpaper-blue-dunes.jpg)
- 启动器、Dock 和系统应用列表复用十枚系统应用图标。图标采用社区矢量素材，保留图形轮廓，在主体图形的内部边缘加阴影。浅色沿用素材配色，深色使用低亮度底板并调整前景色。启动器、网页搜索、最近打开和插件市场分别使用 `Wallpaper`、`Safari`、`Notifications` 和 `App Store`。侧栏、菜单和按钮使用简化的功能图标。 [Penpot 浅色](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=86cc12ba-e553-80f9-8008-fe8ce8ef8c82&board-id=c722c1e8-c0bc-800d-8008-feb66c255852) · [Penpot 深色](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=86cc12ba-e553-80f9-8008-fe8ce8ef8c82&board-id=c722c1e8-c0bc-800d-8008-feb670977fb0) · [双配色 SVG](assets/onestep-system-icons.svg)
- 社区素材由 Abdul Rehman 发布，原文件为 *Mobile OS ❖ App Icons - Largest App Icon Library*，采用 CC BY 4.0。OneStep 使用其中的 `Wallpaper`、`Settings`、`Safari`、`Files`、`Weather`、`Clock`、`Message`、`Notifications`、`App Store` 和 `Books`，调整了内部轮廓阴影、深色配色和 SVG 结构。 [Figma Community 原始素材](https://www.figma.com/community/file/1239536153411576152/mobile-os-app-icons-largest-app-icon-library) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- 普通窗口由背景模糊和中性半透明叠层构成。浅色使用白色叠层，深色使用中性近黑叠层，玻璃呈现的色彩来自所在位置的壁纸或后方窗口。标题栏和侧栏用中性明度差区分，输入框、表单和列表保留稳定的阅读底色。
- 用项目级样式变量维护表面、文字、描边、圆角、阴影和动效。Naive UI 存量表单通过公开主题变量对齐，窗口主题和菜单样式由 OneStep 控制。
- 图标按钮提供可读名称。缩减动态效果的系统偏好生效时，窗口切换保留清楚的状态反馈。

## 键盘焦点、菜单与弹窗

键盘焦点使用 2 px 描边和 2 px 间距，浅色使用深蓝，深色使用浅蓝。侧栏选中、指针悬停和键盘焦点分别表达导航状态、指针位置和下一步操作。焦点环留在可见区，浮层避让视口边缘和底部安全区。

PC 在触发点附近展示中性玻璃菜单，移动端的同组操作可用底部操作单承载。每行对齐图标、操作名称和辅助列，辅助列只展示实际支持的快捷键、状态或进入下级的箭头。禁用项使用弱化样式，方向键跳过。危险项以红色文字与清楚的动作名称标识。菜单使用轻量透明度，确认弹窗使用现有厚玻璃和遮罩，底图变化时保留文字对比。

| 场景 | 初始焦点与键盘操作 | 关闭后焦点 |
| --- | --- | --- |
| 普通窗口与启动器 | 窗口激活时恢复上次可用控件。首次激活时进入主要操作或主内容。 | 回到仍可见的触发入口，其次选用原窗口或 Dock 对应入口。关闭启动器后回到「启动器」。 |
| 菜单与子菜单 | 右键、更多按钮、菜单键或 Shift+F10 打开菜单。上下键移动，Enter 或空格执行。右方向键展开子菜单，左方向键和 Esc 返回上一级。 | Esc 或点空白回到触发控件，从菜单按 Tab 或 Shift+Tab 时关闭菜单并进入触发点后的下一项或前一项。 |
| 编辑弹窗 | 聚焦首个输入。Tab 与 Shift+Tab 在弹窗内循环，Esc 取消。字段错误就地说明，保存失败保留输入。 | 回到触发点。发生列表重排时按收藏 ID 定位对应行。 |
| 删除确认 | 默认聚焦「取消」。Tab 与 Shift+Tab 在弹窗内循环，Esc 等同取消。确认删除使用专门的按钮，背景暂停交互。 | 取消回到原收藏的触发点。删除成功优先聚焦同组下一条，其次上一条，列表为空时回到「添加」。 |

从菜单进入弹窗时，弹窗直接接管焦点。保存或删除正在提交时暂时锁定提交操作，失败后在弹窗内显示并宣布错误。

[浅深主题对照](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=3fd464d1-aaf9-808b-8009-00b282eaa129&board-id=3fd464d1-aaf9-808b-8009-00b284b9aa83) · [PC 收藏项焦点](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=3fd464d1-aaf9-808b-8009-00b282eaa129&board-id=3fd464d1-aaf9-808b-8009-00b29a0cc375) · [PC 删除确认](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=3fd464d1-aaf9-808b-8009-00b282eaa129&board-id=3fd464d1-aaf9-808b-8009-00b2c9adbf3b) · [APP 底部操作单](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=3fd464d1-aaf9-808b-8009-00b282eaa129&board-id=3fd464d1-aaf9-808b-8009-00b3c97d82ff) · [APP 删除确认](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=3fd464d1-aaf9-808b-8009-00b282eaa129&board-id=3fd464d1-aaf9-808b-8009-00b3cc1d5bc5)
- 桌面和启动器可独立渲染。只有用户打开窗口或显示小组件时，才加载相应插件界面和依赖。市场目录、天气和一言的网络请求均可独立失败。

系统应用图标随「系统设置 → 外观与壁纸」的实际浅色或深色外观切换。选择「跟随系统」时使用当前系统外观对应的图标，系统外观变化后同步更新。两套图标使用相同的应用标识、尺寸和轮廓，停用标记和运行状态由宿主绘制。

## 窗口材质与透明度

在「系统设置 → 外观与壁纸 → 窗口透明度」选择较低、标准或较高。标准为默认。选择后，当前工作区的已打开窗口、启动器和 Dock 即时更新，刷新后恢复所选档位。主题和透明度分别保存，切换浅色和深色后沿用同一档透明度。

| 用户档位 | 普通窗口 | 启动器和 Dock |
|---|---|---|
| **较低** | 厚材质 | 常规材质 |
| **标准** | 常规材质 | 薄材质 |
| **较高** | 薄材质 | 超薄材质 |

三档通过改变中性叠层的不透明度调节透光。普通窗口使用 36 px 背景模糊，启动器和 Dock 使用 30 px，确认弹窗使用 42 px 的厚材质。系统要求减少透明度或环境无法提供背景模糊时，使用同主题实色底，并保留用户存储的档位。历史配置缺少透明度时按标准呈现。

窗口侧栏底色和分隔线从标题栏内边缘延伸至窗口内底边。侧栏左下角跟随窗口内圆角，圆角由外壳半径减去内边框宽度得到。这样设计稿中不同透明度的背景层在窗口底部连续衔接。 [插件市场发现页](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=37d7970b-3147-8066-8008-fe79db37a4b3&board-id=37d7970b-3147-8066-8008-fe79db67a49b)

[窗口透明度原型](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=86cc12ba-e553-80f9-8008-fe86ab26abde&board-id=86cc12ba-e553-80f9-8008-fe86f3f8050a) · [浅色与深色材质对照](https://design.penpot.app/?screen=workspace&team-id=cf924903-cff3-81f4-8008-fd2d176d1a47&file-id=3db45ae8-1dfd-81ce-8008-fe7701da2ee2&page-id=86cc12ba-e553-80f9-8008-fe8ce8ef8c82&board-id=c81dd607-422b-806a-8008-fea23f137204)

## 样例验收

1. 干净配置进入桌面，显示壁纸、Dock 和底部手势横条。点「启动器」显示全部程序和本地查找，按 Escape 关闭并恢复焦点。从启动器打开收藏和市场，切换焦点、最小化收藏，并从 Dock 恢复。
2. 用鼠标右键、Shift+F10 和移动端的更多操作打开收藏菜单。检查子菜单逐层返回、禁用项跳过、弹窗内焦点循环，以及取消和删除成功后的焦点位置。浅色与深色分别验收焦点环、危险色和文字对比。
3. 在窄屏从桌面打开启动器与系统设置，进入并返回设置分类。验证窗口切换、收藏列表、表单和市场可通过触屏操作。
4. 在系统设置切换外观、管理插件权限、添加和调整小组件。检查刷新、插件启停、旧卡片迁移和备份恢复后布局与配置仍可恢复。
5. 检查浅色、深色与减少动态效果模式，验证 Dock、菜单和焦点在浅、深壁纸上可辨认。验证未打开的窗口和未显示的小组件不会启动专用请求或计时。另在双端验证点击横条和上滑打开多任务，核对 PC 的 Dock 在打开、切换、最小化和关闭时同步更新。
6. 在 32、48、62 px 检查系统图标的浅深外观和小尺寸辨识度。切换系统外观后检查 Dock、启动器和系统应用列表的图标是否同步。宽窄屏分别检查壁纸等比取景，以及不同壁纸下 Dock、图标标签与实色模式的可读性。
7. 在宽窄屏依次切换三档透明度，核对当前窗口、启动器和 Dock 即时更新。分别用暖色与冷色壁纸核对玻璃的颜色随背景变化。刷新、切换主题以及恢复工作区备份后复查所选档位。用键盘切换档位并确认选择状态可辨认。

阶段和发布安排见 [OneStep 首期改造与迁移计划](onestep-v2-migration-plan.md)。

## 壁纸生成记录

「香槟叠影」由内置 ImageGen 生成。项目素材为 1672 × 941 的 JPEG，移动端使用同一图像的竖向裁切。

> Original wallpaper asset for OneStep, widescreen 16:9 with a strong centered portrait crop. Abstract physical macro study of 3 broad layers of gently folded brushed champagne silk-metal foil under diffuse studio light, asymmetric quiet curves, faint ivory edge sheen, micrograin and depth of field. Balance warm bronze and muted champagne with cocoa shadow and a low muted charcoal-lilac base, tonal contrast from real lighting, softly shaded upper left and bottom center for white icon names and translucent glass, moderately brighter middle-right. Soft, calm, mature, generous negative space and very little specular noise, high-end product photography. Image only, no UI, text, logos, phones, product shapes or exact reconstruction of any existing system wallpaper.

「蓝色沙丘」使用内置 ImageGen 生成，项目素材为 1672 × 941 的 JPEG。宽屏等比填充，窄屏取中部偏右的交错沙脊。 [蓝色沙丘壁纸](assets/onestep-wallpaper-blue-dunes.jpg)

> Create one original full-bleed widescreen 16:9 operating-system wallpaper, asset only, inspired by the blue satin desert dunes in the user's AmeOS 16 reference. Soft broad dunes with precise fine sand ripples, deep ink-blue shadow troughs and luminous silver ice-blue ridges, blue-grey and airy cyan in transition. Croppable composition with several sculpted diagonally sweeping crests passing through the central 32% of the image so a narrow portrait crop still has multiple distinct layers. Cooler dark blue upper third gives legible glass widgets, brighter mid-lower wave for contrast, calm dark blue bottom for the Dock. Fine matte grain following the ridges, subtle atmospheric falloff, high-end system wallpaper, graceful natural physics, strong depth without visual noise. Entire field is tightly framed dune surfaces, no sky, horizon, objects, text, phone, UI, borders, logos, sparkle, green or purple. Produce a single original landscape artwork, no imitation of precise dune shapes.

「雾岬」由内置 ImageGen 生成。项目素材为 1672 × 941 的 JPEG。

> Generate one original high-resolution landscape wallpaper for a sophisticated web operating system. Aerial cinematic photograph of the outer coast of an island chain at blue hour, from a steep overhead angle, three overlapping headlands of dark spruce-covered rock and slate-blue ridges, meeting a still deep-blue sea. A bank of soft fog moves diagonally from the left into the lower shoreline. Peak layers recede in mist, water with very subtle fine silver grain, lightly copper-toned last sunlight in a small area near top right. Photorealistic premium large-format landscape photography, rich tactile rock and forest detail only near the center-right shoreline, realistic atmospheric scattering, refined low-saturation palette of midnight blue, cool teal, steel and muted silver. Strong coherent depth and gentle light, no artificial stripes. Keep the top-left and bottom-center comparatively dark and calm to support desktop widgets and dock. Full bleed landscape 16:10 or wide 16:9. No people, buildings, icons, lettering, watermarks or interface. Use an original coastal geography and composition.
