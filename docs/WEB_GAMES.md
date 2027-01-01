# Web 小游戏章节说明

## 本章范围

本批包含“星际救援”和“彩虹接雨”两个原创完整项目，均提供可运行的起始版、参考答案和六个中文小步。作品直接使用浏览器打开，无构建步骤、外部资源或网络请求；本章不加入网页内运行器、账号、进度保存或 AI 后端。

## 不同的学习机制

| 项目 | 输入方式 | 核心规则 | 主要概念 |
| --- | --- | --- | --- |
| 星际救援 | 按钮、左右方向键，参考答案增加 A/D | 两个离散格子的编号相等时救援并计分 | 事件、函数复用、变量、相等判断 |
| 彩虹接雨 | 开始按钮、滑块控制小桶 | 雨滴到达接雨高度且水平距离足够近时接住 | 连续下落、碰撞条件、速度与数量变量 |

两个项目不是更换角色和图片的同一游戏：输入、位置表示、成功条件和时间推进方式均不同。建议按表中顺序学习，先理解“调用同一个动作”，再理解“两个条件同时成立”。

## 文件与许可

- 课程内容位于 `src/content/projects/star-rescue.mdx` 和 `src/content/projects/rainbow-rain.mdx`。
- 静态作品分别位于 `public/projects/star-rescue/` 和 `public/projects/rainbow-rain/`，每个版本包含 `index.html`、`style.css` 与一个 JavaScript 文件。
- 原创课程文字采用 CC BY-SA 4.0，原创代码与 CSS 图形采用 Apache-2.0，资源登记见 `content/sources.json`。
- 本章专属结构与逻辑检查位于 `scripts/check-web-games.test.mjs`，可运行 `node --test scripts/check-web-games.test.mjs`；全站仍使用 `npm run validate`。
- `scripts/verify-web-games-browser.mjs` 使用 Chrome DevTools 协议实测四个本地页面。先在 `9333` 端口启动支持远程调试的 Chrome，再运行 `node scripts/verify-web-games-browser.mjs`；脚本输出交互证据，并在 `/tmp` 保存四张完成画面。

## 人工验收要点

两个版本都应分别检查，而不是只检查参考答案：

1. 星际救援：按钮和键盘都能移动；格子不同不加分，格子相同加 1 分；达到目标后显示完成消息并停止移动。
2. 彩虹接雨：开始后雨滴持续下落，滑块能移动小桶；对准后数量增加，移远后落空不加分；达到目标后停止下落。
3. 离线：直接打开本地 `index.html` 即可运行，开发者工具网络面板不应出现外部资源请求。
