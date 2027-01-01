# 环保与生活编程：第一批项目

本批次只包含两个原创完整项目，不修改全站索引、共享页面或其他章节。

| 项目 | 核心机制 | 数据边界 |
| --- | --- | --- |
| `water-observatory` | 合计、平均数、最高值、每日目标比较、表格与柱状图 | 家庭名称和数字全部虚构，不收集真实账单，不形成真实用水结论 |
| `low-carbon-travel` | 规则查找、乘法小计、合计、目标比较、表格与柱状图 | 点数和次数全部虚构，不是碳排放换算，不收集真实位置或行程 |

每个项目都有本地可运行的 `starter`、一种修改后的 `solution`、六步中文课程、理解检查、自主挑战和起始文件 ZIP。四套作品只引用同目录的 HTML、CSS 和 JavaScript，无外部服务或第三方素材。

## 维护与验证

```sh
npm ci
node scripts/package-eco-life.mjs
npm run validate
node --test scripts/check-eco-life.test.mjs
```

章节测试覆盖课程结构、离线资源、ZIP 新鲜度、JavaScript 语法、页面渲染、计算结果、相等与零值边界、非法数据、来源登记，以及构建后的页面和内部链接。构建链接测试读取 `dist`，因此应先运行 `npm run validate`。
