# 60 个精品项目成长图

本文件由 `node scripts/research/check-project-growth-graph.mjs --write` 从 `project-growth-graph.json` 生成；修改关系时请编辑 JSON 并重新校验。

> 当前验收目标为 60 个精品项目及项目级掌握关系。双倍/620 已被所有者于 2027-01-01 的决策取代；官方 289 基线仅保留为历史研究。

## 阅读规则

- 结构为 24 个核心主干、24 个兴趣选修、12 个综合作品。60 不是孩子全部刷完的数量；典型路径为 24 主干 + 一个方向 6 选修 + 1–2 综合。
- 每个核心/选修六项目单元均为 3 个引导 + 2 个自主设计 + 1 个独立创作/展示。箭头表示能力可迁移关系，不是强制长队。
- `open-pr-pilot` 只表示开放 PR 中已有试点；`planned` 表示规划。两者都不是已发布完成项目，当前完成计数为 0。
- `open-creation` 是“开放再创作（非项目、不计数）”，允许作为迁移终点但不计入 60。

| 类别 | 数量 | 验收重点 |
| --- | ---: | --- |
| 核心主干 | 24 | 四个六项目单元，覆盖长期必备能力 |
| 兴趣选修 | 24 | 四个六项目方向，典型路径只选一个方向 |
| 综合作品库 | 12 | 选择 1–2 个完成跨单元整合与展示 |

## 核心主干一：互动与表达

单元 ID：`core-expression`；项目数：6。

| 项目 / slug | 先修项目 | 先修能力 | 新增概念 | 作品成果 | 理解/掌握证据 | 后续可迁移项目 | distinctFrom |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **森林来信**<br>`forest-letter`<br>引导 · 6–9 岁 · 开放 PR 试点 | 无（入口项目） | 无需编程先修；能阅读短句并操作按钮 | 顺序；按钮事件；文本与天气状态 | 能随天气和按钮回应变化的互动森林来信 | 能预测按钮后的状态变化，并独立修改天气与回应讲出新情境 | `mood-radio`<br>`rhyme-lab`<br>`responsive-moon` | 以单一信件和天气事件建立顺序，不涉及 mood-radio 的多状态条件或 rhyme-lab 的文字规则。 |
| **情绪小电台**<br>`mood-radio`<br>引导 · 7–10 岁 · 开放 PR 试点 | `forest-letter` | 能预测事件结果并修改文本 | 多状态；条件判断；状态与反馈对应 | 根据心情按钮切换节目和安慰话的互动电台 | 能画出三种心情的状态转移，并新增一种心情且解释每个分支 | `expression-studio`<br>`star-rescue` | 重点是离散情绪状态与条件分支，不是 forest-letter 的单事件顺序或 responsive-moon 的表单输入。 |
| **中文押韵实验室**<br>`rhyme-lab`<br>引导 · 8–12 岁 · 开放 PR 试点 | `forest-letter` | 能修改文本并观察事件输出 | 原创词表；字符串规则；列表与条件协作 | 能组装诗句并检查句尾规则的押韵工具 | 能用新词表证明句尾检查有效，并解释列表、条件和状态各自作用 | `story-path-designer`<br>`magic-name-generator`<br>`word-chain` | 以中文句尾规则和原创词表为核心，区别于 magic-name-generator 的 Python 随机组合和 word-chain 的轮流游戏状态。 |
| **故事分路设计师**<br>`story-path-designer`<br>自主设计 · 7–10 岁 · 规划 | `forest-letter`<br>`rhyme-lab` | 能修改事件与文字规则；能预测简单条件结果 | 分支图；路径状态；叙事约束 | 至少两条有意义路径和可回到起点的互动故事 | 能追踪两条路径的状态，并修复一条无法到达或无法返回的路线 | `my-interactive-exhibition` | 成果是可达性可检验的分支叙事图，不是 rhyme-lab 的单句生成或单纯增加故事段落。 |
| **多感官表达工作室**<br>`expression-studio`<br>自主设计 · 7–10 岁 · 规划 | `mood-radio`<br>`rhyme-lab` | 能解释状态分支；能使用列表组织表达素材 | 文字/声音/视觉反馈组合；键盘可达性；观众测试 | 可用键盘操作并组合文字、颜色和声音的表达作品 | 能根据观众测试修改一种反馈，并证明不用鼠标也能完成主要流程 | `my-interactive-exhibition`<br>`accessible-color-lab`<br>`fingertip-kaleidoscope`<br>`color-rhythm-box` | 强调多通道反馈和可达性设计，区别于 mood-radio 的固定情绪分支及后续专项配色工具。 |
| **我的互动表达展**<br>`my-interactive-exhibition`<br>独立创作/展示 · 8–12 岁 · 规划 | `story-path-designer`<br>`expression-studio` | 能设计可达分支；能测试多通道反馈 | 独立需求；展品组织；讲解与迭代 | 由儿童自定主题、包含分支与多通道反馈的互动展览 | 能向同伴讲解设计取舍，并依据观察记录完成一次非表面修改 | `interactive-story-world`<br>`story-art-gallery`<br>`young-maker-portfolio` | 由儿童独立确定主题与展品结构，不能将 story-path-designer 或 expression-studio 原作品直接改名计数。 |

## 核心主干二：Web 与游戏

单元 ID：`core-web-games`；项目数：6。

