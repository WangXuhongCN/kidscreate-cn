# PR5Q：算法与迷宫章节说明

本分支只新增“算法与迷宫”章节的两个完整项目，不修改共享运行器、其他章节或全站索引文件。

- `sorting-animator`：真实冒泡排序状态机，比较与交换分开推进，支持单步、自动、暂停和重置。
- `maze-pathfinder`：基于队列的网格搜索，维护访问标记与来源记录，覆盖找到路线和无路可走两种终止状态。

两个项目均提供可运行起始版、参考版、ZIP 起始下载包、六个中文小步、理解检查、自主挑战与原创许可登记。算法代码不依赖网络、第三方素材或预设动画。

## 专属验证

```bash
npm run validate
node --test scripts/check-algorithms.test.mjs
node scripts/package-algorithms.mjs
node scripts/check-algorithms-browser.mjs
```

算法测试直接加载浏览器使用的同一份状态机代码，检查正确性、重复数字、单元素、非法输入、最短路线、无路地图、状态上限与终止后不再推进。浏览器检查使用本机 Chrome 的无头模式，通过实际点击验证单步、自动、暂停、完成和重置，不只检查静态 HTML。
