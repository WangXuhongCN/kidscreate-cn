# Raspberry Pi Projects 英文目录规模基线

## 结论

- 查询时间：2027-01-01T14:05:39.778Z（北京时间 2027-01-01 22:05:39）。
- 官方当前英文目录返回 **289 个唯一项目 slug**，项目 ID 也全部唯一。
- 本项目最低独立完整项目数为 **578 个**：`ceil(289 × 2) = 578`。
- [内容规模与章节生产路线图](../roadmap/content-scale-plan.md)规划 **620 个**，比最低目标多 42 个，约为官方基线的 2.15 倍。
- 可复核快照：[raspberry-pi-projects-2027-01-01.json](raspberry-pi-projects-2027-01-01.json)。快照只保存项目标识、URL、分类和版本元数据，不保存教程正文、图片、代码或个人数据。

这里的 289 是官方目录规模基线，不是对本站现有数量的陈述，也不表示官方每张卡片都满足本站定义的“完整项目”质量门槛。

## 官方来源

### 当前目录与前端实际数据源

1. 官方英文目录：<https://projects.raspberrypi.org/en/projects>。
2. 查询时，目录页面加载的前端脚本 `https://projects.raspberrypi.org/assets/index-BMbn6tPL.js` 使用 `https://learning-admin.raspberrypi.org/api/v2` 作为数据端点，并请求 `projects`。
3. 因此，本基线使用与官方目录前端一致的公开请求：

   ```text
   GET https://learning-admin.raspberrypi.org/api/v2/projects?locale=en
   Accept: application/vnd.api+json
   ```

4. 当次响应为 HTTP 200，`Content-Type` 为 `application/vnd.api+json`，顶层只有 `projects` 数组，没有分页游标或第二页链接。响应头的 `Date` 为 `Fri, 01 Jan 2027 14:05:41 GMT`。
5. 当次解码后响应正文的 SHA-256 为 `11d99ed8900b92af614764b1609167fab16a6f875e67b311bbd76b359216ce33`，同样记录在快照中。

前端资源文件名可能随部署变化；长期复核应以目录页当时实际加载的数据源和下列脚本为准，而不是把该资源文件名当作永久接口。

### sitemap 为什么不用于计数

官方 `robots.txt` 指向 `https://projects-static.raspberrypi.org/sitemaps/sitemap.xml.gz`。当次索引只列出 `sitemap1.xml.gz`，其 `lastmod` 为 2019-11-04，内部共有 287 个 `<loc>`，且使用旧式 `/en/<slug>` 路径。它与当前 `/en/projects/<slug>` 目录路由及当前 API 集合不一致，因此只作为发现记录，**不参与当前数量计算**。

## 可复现方法

在仓库根目录运行：

```bash
node scripts/research/raspberry-pi-catalog.mjs
```

需要生成新的带日期快照时，显式指定新文件，不覆盖历史证据：

```bash
node scripts/research/raspberry-pi-catalog.mjs \
  --output docs/research/raspberry-pi-projects-YYYY-MM-DD.json
```

脚本仅使用 Node.js 内置模块，执行以下检查：

1. 请求必须成功，响应必须包含 `projects` 数组。
2. 每条记录必须有非空 `repositoryName`，其 `revision.content.locale` 必须为 `en`。
3. 按 `repositoryName` 作为项目 slug 去重，同时要求项目 ID 唯一；发现重复或语言混入即报错，不静默计数。
4. 为每个 slug 记录规范目录 URL、主技术、难度、步骤数、技术/兴趣/硬件标签、编辑器跳转标记、导入时间和官方修订提交。
5. 输出主技术分布、兴趣标签分布、同标题 slug 组及 `ceil(slug 数 × 2)`。

也可以用 curl 取得同一原始集合，但快照中的散列对应脚本当次保存的解码后响应文本：

```bash
curl --fail --silent --show-error --compressed \
  -H 'Accept: application/vnd.api+json' \
  'https://learning-admin.raspberrypi.org/api/v2/projects?locale=en'
```

## 枚举与排除规则

### 纳入