| 项目 / slug | 先修项目 | 先修能力 | 新增概念 | 作品成果 | 理解/掌握证据 | 后续可迁移项目 | distinctFrom |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **无障碍配色实验室**<br>`accessible-color-lab`<br>引导 · 9–12 岁 · 开放 PR 试点 | `expression-studio` | 能操作并测试多通道反馈 | 语义 HTML；对比度；控件状态与可读性 | 能计算对比度并检查文字和按钮状态的配色实验页 | 能用对比度数据解释修改，并找出键盘和不同状态下的可读性问题 | `campus-event-home`<br>`personal-info-guard` | 以真实网页可访问性测量为目标，区别于 color-rhythm-box 的声音触发和 color-detector 的分类错误分析。 |
| **会回应的月亮**<br>`responsive-moon`<br>引导 · 6–9 岁 · 开放 PR 试点 | `forest-letter` | 能预测按钮事件和文本变化 | 表单输入；提交事件；输入与回应模板 | 记住访客愿望并生成个性化回应的月亮网页 | 能解释输入如何进入回应，并处理空白或过长输入的边界情况 | `campus-event-home`<br>`spatial-card` | 核心是表单输入和回应模板，不是响应式布局，也不重复 forest-letter 的固定按钮事件。 |
| **星际救援**<br>`star-rescue`<br>引导 · 7–10 岁 · 开放 PR 试点 | `mood-radio` | 能解释事件与状态反馈 | 键盘移动；坐标；碰撞与计分 | 用按钮和方向键驾驶救援船完成救援计分的游戏 | 能根据坐标预测碰撞，并修改地图后验证移动、救援和计分边界 | `rules-arcade`<br>`moon-gravity-jump` | 以定向移动和位置碰撞为核心；rainbow-rain 只作为连续高度且水平距离碰撞的进阶挑战，不另占独立名额。 |
| **规则街机改造所**<br>`rules-arcade`<br>自主设计 · 8–12 岁 · 规划 | `star-rescue` | 能解释移动、碰撞和计分 | 游戏规则设计；状态机；难度与公平性 | 具有新胜利条件和可解释难度曲线的原创街机游戏 | 能用状态图说明胜负条件，并根据试玩数据调整规则而非只改速度 | `web-game-showcase`<br>`fraction-slicer` | 必须改变玩家决策和胜负规则，不能仅替换 star-rescue 的角色、速度或关卡。 |
| **校园活动主页**<br>`campus-event-home`<br>自主设计 · 8–12 岁 · 开放 PR 试点 | `accessible-color-lab`<br>`responsive-moon` | 能检查语义与可读性；能处理表单输入 | 信息架构；语义区块；响应式卡片布局 | 内容完整、键盘可用且适配不同屏幕的虚构校园活动主页 | 能说明信息分组理由，并用窄屏、键盘和内容变更测试证明布局稳健 | `web-game-showcase` | 重点是信息架构与响应式页面，不重复 responsive-moon 的输入回应或游戏规则。 |
| **Web 游戏发布展**<br>`web-game-showcase`<br>独立创作/展示 · 9–12 岁 · 规划 | `rules-arcade`<br>`campus-event-home` | 能设计游戏规则；能构建可访问的信息页面 | 作品导航；用户测试；发布说明 | 包含原创游戏、规则说明和可访问展示页的完整发布作品 | 能让新用户独立完成游戏，并根据测试修正说明或导航中的实际障碍 | `animation-workshop`<br>`interactive-story-world`<br>`robot-discovery-museum` | 综合成果必须包含新游戏与发布测试，不是 campus-event-home 加几个项目链接。 |

## 核心主干三：Python 基础

单元 ID：`core-python`；项目数：6。

| 项目 / slug | 先修项目 | 先修能力 | 新增概念 | 作品成果 | 理解/掌握证据 | 后续可迁移项目 | distinctFrom |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **魔法名字生成器**<br>`magic-name-generator`<br>引导 · 8–12 岁 · 开放 PR 试点 | `rhyme-lab` | 能使用词表和文字规则 | Python 输入输出；字符串与列表；随机组合 | 根据名字和兴趣组合魔法称号的 Python 程序 | 能追踪一次输入到输出的过程，并修改列表和组合规则避免无意义结果 | `prime-detective`<br>`geometry-garden`<br>`button-vote`<br>`word-chain` | 把词表能力迁移到 Python 随机组合，区别于 rhyme-lab 的句尾验证和 number-explorer 的数字循环候选项目。 |
| **质数侦探社**<br>`prime-detective`<br>引导 · 9–12 岁 · 开放 PR 试点 | `magic-name-generator` | 能运行并修改 Python 输入输出 | 循环搜索；因数与边界；测试用例 | 能寻找因数并暴露边界错误的质数判断工具 | 能为 0、1、2 和大数设计测试，并解释循环停止条件与结果 | `sorting-animator`<br>`maze-pathfinder` | 以因数搜索和边界测试为核心，不与 number-explorer 的猜数字循环同时占主干名额。 |
| **几何花园**<br>`geometry-garden`<br>引导 · 8–12 岁 · 开放 PR 试点 | `magic-name-generator` | 能修改 Python 值并观察输出 | 海龟坐标；循环重复；几何参数 | 由循环和参数控制花朵数量、大小与间距的海龟花园 | 能预测参数变化后的几何结构，并设计一种仍需验证间距的新花型 | `python-toolkit`<br>`fingertip-kaleidoscope` | 重点是循环几何与参数约束；night-constellations 暂作候选，避免两个海龟绘图项目重复计数。 |
| **排序动画师**<br>`sorting-animator`<br>自主设计 · 10–12 岁 · 开放 PR 试点 | `prime-detective` | 能解释循环、比较和边界测试 | 列表比较与交换；冒泡排序；算法单步可视化 | 可单步观察比较和交换过程的排序动画 | 能手算一轮排序并指出动画与算法不一致之处，再改变比较规则验证 | `python-toolkit`<br>`weather-observer`<br>`moon-gravity-jump` | 以比较/交换和算法状态可视化为核心，区别于 maze-pathfinder 的队列搜索和 weather-observer 的数据图表。 |
| **迷宫寻路器**<br>`maze-pathfinder`<br>自主设计 · 10–12 岁 · 开放 PR 试点 | `prime-detective`<br>`star-rescue` | 能使用循环与测试；能理解网格坐标和碰撞 | 网格建模；队列搜索；访问标记与终止 | 能逐步展示搜索过程并处理无解地图的迷宫寻路器 | 能预测队列变化，并用新路障和无解地图解释搜索为何结束 | `python-toolkit`<br>`obstacle-car`<br>`little-city-dispatcher` | 使用显式搜索算法，区别于 obstacle-car 的局部传感规则和 robot-parcel 的命令序列调试。 |
| **我的 Python 工具箱**<br>`python-toolkit`<br>独立创作/展示 · 10–12 岁 · 规划 | `sorting-animator`<br>`geometry-garden`<br>`maze-pathfinder` | 能组织循环与函数；能解释一种算法的执行过程 | 模块接口；函数复用；自动测试与文档 | 解决自选问题、带测试和使用说明的 Python 小工具集 | 能说明模块边界，并为正常、边界和错误输入提供可重复测试 | `young-maker-portfolio` | 必须形成新的工具接口和测试，不得把 sorting-animator、geometry-garden、maze-pathfinder 打包后重复计数。 |

