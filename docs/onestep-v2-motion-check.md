# OneStep V2 系统过渡与验收

2026-11-26 · 本机 Windows · Node 24.14.1 · Microsoft Edge

原 OpenSpec 变更 `rebuild-onestep-launcher` 已完成 54/54。本文记录后续补充的系统过渡。 [UI 第 5 批验收](onestep-v2-ui-batch-5-check.md)

## 动效参数

Vue `Transition` 和 `TransitionGroup` 管理普通表面的进出，Reka UI 按 `data-state` 播放遮罩、菜单和对话框动画。窗口最大化、还原与浮窗展开通过 Web Animations API 从当前视觉矩形过渡到新布局，用位移和缩放呈现变形。拖动和手动缩放开始时结束正在播放的变形。 [Vue Transition](https://vuejs.org/guide/built-ins/transition.html) · [Reka UI 动画](https://reka-ui.com/docs/guides/animation)

在临时目录用 Bun 安装 Motion 14.14.0 并执行 `spring(.18, .08).toString()`，把 300 ms 的弹簧曲线写入项目 CSS。CSS 和窗口变形读取同一缓动变量，低版本浏览器回退到三次贝塞尔缓动。构建产物使用浏览器原生动画能力。 [Motion CSS 弹簧曲线](https://motion.dev/docs/css) · [工作区动效样式](../src/launcher/workspace-motion.css)

| 表面 | 动效 |
| --- | --- |
| 启动器、应用窗口、任务概览 | 进入为 300 ms 弹簧位移或缩放，透明度提前稳定。退出约 180 ms。最小化窗口向下收缩。 |
| 窗口大小切换 | 最大化、还原和 APP 浮窗展开均使用同一条 300 ms 弹簧曲线。 |
| APP 分类导航、任务预览、桌面翻页 | 分类从对应方向滑入。横滑更换任务预览时保留原按键焦点。桌面翻页做短距离淡入。 |
| 菜单、确认对话框、组件库 | 菜单进出为 140／100 ms。面板进出为 220／155 ms，PC 组件库从侧边进入，APP 从底部进入。 |
| 减少动效 | 跟随 `prefers-reduced-motion`，直接显示目标状态，运行中的窗口变形随偏好变化取消。 |

## Edge 验收

- PC 1280 × 800 验证启动器进出、窗口打开和关闭、最大化、还原、最小化与 Dock 恢复。窗口退场时立即禁用交互和停掉时钟。快速关闭再打开时，最终只有一个可交互时钟窗口和一个计时器。
- 在 Edge 将 300 ms 的窗口变形暂停于 150 ms，浏览器报告的缓动进度为 0.95525。切换系统减少动效后，取消已开始的变形并直接显示目标窗口；再次还原没有创建新动画。
- APP 390 × 844 验证触控横滑切换任务，选中项与键盘焦点同步，浮窗展开使用窗口弹簧曲线。组件库进入和退场均保持 686 px 高度，关窗时预览计时器从 1 降至 0，焦点回到「小组件」。320 × 570 的设置分类进退保留焦点，页面宽度保持 320 px。
- 键盘打开启动器菜单后，首次 Esc 只关闭菜单并回到菜单触发按钮，再次 Esc 收起启动器并回到 Dock。桌面新建页有可观测的进场过渡。

ESLint、Vue 类型检查、Vitest 34 项、Vite 生产构建和 OpenSpec 严格校验均通过。
