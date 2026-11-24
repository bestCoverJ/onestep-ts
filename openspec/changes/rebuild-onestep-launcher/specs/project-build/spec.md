## ADDED Requirements

### Requirement: 可复现的依赖安装
项目 SHALL 将 Bun 1.4.5、Node 24 LTS 的选定补丁和唯一依赖锁文件作为构建基线。冻结安装使用 `bun.lock`，项目脚本使用 Node 运行。

#### Scenario: 干净检出构建
- **WHEN** 在本机 Windows 使用安装好的 Node 24 与指定版本的 Bun，或在 Windows CI 使用锁定的工具版本，从干净检出开始冻结安装
- **THEN** 安装成功且 `bun.lock` 保持一致，随后使用 Node 构建能生成静态部署产物

### Requirement: 独立的质量检查
项目 SHALL 将 lint、Vue SFC 类型检查与生产构建设为独立命令，并在 CI 中执行三项检查。

#### Scenario: Vue 模板错误被拦截
- **WHEN** 源码中出现缺少前置条件的 `v-else`
- **THEN** lint 命令报告模板错误并使 CI 失败

#### Scenario: 应用类型错误被拦截
- **WHEN** 源码的 Vue 模板或 TypeScript 声明存在类型错误
- **THEN** Vue 类型检查以失败状态返回，即使打包本身可以产出文件