## 核心主干四：数据与创作

单元 ID：`core-data`；项目数：6。

| 项目 / slug | 先修项目 | 先修能力 | 新增概念 | 作品成果 | 理解/掌握证据 | 后续可迁移项目 | distinctFrom |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **班级天气观察员**<br>`weather-observer`<br>引导 · 8–12 岁 · 开放 PR 试点 | `sorting-animator` | 能处理列表、比较和逐步观察 | 虚构数据记录；分类统计；柱状图 | 可修改天气记录、分类规则和图表的观察仪表盘 | 能手算一组分类结果，并解释数据或规则变化为何改变图表 | `low-carbon-travel`<br>`water-observatory`<br>`seed-growth-lab`<br>`color-detector` | 以分类记录与图表对应为核心，区别于 sorting-animator 的算法动画和 color-detector 的误判分析。 |
| **社区低碳出行**<br>`low-carbon-travel`<br>引导 · 8–12 岁 · 开放 PR 试点 | `weather-observer` | 能核对记录、统计和图表 | 单位与权重；方案比较；表格验算 | 比较虚构出行方案并能验算点数和图表的决策工具 | 能手算两个方案并指出权重变化何时改变结论，同时说明虚构数据边界 | `water-observatory`<br>`data-story-studio` | 重点是单位、权重和方案比较，区别于 weather-observer 的分类统计和 water-observatory 的每日记录阈值。 |
| **个人信息守门员**<br>`personal-info-guard`<br>引导 · 8–12 岁 · 开放 PR 试点 | `accessible-color-lab` | 能检查网页规则和边界状态 | 敏感信息分类；默认拒绝；隐私边界测试 | 能识别虚构消息风险并解释未知类型处理方式的守门工具 | 能设计未知类型和伪装输入测试，并证明规则不会默认放行 | `data-story-studio`<br>`ai-answer-inspector`<br>`fairness-detective` | 以隐私分类和默认拒绝为核心，区别于 ai-answer-inspector 的事实证据与不确定性判断。 |
| **家庭用水观察站**<br>`water-observatory`<br>自主设计 · 8–12 岁 · 开放 PR 试点 | `weather-observer`<br>`low-carbon-travel` | 能核对图表；能验算单位与比较规则 | 每日时间序列；目标阈值；统计与提示联查 | 联动展示虚构用水记录、每日目标和条件提示的观察站 | 能找出统计、图表或提示中的不一致，并用新记录验证修复 | `community-data-exhibition`<br>`school-science-fair`<br>`living-art-greenhouse`<br>`little-city-dispatcher` | 以时间序列和阈值联查为核心，不重复 low-carbon-travel 的方案权重比较。 |
| **数据故事工作室**<br>`data-story-studio`<br>自主设计 · 9–12 岁 · 规划 | `low-carbon-travel`<br>`personal-info-guard` | 能验算比较结果；能识别隐私与边界风险 | 图表选择；证据链；匿名化与误导检查 | 围绕一个问题组织图表、解释和隐私说明的数据故事 | 能反驳一张误导图，并用原始记录支持每句结论且删除不必要个人信息 | `community-data-exhibition`<br>`city-data-atlas` | 重点是证据表达与隐私，不是给 water-observatory 换标题或增加装饰性图表。 |
| **社区数据策展人**<br>`community-data-exhibition`<br>独立创作/展示 · 10–12 岁 · 规划 | `water-observatory`<br>`data-story-studio` | 能联查记录、图表和提示；能说明证据与隐私边界 | 自主提问；数据局限；公众答辩 | 由儿童提出问题、分析许可数据并回应质疑的社区数据展览 | 能区分数据事实、模型推断和未知项，并根据质疑补充或收缩结论 | `school-science-fair`<br>`city-data-atlas`<br>`young-maker-portfolio`<br>`community-invention` | 要求新的研究问题和公开答辩，不能将 water-observatory 与 data-story-studio 原内容并排展示后计数。 |

## 兴趣选修一：游戏与 Web

单元 ID：`elective-games-web`；项目数：6。

