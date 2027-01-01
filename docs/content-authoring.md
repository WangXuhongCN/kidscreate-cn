# 项目内容 authoring 与规模清单

本文面向后续分章节、小批量交付原创项目的作者和智能体。工具只检查内容结构、来源登记和统计，不生成课程正文，不访问外部网站，也不代替教育内容与许可评审。

## 当前清单

- `content/inventory.json`：稳定、机器可读的完整清单，`schemaVersion` 当前为 `1`。
- `content/inventory.md`：供评审阅读的表格。
- 两份文件都由 `npm run content:inventory` 生成，不要手动编辑。
- `npm run check:content-inventory` 会运行测试、检查内容并拒绝过期清单；该命令已接入 `npm run validate`。
- 生成物在 `.gitattributes` 中固定使用 LF；一致性检查同时接受工作树中的 CRLF 换行，但内容差异仍会失败。

PR0 当前输出为：项目总数 `1`，完整项目 `0`，`example` 为 `1`，`draft` 和 `published` 均为 `0`。`greeting-card` 明确保持短示例身份，不通过修改统计口径凑完整项目数。

清单按状态、章节、6–12 岁适用年龄、运行环境和项目路径统计。年龄按项目适用范围逐岁计数，一个 8–10 岁项目会同时进入 8、9、10 岁三行，因此年龄各行不能直接相加得到项目总数。

## 小批量创建草稿

每次创建一个项目，确认检查通过后再创建下一个。不要批量自动生成正文。

```bash
npm run content:new -- \
  --slug wind-story \
  --title "风中的故事" \
  --chapter chapter-01 \
  --chapter-title "文字与表达" \
  --runtime browser
```

命令会：

1. 拒绝重复 slug、规范化标题冲突和既有文件覆盖。
2. 创建 `src/content/projects/wind-story.mdx`，状态固定为 `draft`。
3. 创建 `public/projects/wind-story/starter/` 和 `solution/`，以 `.gitkeep` 保留空目录。
4. 在 `content/sources.json` 添加原创课程登记骨架，并登记项目 MDX 路径。
5. 自动更新两份清单。`order` 取当前最大值加一，不要求全局连续。

标题为空、规范化后为空或超过 40 字时，命令会在首次写盘前拒绝。后续写入或清单生成失败时，会清理本次项目与资源目录，并恢复来源登记和清单原文件，修复原因后可直接重试。

可选参数：

- `--chapter` 与 `--chapter-title`：稳定章节编号和中文名称；缺省为 `unassigned` / `未分章`。同一章节 ID 的名称必须一致。
- `--runtime`：运行环境标识，如 `browser`、`local`、`python` 或后续评审确定的其他值；缺省为 `unspecified`，不预设技术底座。
- `--entry-file`：起始资源和参考实现的入口文件，缺省为 `index.html`，可传安全的相对路径。与 PR1 合并时，其当前 Astro schema 仍只接受 `index.html`；采用其他入口前需单独扩展内容模型，不能绕过 schema。

脚手架中的摘要、学习目标、工具、标签和正文都是待补占位内容。`published` 项目若仍含这些占位值、草稿标记、`unassigned` 或 `unspecified`，检查会失败。

## 分章并行约定

每个作者或智能体负责明确的章节 ID，小批量提交，避免同时改写同一项目：

1. 开始批次前同步目标分支，并阅读现有 `content/inventory.json`，选择不冲突的 slug、标题和章节名称。
2. 每个项目单独运行脚手架；保留 `draft`，手工完成教育设计、正文、起始资源和参考实现。
3. 课程文字与代码、图片、字体、音频等素材分别核查许可，并登记到 `content/sources.json`。项目目录下除 `.gitkeep` 外的每个实际资源文件都必须出现在某一登记项的 `assets` 中。
4. 运行 `npm run content:inventory` 和 `npm run validate`，在 PR 中列出本批项目、状态和实际检查结果。
5. 合入后若清单冲突，以合入后的全部项目重新运行生成命令，不手工修改统计数字。

`chapter` 与 `runtime` 是清单工具读取的可选 frontmatter 字段。当前 PR0/PR1 内容可以暂时归为 `unassigned` 和 `unspecified`；新草稿应填写实际值，发布脚手架项目前必须替换缺省值。 Astro 当前会忽略这两个额外字段，清单工具会完整保留它们。

## 发布完整项目

只有 `status: published` 计入完整项目。`draft` 和 `example` 都不会计入，即使它们已有部分资源。

将草稿改为 `published` 前必须完成并通过以下检查：

- 基础字段完整：标题、摘要、年龄、时长、难度、学习目标、标签、排序和来源编号。
- 教育字段完整：`learningGoals` 和 `tools` 均有实际内容，不含脚手架占位值。
- 正文包含“理解检查”“参考答案”“再创作挑战”“来源与许可”章节，并移除草稿脚手架标记。
- `resources.starterPath` 为 `projects/<slug>/starter/`，`resources.solutionPath` 为 `projects/<slug>/solution/`。
- 两个目录中的 `resources.entryFile` 都真实存在；项目资源全部有来源与许可登记。
- 项目 MDX 自身列入其 `sourceId` 对应登记项的 `assets`。PR0 的 `greeting-card` 是唯一例外。

工具不会判断课程是否足够好，也不会把“文件存在”当作教育评审通过。发布前仍需作者实际试做并核查儿童可理解性、来源和许可。

## PR0 兼容边界

兼容规则只匹配 `src/content/projects/greeting-card.mdx`，且状态必须为 `example`、来源编号必须为 `original-pr0-greeting-card`。该文件可以不列入来源登记的 `assets`，因为 PR0 登记项原本只覆盖原创文字说明。

其他项目，包括新的 `example` 和 `draft`，都必须登记自身 MDX 路径。非法状态、重复 slug、标题冲突、缺失来源、失效资源路径等规则对旧示例同样生效，不做普遍放宽。

## 与 PR1 的集成

PR1 的 `forest-letter` 使用 `tools`、`resources.starterPath`、`resources.solutionPath` 和 `resources.entryFile`，本工具直接复用这些字段，并已有兼容测试。合入 PR1 时应同时保留：

- PR1 的 `check:content` 和 `scripts/check-project-content.test.mjs`，用于该项目学习路径与互动行为检查。
- 本分支的 `check:content-inventory` 和 `scripts/content-inventory.test.mjs`，用于全库规模、冲突、许可资源和清单检查。

PR1 的完整项目可以暂不填写 `chapter` 和 `runtime`，清单会诚实显示 `unassigned` / `unspecified`，不会因此把它排除出完整项目。后续目录策略确定后，可再小批量补充分章信息。