- 只纳入上述官方 `projects` API 在 `locale=en` 下返回的目录记录。
- 每条记录对应一个唯一 slug，规范 URL 为 `https://projects.raspberrypi.org/en/projects/<slug>`。
- `directToEditor=true` 的记录仍是目录中的独立 slug，保留计数；其编辑器子页不另计。

### 排除

- pathway 及其介绍页，不把学习路径当作项目。
- 项目内的步骤页、打印页、完成页、landing 页和编辑器子页，不把一个项目拆成多项。
- 其他语言版本和英文回退副本；本基线只使用英文目录响应。
- 作者页、搜索页、筛选页、账户/收藏/进度页，以及页眉页脚中的非项目页面。
- 不在官方 `projects` 集合中的站点页面和旧 sitemap 独有条目。

官方 API 中没有单独的 pathway、步骤、作者或检索记录，因此这些排除主要通过限定数据集合和 URL 层级实现，而不是靠标题猜测。

### 同标题与指南类记录

按 slug 去重后，有两组同标题记录：

- `dishwasher-sim` 与 `editor-dishwasher-sim`
- `scary-spot-the-difference` 与 `scary-spot-the-difference-scratch`

它们在官方目录中具有不同 slug 和项目 ID，本次不按标题主观合并。前者是同一技术的不同目录条目，后者分属 Python 与 Scratch。将 289 全量用于目标计算是保守口径：即使后续研究证明某组应语义合并，也不会低估“至少两倍”的目标。

官方目录也会返回标题含 guide、getting started 或 using 的卡片。本次不根据标题自行删除官方项目集合成员，以免无证据猜数；但本站不会因此降低自己的完整项目门槛。非项目页面的排除指目录外页面，不是对官方卡片进行主观课程价值筛选。

## 分类分布

### 主技术

主技术是每条记录最多一个的字段，因此下表合计为 289。

| `primaryTechnology` | 数量 |
| --- | ---: |
| `python` | 91 |
| `scratch` | 89 |
| `3d_and_cad` | 31 |
| `physical_computing` | 28 |
| `web_development` | 28 |
| `ai_and_data` | 17 |
| 未分类（`null`） | 5 |
| **合计** | **289** |

这些标签用于描述官方目录，不代表本站采用相同技术底座；本站不把 Scratch 作为对标或默认技术底座。

### 兴趣标签

兴趣标签可以多选，下表不能相加为项目总数。另有 34 个项目没有兴趣标签。

| `interestLabels` | 项目数 |
| --- | ---: |
| `games` | 95 |
| `art` | 74 |
| `communication` | 48 |
| `nature` | 34 |
| `science` | 28 |
| `health` | 20 |
| `music` | 20 |
| `sports` | 19 |
| `stories` | 15 |
| `space` | 15 |

## 硬性目标与滚动复核

设当次官方唯一项目 slug 数为 `B`，本站最低目标为：

```text
N_min = ceil(2 × B) = ceil(2 × 289) = 578
```

当前生产容量定为 620，余量为 `620 - 578 = 42`。这 42 个是审核淘汰、语义重复或官方目录增长时的容量缓冲，不允许靠换皮或重复模板填满。

每个生产波次开始前应重新运行脚本并记录新快照。承诺目标采用 `max(578, ceil(2 × B_current))`：官方目录增加时上调剩余生产目标，不因官方后续下架而自动降低已经承诺的 578；若 `B_current > 310`，620 不再足够，必须先修订章节容量再继续量产。

## 证据边界

- 本基线完整描述的是**当次官方公开英文目录 API 返回的集合**，不包括未公开、隐藏、草稿、归档或已下架内容，也不声称覆盖官方历史全部项目。
- 响应没有分页元数据，脚本也没有用猜测分页参数补数；如果官方未来改为分页或增加筛选条件，必须先更新枚举方法并记录证据。
- 本次没有逐项审计官方项目的可运行性、课程完整性或许可，也没有把官方“项目”标签直接等同于本站完整项目。
- 快照是时间点证据，实时重跑得到不同数量时应保留新旧文件并说明差异，不能篡改旧快照迎合目标。
- 研究只读取公开元数据，没有复制 Raspberry Pi 教程正文、图片或代码，也不暗示任何官方关联。