| 项目 / slug | 先修项目 | 先修能力 | 新增概念 | 作品成果 | 理解/掌握证据 | 后续可迁移项目 | distinctFrom |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **班级词语接龙**<br>`word-chain`<br>引导 · 8–12 岁 · 开放 PR 试点 | `rhyme-lab`<br>`magic-name-generator` | 能使用词表；能处理字符串和列表 | 轮流状态；重复词检测；错误与无词可接处理 | 支持双人轮流、规则校验和结束状态的词语接龙 | 能构造重复、错误和无词可接用例，并解释每轮状态如何变化 | `quiz-engine`<br>`local-turn-tournament` | 核心是轮流游戏状态和结束规则，区别于 rhyme-lab 的句尾检查及单人街机碰撞。 |
| **分数切切乐**<br>`fraction-slicer`<br>引导 · 7–10 岁 · 开放 PR 试点 | `rules-arcade` | 能解释事件、状态和反馈规则 | 分子分母状态；图形等分；即时数学反馈 | 能切分、点亮并验证分子分母变化的互动星光派 | 能预测操作后的分子分母，并纠正一种视觉等分与数值不一致的情况 | `quiz-engine`<br>`local-turn-tournament` | 以分数模型和等分反馈为核心，区别于 prime-detective 的因数搜索及一般计分游戏。 |
| **会解释的测验引擎**<br>`quiz-engine`<br>引导 · 9–12 岁 · 规划 | `word-chain`<br>`fraction-slicer` | 能处理轮流和错误状态；能设计规则反馈 | 题目数据模型；反馈规则；结果解释 | 可按主题载入题目并解释错误原因的测验工具 | 能新增一类题目和反馈，并用边界用例证明分数与解释一致 | `animation-workshop`<br>`local-turn-tournament` | 成果是可扩展题目模型和解释反馈，不是 word-chain 换一批问题或只显示总分。 |
| **交互动画分镜坊**<br>`animation-workshop`<br>自主设计 · 9–12 岁 · 规划 | `quiz-engine`<br>`web-game-showcase` | 能设计数据驱动反馈；能完成发布测试 | 时间轴；分镜状态；交互与动画同步 | 观众操作会改变分镜和动画节奏的互动作品 | 能用时间轴解释状态切换，并修复快速输入造成的不同步 | `web-game-festival` | 重点是时间轴与输入同步，区别于 color-rhythm-box 的音乐节奏和单纯 CSS 装饰动画。 |
| **本地轮流挑战赛**<br>`local-turn-tournament`<br>自主设计 · 9–12 岁 · 规划 | `quiz-engine`<br>`word-chain`<br>`fraction-slicer` | 能解释轮流状态；能设计题目或规则反馈 | 回合管理；本地多人规则；公平性与复赛 | 无需账号即可进行回合、计平和复赛的本地挑战游戏 | 能演示计平、退出和复赛边界，并说明规则如何避免先后手不公平 | `web-game-festival`<br>`community-invention` | 重点是不依赖账号的回合与公平规则，不复制 word-chain 的固定接龙玩法。 |
| **班级 Web 游戏节**<br>`web-game-festival`<br>独立创作/展示 · 10–12 岁 · 规划 | `animation-workshop`<br>`local-turn-tournament`<br>`web-game-showcase` | 能同步交互与动画；能管理回合；能测试发布体验 | 活动策划；多作品统一规范；观众反馈迭代 | 由儿童策划并包含原创玩法、规则和反馈报告的线上游戏节 | 能制定统一验收规则，并根据不同观众反馈修改作品或导航 | `community-web-festival`<br>`community-invention`<br>`young-maker-portfolio` | 需要新的策划与原创玩法整合，不是把主干游戏链接换成节日首页。 |

## 兴趣选修二：数据与 AI

单元 ID：`elective-data-ai`；项目数：6。

| 项目 / slug | 先修项目 | 先修能力 | 新增概念 | 作品成果 | 理解/掌握证据 | 后续可迁移项目 | distinctFrom |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **会犯错的颜色识别器**<br>`color-detector`<br>引导 · 9–12 岁 · 开放 PR 试点 | `weather-observer` | 能核对分类记录和图表 | 规则分类；错误集；测试通过不等于可靠 | 能显示分类错误并比较规则修改前后表现的颜色识别器 | 能构造反例并只根据错误集提出修改，同时说明仍存在哪些未知情况 | `habitat-data-cluster`<br>`model-card-lab` | 核心是误判与测试集证据，区别于 accessible-color-lab 的对比度和 ai-answer-inspector 的事实核对。 |
| **AI 答案质检员**<br>`ai-answer-inspector`<br>引导 · 9–12 岁 · 开放 PR 试点 | `personal-info-guard` | 能设计分类和边界测试 | 证据卡；事实错误与不确定；回答质量量规 | 用本地证据卡评价固定虚构回答并标注不确定性的质检工具 | 能为错误、证据不足和不确定回答分别设计测试并解释判断依据 | `model-card-lab`<br>`fairness-detective` | 评价固定回答的证据与不确定性，不调用真实 AI，也不重复 personal-info-guard 的隐私分类。 |
| **栖息地特征分类站**<br>`habitat-data-cluster`<br>引导 · 9–12 岁 · 规划 | `weather-observer`<br>`color-detector` | 能解释分类规则；能分析错误集 | 特征选择；训练/测试记录分离；分类边界 | 根据虚构环境特征分类栖息地并展示误判的工具 | 能说明特征选择理由，并用未见记录比较两种规则的泛化表现 | `model-card-lab`<br>`fairness-detective` | 核心是特征与留出测试，不是把 color-detector 的颜色值换成动植物名称。 |
| **模型说明卡实验室**<br>`model-card-lab`<br>自主设计 · 10–12 岁 · 规划 | `color-detector`<br>`ai-answer-inspector`<br>`habitat-data-cluster` | 能分析误判；能核对证据；能区分训练与测试 | 适用范围；评价指标；模型说明卡 | 展示用途、数据、指标、失败案例和禁用边界的模型说明卡 | 能根据失败案例修改适用范围，并解释单一准确率为何不足 | `ai-exhibition`<br>`city-data-atlas` | 成果是可审计的模型说明与边界，不重复 ai-answer-inspector 对单条回答的质检。 |
| **公平性侦探社**<br>`fairness-detective`<br>自主设计 · 10–12 岁 · 规划 | `habitat-data-cluster`<br>`personal-info-guard`<br>`ai-answer-inspector` | 能比较分类错误；能识别隐私风险；能使用评价量规 | 分组误差；代理特征；公平与隐私权衡 | 比较不同群体错误并提出去偏和隐私改进的侦探工具 | 能发现总体指标掩盖的分组问题，并说明改进可能带来的新风险 | `ai-exhibition` | 重点是分组误差与权衡，不是给 model-card-lab 增加一段抽象公平口号。 |
| **负责任 AI 评审展**<br>`ai-exhibition`<br>独立创作/展示 · 10–12 岁 · 规划 | `model-card-lab`<br>`fairness-detective` | 能说明模型边界；能评价公平与隐私 | 评审议程；利益相关者；证据驱动决策 | 由儿童主持、基于测试证据决定试用/修改/拒绝的 AI 评审展 | 能代表不同利益相关者质询，并依据证据作出带限制条件的决定 | `ai-ethics-exhibition`<br>`city-data-atlas`<br>`young-maker-portfolio` | 独立成果是评审决策与限制条件，不是把既有模型演示包装成真实智能系统。 |

