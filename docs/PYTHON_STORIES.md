# Python 文字互动章节

本章包含两个完整的原创本地 Python 3 项目：

| 项目 | 课程正文 | 起始代码 | 参考代码 | 主要概念 |
| --- | --- | --- | --- | --- |
| 魔法名字生成器 | `src/content/projects/magic-name-generator.mdx` | `public/projects/magic-name-generator/starter/main.py` | `public/projects/magic-name-generator/solution/main.py` | 输入、字符串、列表 |
| 数字探险家 | `src/content/projects/number-explorer.mdx` | `public/projects/number-explorer/starter/main.py` | `public/projects/number-explorer/solution/main.py` | 条件、循环、随机 |

## 当前运行方式

两个项目的起始版和参考版都能在本地终端直接运行，只需要 Python 3，不需要第三方包。本 PR 不添加 HTML 外壳、在线运行器或 Python 后端。

在仓库根目录运行：

```bash
python3 public/projects/magic-name-generator/starter/main.py
python3 public/projects/magic-name-generator/solution/main.py
python3 public/projects/number-explorer/starter/main.py
python3 public/projects/number-explorer/solution/main.py
```

部分 Windows 电脑使用 `python` 代替 `python3`。课程正文包含逐步修改任务、理解检查、自主挑战和许可说明。

## 为什么暂不发布到网页

PR1 的内容模型要求 `published` 项目填写 `resources`，而 `resources.entryFile` 只接受 `index.html`。两个 Python 项目的实际入口都是 `main.py`，因此本 PR 保留完整课程和工具信息，但使用 `status: draft`，不伪造 HTML 入口，也不修改共享 schema 或全站索引。

后续 Python 集成需要在独立 PR 中完成：

- 扩展共享运行环境模型，使 Python 项目能声明 `main.py` 入口和 `python` 运行环境。
- 决定本地文件下载或安全运行器的呈现方式，再接入项目页面与索引。
- 为 Python 项目增加通用的资源结构检查；通过后再把状态改为 `published` 并补齐合法资源字段。

## 本 PR 验证

站点检查仍使用：

```bash
npm run validate
```

Python 文件使用 `compile` 做不写入缓存的语法检查，再用子进程向四个入口提供自动输入，确认正常退出并输出中文回应。实际命令与结果记录在 stacked PR 的测试说明中。

## 来源与许可

两个项目的课程文字与学习设计采用 CC BY-SA 4.0，Python 起始与参考代码采用 Apache-2.0。所有内容均为原创，未使用第三方图片、字体、音频或代码包；逐项登记见 `content/sources.json`。
