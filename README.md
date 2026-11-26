# OneStep

OneStep 是一个使用 Vue 和 Vite 的浏览器起始页，生产构建输出到 `dist/`。

## 本地开发

本机使用已安装的 Node 24 LTS 执行脚本，Windows CI 使用 [.node-version](.node-version) 中的补丁版本。依赖由 `package.json` 中固定的 Bun 版本管理。

```sh
bun install --frozen-lockfile
npm run dev
```

开发服务默认使用 HTTP。需要在开发环境测试 HTTPS 时，在 `.env.local` 写入 `ONESTEP_HTTPS=1`，然后重启 Vite。修改依赖时使用 Bun 更新并提交 `bun.lock`。

## 构建与检查

```sh
npm run lint
npm run typecheck
npm run build
npm run preview
```

## 改造资料

- [首期改造与迁移计划](docs/onestep-v2-migration-plan.md)
- [界面设计](docs/onestep-v2-ui-design.md)
- [OneStep V2 UI 开发指南](docs/onestep-v2-ui-development.md)
- [OpenSpec 实施任务](openspec/changes/rebuild-onestep-launcher/tasks.md)