## 兴趣选修三：艺术音乐与 3D

单元 ID：`elective-art-music-3d`；项目数：6。

| 项目 / slug | 先修项目 | 先修能力 | 新增概念 | 作品成果 | 理解/掌握证据 | 后续可迁移项目 | distinctFrom |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **指尖万花筒**<br>`fingertip-kaleidoscope`<br>引导 · 6–10 岁 · 开放 PR 试点 | `expression-studio`<br>`geometry-garden` | 能组合多通道反馈；能理解循环几何参数 | Canvas 绘制；旋转与对称；循环层次 | 由旋转循环和参数生成对称图案的万花筒 | 能预测循环与角度对对称结构的影响，并创作一种新对称规则 | `spatial-card`<br>`pixel-character`<br>`sound-scene-composer` | 重点是 Canvas 旋转对称，区别于 geometry-garden 的海龟坐标和 pixel-character 的离散网格。 |
| **颜色节奏盒**<br>`color-rhythm-box`<br>引导 · 6–10 岁 · 开放 PR 试点 | `expression-studio` | 能组合事件与多通道反馈 | 音高与时值；节奏序列；按键与停顿 | 用颜色和按键演奏并修改四拍节奏的声音作品 | 能用序列记谱解释节奏，并修改时值和停顿保持结构可辨认 | `sound-scene-composer` | 核心是音高、时值和节奏序列，不是 accessible-color-lab 的对比度或动画分镜。 |
| **网页立体贺卡**<br>`spatial-card`<br>引导 · 8–12 岁 · 开放 PR 试点 | `responsive-moon`<br>`fingertip-kaleidoscope` | 能处理网页输入输出；能理解旋转和图层 | CSS 3D；透视；双面图层 | 可翻转并调整视角和图层距离的立体贺卡 | 能解释正反面与透视关系，并修复翻转后的可读性和层级问题 | `pixel-character` | 以 CSS 透视和双面空间为核心，区别于 fingertip-kaleidoscope 的二维旋转生成。 |
| **像素角色设计师**<br>`pixel-character`<br>自主设计 · 6–10 岁 · 开放 PR 试点 | `fingertip-kaleidoscope`<br>`spatial-card` | 能使用对称规则；能解释视觉层级 | 离散网格；对称编辑；透明 PNG 导出 | 在 12×12 网格中设计并导出透明背景像素角色 | 能用网格状态说明角色结构，并验证对称修改和导出结果一致 | `immersive-art-gallery`<br>`story-art-gallery` | 以离散像素状态和导出为核心，不是 fingertip-kaleidoscope 改颜色或 spatial-card 换贴图。 |
| **声音场景作曲家**<br>`sound-scene-composer`<br>自主设计 · 8–12 岁 · 规划 | `fingertip-kaleidoscope`<br>`color-rhythm-box` | 能设计视觉对称；能修改节奏序列 | 多声部序列；声音与视觉事件映射；场景结构 | 将多声部节奏与生成视觉场景同步的原创声画作品 | 能说明声画映射规则，并修改一个声部而不破坏整体场景结构 | `immersive-art-gallery`<br>`living-art-greenhouse` | 必须形成多声部与视觉事件的新映射，不是给 color-rhythm-box 加背景图。 |
| **沉浸声画美术馆**<br>`immersive-art-gallery`<br>独立创作/展示 · 9–12 岁 · 规划 | `pixel-character`<br>`sound-scene-composer` | 能设计并导出像素作品；能组织声画场景 | 观展路径；作品系列；无障碍声画替代 | 包含原创系列、观展路径和文字/声音替代说明的声画美术馆 | 能解释系列作品的共同规则，并根据观众测试改进路径和替代体验 | `story-art-gallery`<br>`living-art-greenhouse`<br>`young-maker-portfolio` | 需要原创系列和观展设计，不能仅陈列 pixel-character 与 sound-scene-composer 的参考实现。 |

## 兴趣选修四：科学硬件与机器人

单元 ID：`elective-science-hardware`；项目数：6。

