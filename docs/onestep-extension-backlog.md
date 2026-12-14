# OneStep 浏览器扩展版待办

## B01 在获授权的 Edge 和 Chrome 中读写浏览器收藏夹

**状态**　待办，安排在浏览器扩展版。当前网页版仍使用 [OneStep 本地收藏](../src/plugins/bookmarks.ts)，旧版迁移只读取当前站点的 [links](../src/plugins/bookmarkStore.ts)。此任务不涉及浏览历史。

- [ ] 在“系统设置 → 应用 → 收藏夹”增加“连接浏览器收藏夹”。扩展声明 `bookmarks` 权限，在用户明确启用时申请。拒绝或撤销后停止访问，保留本地收藏。
- [ ] 在收藏夹和桌面卡片中独立选择“OneStep 本地”或“浏览器收藏夹”。首次授权只读取目录树，保留层级、顺序和节点 ID。重名文件夹或重复网址按 ID 区分。
- [ ] 支持浏览器收藏夹的新增、改名、修改网址、移动、排序和删除。删除前显示所在目录与影响范围，受管或只读节点禁用写入。失败时重新读取并提示。
- [ ] 监听浏览器的新增、修改、移动、移除和排序变化，同时刷新窗口与卡片。移除卡片不删除书签。工作区恢复、清空或停用不覆盖浏览器数据。
- [ ] 在隔离的 Edge 和 Chrome 配置中验收双向更新、权限撤销、只读节点和离线恢复。用两个同名文件夹验证互不串写。Web 版保留原有入口且不调用扩展 API。

实现依据见 [Microsoft Edge 扩展 API 支持表](https://learn.microsoft.com/en-us/microsoft-edge/extensions/developer-guide/api-support) 和 [Chromium 书签 API 与权限](https://developer.chrome.com/docs/extensions/reference/api/bookmarks)。
