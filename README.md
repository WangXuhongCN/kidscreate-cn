# 童创星球

童创星球（仓库名 `kidscreate-cn`）是面向 6–12 岁零基础小学生的纯中文开源项目制编程与 AI 创作学习平台。学习路径强调“选择项目—修改—运行—理解—再创作”，并通过逐步撤架、理解评价与迁移创作帮助孩子形成自己的能力。

本仓库与 Raspberry Pi Foundation 及其 Projects 网站没有官方关联，不复制其文本、图片或代码。

## 当前范围

当前分支提供静态站点基础设施、一个完整浏览器项目和两个完整本地 Python 3.9+ 项目：

- Astro + TypeScript + Markdown/MDX 内容集合。
- 完整入门项目“互动故事：森林来信”，以及保留的 PR0 短渲染示例。
- 可直接在浏览器打开的起始作品与参考答案，不依赖外部 CDN。
- 完整 Python 项目“魔法名字生成器”和“数字探险家”，提供可下载、可解压运行的起始包与参考包。
- 区分 `browser-html` 与 `python-local` 的资源模型，以及内容结构、浏览器行为、Python 语法和自动输入检查。
- 可复现的 Python zip 打包；开发服务器和静态构建都会生成下载文件。
- 基础样式、双许可和素材登记规范。
- GitHub Actions 检查与 GitHub Pages 部署工作流。

项目正文位于 `src/content/projects/`，作品资源位于 `public/projects/`。浏览器项目使用 `index.html` 入口；Python 项目使用 `main.py` 入口，详细运行与打包说明见 `docs/PYTHON_STORIES.md`。

网页内互动运行器、Python 在线运行、AI 助教、学习进度、账号、云同步和真实 AI 后端均不在当前范围内。Python 下载包只会转到本机终端运行，不会伪装成浏览器在线项目。

## 本地开发

已验证环境：Node.js `v24.22.2`，npm `11.19.1`。最低 Node.js 版本为 `22.23.4`，版本也记录在 `.nvmrc` 和 `package.json`。开发、打包和完整校验还需要 Python 3.9+；打包器启动时会检查版本，低于 3.9 会直接退出。脚本依次尝试 `python3`、`python` 和 Windows `py -3`，也可用 `PYTHON` 环境变量指定解释器路径。

```bash
nvm use
npm ci
npm run dev
```

常用命令：

```bash
npm run check     # Astro 与 TypeScript 检查
npm run pack:python  # 可复现地生成四个 Python zip 下载包
npm run check:content  # 检查内容、浏览器行为、Python 语法与 zip 解压运行
npm run build     # 打包 Python 资源，校验内容集合并构建静态站点
npm run check:build  # 检查构建后的内部链接、静态资源与下载包
npm run validate  # 完整本地验证
npm run preview   # 预览构建结果
```

生成的 `public/projects/*/*-starter.zip` 和 `public/projects/*/*-solution.zip` 被 Git 忽略，以源 `.py` 文件为唯一版本；构建产物仍包含实际 zip。

## 内容模型

项目位于 `src/content/projects/`，支持 `.md` 和 `.mdx`。必填字段由 `src/content.config.ts` 校验，包括标题、摘要、年龄范围、预计时长、难度、学习目标、排序、状态和来源编号。`published` 完整项目还必须填写所需工具与 `resources`。

`resources.runtime` 是资源模型的判别字段：

- `browser-html` 只接受 `index.html` 入口和严格的起始、参考目录，不开放任意文件声明。
- `python-local` 只接受 `main.py` 入口；额外模块必须逐个列入 `supportFiles`，且只能是安全的相对 `.py` 路径。两个下载地址也必须指向对应项目与版本的 zip。

新增 Python 项目后，把起始和参考 `.py` 文件分别放入 `public/projects/<项目>/starter/` 与 `solution/`。打包器会拒绝非 `.py` 文件、符号链接和不安全的文件名，并用固定时间戳与稳定文件顺序生成 zip。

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