| 项目 / slug | 先修项目 | 先修能力 | 新增概念 | 作品成果 | 理解/掌握证据 | 后续可迁移项目 | distinctFrom |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **月球重力跳一跳**<br>`moon-gravity-jump`<br>引导 · 8–12 岁 · 开放 PR 试点 | `star-rescue`<br>`sorting-animator` | 能理解坐标和碰撞；能逐步观察规则执行 | 重力参数；简化运动公式；轨迹对照 | 比较起跳速度、重力、高度和空中时间的模拟实验 | 能预测参数变化趋势，并指出简化模型与真实跳跃的差别 | `robot-discovery-museum` | 重点是科学变量与模型边界，区别于 star-rescue 的游戏碰撞和 seed-growth-lab 的生长记录。 |
| **种子生长实验室**<br>`seed-growth-lab`<br>引导 · 8–12 岁 · 开放 PR 试点 | `weather-observer` | 能记录数据并解释图表 | 水分/光照变量；简化生长模型；实验记录 | 可比较水分、光照和生长曲线的模拟实验室 | 能设计有对照的参数实验，并区分模型预测与真实种植证据 | `school-science-fair`<br>`living-art-greenhouse` | 核心是变量对照和生长模型，不是 weather-observer 换一组植物数据。 |
| **按键投票器**<br>`button-vote`<br>引导 · 7–10 岁 · 开放 PR 试点 | `magic-name-generator` | 能理解输入、变量和输出 | 虚拟硬件输入；计数状态；清零与新会话 | 用两个虚拟按键计数并可清零重开的投票器 | 能解释每次输入对计数的影响，并处理重复投票和清零边界 | `led-morse`<br>`obstacle-car` | 以硬件式输入和计数会话为核心，区别于 led-morse 的输出时序和一般网页计分。 |
| **LED 摩尔斯信号灯**<br>`led-morse`<br>自主设计 · 8–12 岁 · 开放 PR 试点 | `button-vote`<br>`magic-name-generator` | 能处理输入与状态；能使用字符串和函数 | 硬件输出；长短时序；编码函数 | 把英文文本编码为虚拟 LED 长短闪光的信号灯 | 能手算一段编码并定位时序错误，再修改消息验证函数复用 | `robot-parcel`<br>`robot-discovery-museum` | 重点是输出编码和时序，不重复 button-vote 的输入计数或 color-rhythm-box 的音乐节奏。 |
| **自动避障小车**<br>`obstacle-car`<br>自主设计 · 8–12 岁 · 开放 PR 试点 | `button-vote`<br>`maze-pathfinder` | 能解释输入状态；能理解网格和搜索终止 | 模拟传感器；局部控制规则；循环直到停止 | 读取模拟传感并自主前进、换道或停止的避障小车 | 能根据传感器日志预测动作，并用新障碍图解释停止或失败原因 | `robot-parcel` | 使用局部传感和控制循环，区别于 maze-pathfinder 的全图搜索及 robot-parcel 的预设命令序列。 |
| **机器人送包裹**<br>`robot-parcel`<br>独立创作/展示 · 8–12 岁 · 开放 PR 试点 | `led-morse`<br>`obstacle-car` | 能解释时序和函数；能调试传感控制循环 | 命令序列；路线规划；交付任务验证 | 能编排命令、绕开路障并验证包裹送达的模拟机器人 | 能独立修复路线和顺序错误，并证明终点到达不等于任务成功 | `little-city-dispatcher`<br>`robot-discovery-museum` | 以命令序列和交付验证整合能力，不只是给 obstacle-car 增加包裹图片。 |

## 综合作品库：故事与 Web

单元 ID：`capstone-story-web`；项目数：3。

| 项目 / slug | 先修项目 | 先修能力 | 新增概念 | 作品成果 | 理解/掌握证据 | 后续可迁移项目 | distinctFrom |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **互动故事世界**<br>`interactive-story-world`<br>独立创作/展示 · 9–12 岁 · 规划 | `my-interactive-exhibition`<br>`web-game-showcase` | 能独立设计互动展览；能发布并测试原创游戏 | 跨场景世界状态；叙事与玩法耦合；完整观众动线 | 由观众选择推动故事和玩法共同变化的完整故事世界 | 能证明不同选择会改变世界状态，并让观众完成无作者干预的体验 | `young-maker-portfolio`<br>`open-creation` | 必须产生叙事与玩法的新耦合，不是并列展示 my-interactive-exhibition 和 web-game-showcase。 |
| **社区 Web 创作节**<br>`community-web-festival`<br>独立创作/展示 · 10–12 岁 · 规划 | `web-game-festival`<br>`web-game-showcase` | 能策划游戏节；能制定发布与可访问性规范 | 真实主题需求；参展规范；社区反馈 | 围绕社区主题征集、审查并展示原创 Web 作品的创作节 | 能执行公开量规处理参展作品，并根据社区反馈改进规则 | `community-invention`<br>`young-maker-portfolio` | 引入真实主题和参展审查，不是 web-game-festival 更换标题与背景。 |
| **故事声画艺术馆**<br>`story-art-gallery`<br>独立创作/展示 · 9–12 岁 · 规划 | `my-interactive-exhibition`<br>`immersive-art-gallery` | 能设计分支叙事；能策展原创声画系列 | 叙事化策展；声画与分支联动；观众选择记录 | 观众选择会改变声画展品顺序和故事解释的艺术馆 | 能说明选择如何改变策展意义，并为不同感官需求提供等效路径 | `living-art-greenhouse`<br>`young-maker-portfolio` | 要求叙事选择改变策展结构，不是把互动故事与画廊放在两个互不影响的页面。 |

## 综合作品库：数据与 AI

单元 ID：`capstone-data-ai`；项目数：3。

| 项目 / slug | 先修项目 | 先修能力 | 新增概念 | 作品成果 | 理解/掌握证据 | 后续可迁移项目 | distinctFrom |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **校园科学博览会**<br>`school-science-fair`<br>独立创作/展示 · 9–12 岁 · 开放 PR 试点 | `community-data-exhibition`<br>`seed-growth-lab` | 能答辩数据结论；能设计变量对照实验 | 多展位比较；实验/图表联查；科学讲解边界 | 可切换展位、对照图表并明确证据边界的科学展览 | 能交叉核对实验记录和图表，并在观众提问时区分事实、推断与未知 | `living-art-greenhouse`<br>`young-maker-portfolio` | 重点是多实验对照和科学答辩，区别于单一 water-observatory 仪表盘或 seed-growth-lab 模型。 |
| **AI 伦理听证展**<br>`ai-ethics-exhibition`<br>独立创作/展示 · 10–12 岁 · 规划 | `ai-exhibition`<br>`personal-info-guard` | 能主持证据评审；能识别隐私边界 | 多方听证；风险登记；带条件部署建议 | 包含证言、风险登记和带条件建议的虚构 AI 应用听证展 | 能让不同立场都提交证据，并随新风险出现修改结论和限制条件 | `city-data-atlas`<br>`young-maker-portfolio` | 综合成果是听证与风险决策，不是 ai-exhibition 增加抽象伦理标语。 |
| **城市数据 Atlas**<br>`city-data-atlas`<br>独立创作/展示 · 10–12 岁 · 规划 | `community-data-exhibition`<br>`ai-exhibition` | 能进行数据答辩；能评价模型边界 | 空间数据叙事；模型辅助比较；不确定性图层 | 结合地图、社区数据和模型局限说明的城市议题 Atlas | 能定位数据来源与不确定性，并证明模型结论不会掩盖反例区域 | `young-maker-portfolio`<br>`open-creation` | 必须加入空间证据和模型不确定性，不是 community-data-exhibition 换城市配色。 |

