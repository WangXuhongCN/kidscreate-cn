# Python 文字互动章节

本章包含两个完整的原创本地 Python 3.9+ 项目：

| 项目 | 课程正文 | 起始代码 | 参考代码 | 主要概念 |
| --- | --- | --- | --- | --- |
| 魔法名字生成器 | `src/content/projects/magic-name-generator.mdx` | `public/projects/magic-name-generator/starter/main.py` | `public/projects/magic-name-generator/solution/main.py` | 输入、字符串、列表 |
| 数字探险家 | `src/content/projects/number-explorer.mdx` | `public/projects/number-explorer/starter/main.py` | `public/projects/number-explorer/solution/main.py` | 条件、循环、随机 |

## 运行与下载方式

两个项目均为 `status: published`，会进入首页索引并生成详情页。它们声明 `resources.runtime: python-local`，页面明确提示需要本机 Python 3.9+，不显示浏览器在线运行入口，也不需要第三方包或 Python 后端。

详情页提供起始包与参考包下载。以“魔法名字生成器”起始包为例，下载并解压后运行：

```bash
cd magic-name-generator-starter
python3 main.py
```

部分 Windows 电脑使用 `python main.py`。其他三个包采用相同的目录和命令规则。课程正文包含逐步修改任务、理解检查、自主挑战和许可说明。

作者也可以直接从仓库运行源文件：

```bash
python3 public/projects/magic-name-generator/starter/main.py
python3 public/projects/magic-name-generator/solution/main.py
python3 public/projects/number-explorer/starter/main.py
python3 public/projects/number-explorer/solution/main.py
```

## 内容模型与资源边界

`browser-html` 与 `python-local` 使用 discriminated union 分开校验。浏览器资源仍只接受 `index.html`；本地 Python 资源使用以下字段：

- `starterPath`、`solutionPath`：严格限定到对应项目的 `starter/` 或 `solution/` 目录。
- `entryFile`：固定为 `main.py`。
- `supportFiles`：额外 Python 模块的安全相对路径列表，当前两个项目均为空列表。
- `starterDownload`、`solutionDownload`：构建后 zip 的站点相对路径。

模型不允许任意扩展名、绝对路径或 `..` 路径。打包器另外拒绝符号链接和任何非 `.py` 文件；每个变体目录当前只能包含入口及辅助 `.py` 文件。

## 可复现打包

安装 Python 3.9 或更高版本后运行。打包器启动时会拒绝低于 3.9 的解释器：

```bash
npm run pack:python
```

打包器仅使用 Python 标准库，动态发现同时具有起始与参考 `main.py` 的项目。zip 内只有一个 `<项目>-<版本>/` 顶层目录，文件按相对路径排序，时间戳固定为 1980-01-01，使用存储模式避免压缩库版本影响字节结果。生成的 zip 被 Git 忽略，`npm run dev` 与 `npm run build` 会自动重新生成。

## 验证

完整站点检查仍使用：

```bash
npm run validate
```

其中 Python 专项测试会：

- 用 `compile` 做不写入缓存的语法检查。
- 检查四个 zip 的 CRC、文件清单、固定时间戳和源文件 SHA-256 一致性。
- 再打包一次并比较整个 zip 的 SHA-256，验证可复现性。
- 把四个 zip 分别解压到临时目录，向 `main.py` 提供自动 stdin，检查退出状态、stderr 和关键中文输出。
- 在构建后检查详情页、相对链接、zip 是否存在以及构建产物与源 zip 是否逐字节一致。

CI 通过 `actions/setup-python` 提供 Python 3.12。本地可用 `PYTHON` 环境变量指定解释器路径。

## 后续在线运行接口

当前没有 Pyodide 或其他浏览器 Python 运行器。未来若单独评审该能力，可复用 `starterPath`、`solutionPath`、`entryFile` 和 `supportFiles` 作为文件加载清单，并设计 stdin/stdout 适配器；不得仅修改页面文案就把本地项目标成在线运行。

## 来源与许可

两个项目的课程文字与学习设计采用 CC BY-SA 4.0，Python 起始与参考代码采用 Apache-2.0。四个生成 ZIP 分别登记在两个项目的代码来源条目中，沿用 Apache-2.0；所有内容均为原创，未使用第三方图片、字体、音频或代码包，逐项登记见 `content/sources.json`。
