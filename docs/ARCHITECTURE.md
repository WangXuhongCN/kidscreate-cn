# PR0 架构

## 目标与边界

PR0 是可静态托管的互动学习网站的地基，只验证首页、内容集合和 MDX 详情渲染。此阶段不包含互动运行器、账号、云同步、学习进度、真实 AI 服务、硬件连接或后端接口。

## 结构

- `src/pages/`：首页和项目详情的静态路由。
- `src/layouts/`：共享页面骨架与中文元信息。
- `src/styles/`：无框架的基础响应式样式。
- `src/content/projects/`：Markdown/MDX 项目内容。
- `src/content.config.ts`：项目元数据 schema 与来源编号校验。
- `scripts/package_python_projects.py`：只使用 Python 标准库的可复现 zip 打包器。
- `scripts/check-python-projects.test.mjs`：Python 语法、zip 内容与解压后自动输入检查。
- `content/sources.json`：原创及第三方内容、素材的来源登记。
- `.github/workflows/`：持续检查和 GitHub Pages 部署。

## 内容流

1. 作者在 `src/content/projects/` 添加 `.md` 或 `.mdx` 文件。
2. 构建时通过内容集合 schema 校验必填字段、年龄范围与来源编号。
3. 首页读取非草稿项目并按 `order` 排序。
4. 动态路由为每个非草稿项目生成静态详情页。
5. Python 项目的开发与构建前置步骤从源 `.py` 文件生成确定性 zip；详情页只给 `browser-html` 项目提供在线运行入口，给 `python-local` 项目提供本机下载与命令。
6. GitHub Pages 只发布 `dist/` 中的静态产物。

## Runtime 集成语义

- `resources.runtime` 描述资源的交付与运行环境，是页面和构建集成的明确契约，不从文件扩展名或标签猜测。
- `browser-html` 表示静态站点可以直接打开登记的 HTML 入口，因此详情页可以提供在线运行链接；这不代表已经具有网页内编辑器或通用互动运行器。
- `python-local` 表示源目录用于生成完整 ZIP，并由学习者下载后在本机 Python 3.9+ 解释器中运行；它不提供在线运行入口，也不能仅凭修改文案改称为浏览器能力。
- `status` 独立控制索引与详情页发布资格，不改变 runtime 的含义。完整项目只有在资源、内容和对应运行检查通过后才使用 `published`。

## 路径与部署

站点使用 `https://wangxuhongcn.github.io/kidscreate-cn` 作为预期地址，内部链接通过 Astro 的 `BASE_URL` 生成，避免项目页部署到子路径时失效。

## 后续架构约束

- 运行器应先定义安全边界和最小作品格式，再选择具体技术。
- 若未来评审并实现 Pyodide 在线运行，可复用 `resources.starterPath`、`solutionPath`、`entryFile` 与 `supportFiles` 组成文件清单，再接入独立的 stdin/stdout 适配器。当前 `python-local` 只表示下载后本机运行，不代表已有 Pyodide 或浏览器 Python 能力。
- AI 助教应先定义提示、撤架和评价协议，再决定是否接入服务；不能用固定文案冒充 AI。
- 学习记录应先明确本地隐私与数据格式；账号和云同步需要独立评审。
- 新依赖必须说明用途，优先使用 Astro 与浏览器已有能力。

## 依赖说明

`package.json` 中的 `overrides` 只用于把 Astro 间接引入的 `css-select`、`css-what` 和 `domutils` 固定到已修复当前安全公告的版本。升级 Astro 或其 SVG 优化依赖后，应重新运行 `npm audit` 和完整验证，并优先移除不再需要的覆盖项。