## 综合作品库：艺术与系统

单元 ID：`capstone-art-systems`；项目数：3。

| 项目 / slug | 先修项目 | 先修能力 | 新增概念 | 作品成果 | 理解/掌握证据 | 后续可迁移项目 | distinctFrom |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **小小城市调度员**<br>`little-city-dispatcher`<br>独立创作/展示 · 9–12 岁 · 开放 PR 试点 | `robot-parcel`<br>`water-observatory`<br>`maze-pathfinder` | 能验证机器人任务；能联查记录和阈值；能理解路线搜索 | 多目标调度；路线与需求状态；方案对照 | 协调虚构居民路线、上客规则和多轮状态的调度作品 | 能比较两种调度方案，并解释效率、等待和失败任务之间的取舍 | `robot-discovery-museum`<br>`young-maker-portfolio` | 新增多目标调度和方案比较，不是 robot-parcel 增加多名乘客或 little-city 主题换皮。 |
| **会生长的声画温室**<br>`living-art-greenhouse`<br>独立创作/展示 · 10–12 岁 · 规划 | `immersive-art-gallery`<br>`seed-growth-lab`<br>`water-observatory` | 能策展声画作品；能解释生长模型；能分析时间序列 | 数据驱动生成艺术；模型与展品反馈；长期观察叙事 | 由生长和用水数据驱动、可说明模型边界的声画温室 | 能追踪数据到声画变化的路径，并在异常数据下保持可解释和可访问 | `young-maker-portfolio`<br>`open-creation` | 要求真实数据规则驱动作品，不是给 immersive-art-gallery 加植物素材。 |
| **机器人发现博物馆**<br>`robot-discovery-museum`<br>独立创作/展示 · 10–12 岁 · 规划 | `robot-parcel`<br>`moon-gravity-jump`<br>`web-game-showcase` | 能验证机器人任务；能解释科学模型；能发布互动展览 | 可交互科学展项；机器人任务讲解；观众实验记录 | 让观众设计实验、理解机器人规则并记录发现的博物馆 | 能用观众记录评估展项是否促成理解，并修正误导性演示 | `young-maker-portfolio`<br>`open-creation` | 核心是观众实验和理解评价，不是 robot-parcel 与 moon-gravity-jump 的联合陈列。 |

## 综合作品库：作品集与发布

单元 ID：`capstone-portfolio`；项目数：3。

| 项目 / slug | 先修项目 | 先修能力 | 新增概念 | 作品成果 | 理解/掌握证据 | 后续可迁移项目 | distinctFrom |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **少年创作者作品集**<br>`young-maker-portfolio`<br>独立创作/展示 · 10–12 岁 · 规划 | `my-interactive-exhibition`<br>`python-toolkit`<br>`community-data-exhibition` | 能独立完成表达作品；能组织代码与测试；能答辩数据结论 | 作品选择；过程证据；反思与许可说明 | 展示代表作、迭代证据、反思和许可信息的个人作品集 | 能解释为何选择作品及如何改进，并让他人复现一个代表项目 | `open-maker-expo`<br>`open-creation` | 重点是选择、证据和反思，不是无筛选列出全部项目或重复计算代表项目。 |
| **社区问题发明展**<br>`community-invention`<br>独立创作/展示 · 10–12 岁 · 规划 | `web-game-festival`<br>`community-data-exhibition` | 能组织观众测试；能研究并答辩社区问题 | 问题访谈；原型测试；影响与限制评估 | 回应虚构社区需求、经过多轮原型测试的互动发明 | 能用访谈和测试证据说明设计变化，并明确作品不能解决的部分 | `young-maker-portfolio`<br>`open-creation` | 从问题证据出发形成新原型，不是 community-web-festival 的参展活动管理。 |
| **开放创作者发布会**<br>`open-maker-expo`<br>独立创作/展示 · 10–12 岁 · 规划 | `young-maker-portfolio` | 能策展代表作并说明过程、反思和许可 | 公开发布；观众问答；下一版路线图 | 包含现场演示、许可说明、问答记录和下一版计划的发布会 | 能独立演示和处理失败，依据问答确定有证据的下一版优先级 | `open-creation` | 发布的是儿童自选方向的代表作和新路线，不重复 young-maker-portfolio 的静态策展，也不要求刷完其余综合项目。 |

## 开放 PR 项目映射

映射快照日期：2027-01-01；共 36 个唯一 slug。所有条目仍是开放 PR 试点或短示例，已发布完成计数为 **0**；frontmatter 的 `published` 只描述对应分支，不能越过合并、独立审核与发布门槛。PR15 的交付改动不重复增加项目。

