# OneStep 开放插件 v1

OneStep 插件市场接受根目录含 UTF-8 plugin.json5 的 .onestep.zip。市场先显示来源、发布者、版本、入口数量与跳转权限，确认后才写入本机。

## 编写与导入

1. 复制 [开发文档清单](examples/developer-docs/plugin.json5)，更换插件 ID、名称和声明内容。
2. 将 plugin.json5 与引用的本地素材一起压缩。打开 ZIP 时应直接看到清单，文件名以 .onestep.zip 结尾。
3. 在「插件市场 → 导入插件」选择该文件，检查预览后确认。已安装入口会出现在启动器，可从更多操作菜单将它固定到 Dock 或固定卡片。
4. 本地发布新版本时保留插件 ID 并提高 SemVer，从同一入口导入。已通过精选目录安装的插件从「发现」获取更新。

也可直接使用 [开发文档示例包](../public/plugin-catalog/onestep-dev-docs.onestep.zip)。市场「发现」和本地导入提供同一份示例，安装记录会保留实际来源。

## 清单字段

| 字段 | 要求 |
| --- | --- |
| id | 小写反域名标识，例如 dev.example.sample。onestep.* 为系统保留。 |
| name、version、apiVersion | 显示名称、SemVer 版本和接口版本。首期接口版本固定为 1。 |
| description、publisher、icon | 可选。icon 引用包内图片路径。发布者来自清单，可由作者自行填写。 |
| permissions.openUrl | 可选。列出精确的 HTTPS 来源，例如 https://example.org。声明中的链接必须匹配该来源。 |
| contributes.launcher | 启动项列表。每项含 id、label 和引用视图的 view。 |
| contributes.widgets | 固定卡片列表。每项含 id、label、view，并可用 openEntry 关联启动项。省略 openEntry 时使用卡片自己的 ID，宿主可为独立卡片提供入口。 |
| contributes.views | 每个视图含 id、title 和 blocks。至少提供一个可用启动项或卡片。 |

blocks 支持三种类型。text 显示纯文本。links 接受 items，每项含 label 和 url。button 使用 label 和 url。所有跳转由用户点击触发，宿主再次检查已授予的 HTTPS 来源。卡片显示第一个文本块或视图标题，点击卡片打开关联窗口。

ZIP 支持存储和 Deflate 压缩，限制为压缩包 5 MiB、解包 20 MiB、64 个条目、清单 128 KiB。素材支持 PNG、JPEG 和 WebP，图片最长边为 2048 像素。路径使用正斜杠，目录内的素材也必须遵守格式与大小限制。清单支持 JSON5 注释、单引号和尾逗号，字段与归档路径各自必须唯一。

## 维护精选目录

精选目录位于 public/plugin-catalog/index.json。更新一条目录记录时，同步替换 ZIP 文件、版本及其 SHA-256。目录下载自 OneStep 同源地址，安装前比对插件 ID、版本和文件摘要。目录不可用时，用户仍可管理已安装内容及导入本地包。

工作区备份包含收藏、固定布局与系统插件设置。开放插件包从原来源重新安装后，备份中的稳定入口 ID 可重新关联。
