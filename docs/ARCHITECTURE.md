# PR2 架构

## 目标与边界

PR2 在 PR0 静态站点上验证最小互动闭环：选择短示例步骤、修改 HTML/CSS/JS、运行隔离预览、重置、下载和本地恢复。此阶段不包含完整 IDE、账号、云同步、理解评价、真实 AI 服务、硬件连接或后端接口。

## 结构

- `src/pages/`：首页和项目详情的静态路由。
- `src/layouts/`：共享页面骨架与中文元信息。
- `src/styles/`：无框架的基础响应式样式。
- `src/content/projects/`：Markdown/MDX 项目内容。
- `src/content.config.ts`：项目元数据 schema 与来源编号校验。
- `src/interaction/`：独立 demo 数据、版本化存储和作品文档生成等纯逻辑。
- `src/components/InteractionWorkbench.astro`：中文互动界面与静态标签。
- `src/scripts/interaction-workbench.ts`：浏览器事件、预览和下载连接层。
- `tests/`：Node 内置测试运行器执行的纯逻辑测试。
- `content/sources.json`：原创及第三方内容、素材的来源登记。
- `.github/workflows/`：持续检查和 GitHub Pages 部署。

## 内容流

1. 作者在 `src/content/projects/` 添加 `.md` 或 `.mdx` 文件。
2. 构建时通过内容集合 schema 校验必填字段、年龄范围与来源编号。
3. 首页读取非草稿项目并按 `order` 排序。
4. 动态路由为每个非草稿项目生成静态详情页。
5. GitHub Pages 只发布 `dist/` 中的静态产物。

## 互动状态与隐私

- 每个示例只写一个版本化 localStorage key；问候卡片使用 `kidscreate-cn:workspace:v1:greeting-card`。
- 保存值只含格式版本、项目编号、当前步骤、三份代码和更新时间，不保存编辑历史，避免无限增长。
- 每类代码最多 20,000 字符，序列化结果最多 65,000 字符；损坏、超限、项目不符或版本不兼容的数据不会载入。
- 读取、写入或清除失败时降级为当前页面内状态，仍允许编辑、运行和下载，并明确提示未保存或清除失败。
- 数据仅存当前浏览器，不上传。恢复起始版本会覆盖本地记录；清除进度会移除当前示例的 key。

## 预览安全边界

- 宿主页面使用双层 srcdoc iframe，两层都只带 `sandbox="allow-scripts"`，不带 `allow-same-origin`、弹窗、表单或下载权限。
- 内层作品文档的 CSP 使用 `default-src 'none'` 与 `connect-src 'none'`，只允许内联脚本、样式及 data/blob 媒体。
- 外层不含用户代码，并以 `child-src 'none'`、`frame-src 'none'` 限制所有嵌套浏览上下文导航。这样链接、`location.href` 等 iframe 自导航在请求发出前被拦截；仅在内层设置 `default-src` 或 `connect-src` 不具备这个边界。
- 预览不注入任何凭据。内层错误回报器先于任何用户 HTML 安装，只发送无代码内容的固定错误信号；外层先安装来源和编号校验，再转发给宿主。宿主校验外层窗口和每次运行的独立编号。
- 通用运行错误提示引导孩子检查 JS，不声称由 AI 诊断。浏览器对无效 HTML/CSS 的静默容错不属于完整校验器。
- 下载得到用户自己的独立 HTML 文件；它不经过预览外层导航守卫。文件保留限制子资源与 fetch 等连接的 CSP，但不能依靠该 CSP 阻止页面导航。

## 浏览器回归边界

`tests/browser/preview-regressions.mjs` 通过 Playwright 启动真实 Chromium/Chrome，断言正常作品交互、链接/父页面/JS 自导航没有目标网络请求，以及 HTML 早期异常不会显示成功。Chrome 中被 CSP 拦截的内层导航可能进入浏览器错误页；安全断言是请求未发出且未到达目标，不承诺保留被拦截前的预览内容。

目前只验证 Chromium/Chrome。Firefox 和 Safari 对 srcdoc、继承 CSP、sandbox 与错误事件的行为尚未验证，不把 Chromium 结果外推到这些浏览器。

## 与 PR1 内容集成

PR2 不依赖 PR1 文件，演示数据单独放在 `src/interaction/demo.ts`。PR1 完整内容稳定后，将步骤和起始代码映射为 `InteractionDemo`，为每个项目分配独立版本化 key，再把配置传入互动组件；存储和文档生成逻辑已经接受该配置，无需复制状态实现。

## 路径与部署

站点使用 `https://wangxuhongcn.github.io/kidscreate-cn` 作为预期地址，内部链接通过 Astro 的 `BASE_URL` 生成，避免项目页部署到子路径时失效。

## 后续架构约束

- 运行器应先定义安全边界和最小作品格式，再选择具体技术。
- AI 助教应先定义提示、撤架和评价协议，再决定是否接入服务；不能用固定文案冒充 AI。
- 学习记录应先明确本地隐私与数据格式；账号和云同步需要独立评审。
- 新依赖必须说明用途，优先使用 Astro 与浏览器已有能力。

## 依赖说明

`package.json` 中的 `overrides` 只用于把 Astro 间接引入的 `css-select`、`css-what` 和 `domutils` 固定到已修复当前安全公告的版本。升级 Astro 或其 SVG 优化依赖后，应重新运行 `npm audit` 和完整验证，并优先移除不再需要的覆盖项。