| PR | slug | 分支 frontmatter | 当前映射 | 试点/候选说明 |
| --- | --- | --- | --- | --- |
| #1、#3、#12 | `greeting-card` | `example`<br>#1/#3 example；#12 仅清单盘点 | 候选库：`候选库/渲染回归` | #1 和 #3 修改示例内容，#3 接入最小互动；#12 只生成清单，仍不是完整项目。<br>**仅短示例**：继续作为短渲染与最小互动回归示例，不转为完整项目，不计入 60。 |
| #2、#15 | `forest-letter` | `published` | 核心主干：`core-expression` | 主干引导试点；PR15 只改变交付方式，不新增项目或完成计数。 |
| #4、#15 | `magic-name-generator` | `published`<br>#4 draft → #15 published | 核心主干：`core-python` | Python 字符串/列表引导试点；#15 的分支 published 不等于本站合并发布，完成数仍为 0。 |
| #4、#15 | `number-explorer` | `published`<br>#4 draft → #15 published | 候选库：`候选库` | 现版三次随机猜数不直接占独立名额；#15 虽标 published，仍属开放 PR 候选，本站完成数为 0。<br>**需实质重做**：必须实质重做为“猜数策略与二分搜索实验室”：维护上下界区间，预测每次猜测后的新区间，比较线性、随机、二分策略的最多尝试次数，并用新范围解释终止条件；未完成重做则并成 Python 循环入门练习，不独立计数。 |
| #5 | `geometry-garden` | `published` | 核心主干：`core-python` | 循环几何引导试点；分支 published 不等于本站已发布。 |
| #5 | `night-constellations` | `published` | 候选库：`候选库` | 因 60 项名额限制继续候选，不否定其独立掌握点，也不因同属 turtle 强行合并。<br>**保留候选**：保留候选，无需强行合并或重做；函数参数、二维坐标列表及固定/取消随机种子的可重复性与 geometry-garden 的循环角度、尺寸和间距证据不同。未来只可在更合适名额替换时入图，并补 geometry-garden → 本项目的迁移关卡，不得成为第 61 项。 |
| #6 | `mood-radio` | `published` | 核心主干：`core-expression` | 状态与条件引导试点，未合并前不计完成。 |
| #6 | `responsive-moon` | `published` | 核心主干：`core-web-games` | 按实际成果映射为表单输入与回应，不因 slug 误写成响应式布局。 |
| #7 | `color-rhythm-box` | `published` | 兴趣选修：`elective-art-music-3d` | 音高、时值与节奏序列选修试点。 |
| #7 | `fingertip-kaleidoscope` | `published` | 兴趣选修：`elective-art-music-3d` | Canvas 旋转对称选修试点。 |
| #8 | `color-detector` | `published` | 兴趣选修：`elective-data-ai` | 分类误判和测试证据选修试点。 |
| #8 | `weather-observer` | `published` | 核心主干：`core-data` | 分类记录与柱状图主干试点。 |
| #10 | `pixel-character` | `published` | 兴趣选修：`elective-art-music-3d` | 离散网格、对称编辑与导出选修试点。 |
| #10 | `spatial-card` | `published` | 兴趣选修：`elective-art-music-3d` | CSS 3D 透视与双面图层选修试点。 |
| #11 | `rainbow-rain` | `published` | 候选库：`star-rescue 进阶挑战` | 不是独立项目，不占用或新增 60 项名额；现版换标题、颜色、速度和目标不构成独立成果。<br>**并入进阶挑战**：并入 star-rescue 的进阶碰撞挑战：对照离散同格碰撞与连续高度且水平距离碰撞，预测接住/落空，设计边界用例并解释两个条件为何必须同时成立；只有未来加入连续多运动体状态等真正新核心机制时才重新按独立项目评审。 |
| #11 | `star-rescue` | `published` | 核心主干：`core-web-games` | 键盘移动、坐标和碰撞主干试点。 |
| #13 | `button-vote` | `published` | 兴趣选修：`elective-science-hardware` | 硬件式输入、计数和清零选修试点。 |
| #13 | `led-morse` | `published` | 兴趣选修：`elective-science-hardware` | 输出编码、长短时序和函数选修试点。 |
| #14 | `fraction-slicer` | `published` | 兴趣选修：`elective-games-web` | 分数状态与等分反馈选修试点。 |
| #14 | `prime-detective` | `published` | 核心主干：`core-python` | 因数循环和边界测试主干试点。 |
| #16 | `moon-gravity-jump` | `published` | 兴趣选修：`elective-science-hardware` | 重力变量与模型边界选修试点。 |
| #16 | `seed-growth-lab` | `published` | 兴趣选修：`elective-science-hardware` | 生长变量对照与实验记录选修试点。 |
| #17 | `obstacle-car` | `published` | 兴趣选修：`elective-science-hardware` | 局部传感与控制循环选修试点。 |
| #17 | `robot-parcel` | `published` | 兴趣选修：`elective-science-hardware` | 命令序列与交付验证方向独立创作试点。 |
| #18 | `ai-answer-inspector` | `published` | 兴趣选修：`elective-data-ai` | 证据核对与不确定性选修试点，不接真实 AI。 |
| #18 | `personal-info-guard` | `published` | 核心主干：`core-data` | 隐私分类、默认拒绝与边界测试主干试点。 |
| #19 | `accessible-color-lab` | `published` | 核心主干：`core-web-games` | 语义、对比度和控件状态主干试点。 |
| #19 | `campus-event-home` | `published` | 核心主干：`core-web-games` | 信息架构与响应式页面自主设计试点。 |
| #20 | `low-carbon-travel` | `published` | 核心主干：`core-data` | 单位、权重和方案比较主干试点。 |
| #20 | `water-observatory` | `published` | 核心主干：`core-data` | 时间序列、阈值和图表联查自主设计试点。 |
| #21 | `maze-pathfinder` | `published` | 核心主干：`core-python` | 网格队列搜索与终止条件自主设计试点。 |
| #21 | `sorting-animator` | `published` | 核心主干：`core-python` | 比较交换和算法可视化自主设计试点。 |
| #22 | `rhyme-lab` | `published` | 核心主干：`core-expression` | 中文句尾规则与原创词表主干试点。 |
| #22 | `word-chain` | `published` | 兴趣选修：`elective-games-web` | 轮流状态、重复检测和结束规则选修试点。 |
| #23 | `little-city-dispatcher` | `published` | 综合作品：`capstone-art-systems` | 多目标调度综合试点，未合并前不计综合完成数。 |
| #23 | `school-science-fair` | `published` | 综合作品：`capstone-data-ai` | 多实验对照与科学讲解综合试点，未合并前不计综合完成数。 |

## 路径完整性校验

运行 `node scripts/research/check-project-growth-graph.mjs`。校验包括目标数量、每单元 3-2-1、字段完整、slug 唯一、先修与迁移目标存在、无循环、无孤立核心项目、入口可达、开放 PR 映射与分支状态、候选教育处置、跨方向先修，以及完成计数为 0。
