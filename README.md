# 童创星球

童创星球（仓库名 `kidscreate-cn`）是面向 6–12 岁零基础小学生的纯中文开源项目制编程与 AI 创作学习平台。学习路径强调“选择项目—修改—运行—理解—再创作”，并通过逐步撤架、理解评价与迁移创作帮助孩子形成自己的能力。

本仓库与 Raspberry Pi Foundation 及其 Projects 网站没有官方关联，不复制其文本、图片或代码。

## PR0 当前范围

当前分支只提供静态站点基础设施：

- Astro + TypeScript + Markdown/MDX 内容集合。
- 最小首页、项目列表和一个短内容渲染示例。
- 内容元数据校验、基础样式、双许可和素材登记规范。
- GitHub Actions 检查与 GitHub Pages 部署工作流。

示例不是完整课程。互动运行器、AI 助教、学习进度、账号、云同步和真实 AI 后端均不在 PR0 范围内。

## 本地开发

已验证环境：Node.js `v24.22.2`，npm `11.19.1`。最低 Node.js 版本为 `22.23.4`，版本也记录在 `.nvmrc` 和 `package.json`。

```bash
nvm use
npm ci
npm run dev
```

常用命令：

```bash
npm run check     # Astro 与 TypeScript 检查
npm run check:styles  # 检查焦点轮廓与相邻背景的对比度
npm run build     # 内容集合校验与静态构建
npm run check:build  # 检查构建后的内部链接
npm run validate  # 完整本地验证
npm run preview   # 预览构建结果
```

## 内容模型

项目位于 `src/content/projects/`，支持 `.md` 和 `.mdx`。必填字段由 `src/content.config.ts` 校验，包括标题、摘要、年龄范围、预计时长、难度、学习目标、排序、状态和来源编号。

新增内容前必须阅读 `docs/CONTENT_SOURCES.md`，并在 `content/sources.json` 登记来源与许可。原创课程内容使用 CC BY-SA 4.0；未经许可核查的第三方素材不得入库。

## 分支与 PR 工作流

- `main` 是稳定分支，只通过 Pull Request 接收变更。
- 功能分支使用 `feat/<短名称>`，修复分支使用 `fix/<短名称>`。
- 一个 PR 只完成一个清晰阶段；标题和正文使用简洁中文。
- 提交前运行 `npm run validate`，PR 中说明范围、实际检查和后续工作。
- CI 通过并完成评审后才可合并；作者不自行绕过检查。

PR0 之后的阶段见 `docs/ROADMAP.md`，架构边界见 `docs/ARCHITECTURE.md`。

## 许可

- 代码：Apache License 2.0，见 `LICENSE`。
- 原创课程内容、文档和示例文字：CC BY-SA 4.0，见 `LICENSE-CONTENT.md`。
- 第三方内容仍遵循其各自许可，必须在 `content/sources.json` 单独登记。

## 部署

`main` 分支的推送会触发 GitHub Pages 部署工作流。仓库需将 Pages 来源设置为 “GitHub Actions”；工作流仅发布通过检查的静态构建产物。
