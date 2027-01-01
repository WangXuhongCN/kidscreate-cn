import { readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const dataPath = resolve(root, "docs/roadmap/project-growth-graph.json");
const markdownPath = resolve(root, "docs/roadmap/project-growth-graph.md");
const roadmapPath = resolve(root, "docs/roadmap/content-scale-plan.md");
const writeMarkdown = process.argv.length === 3 && process.argv[2] === "--write";
if (process.argv.length > 2 && !writeMarkdown) {
  throw new Error("用法：node scripts/research/check-project-growth-graph.mjs [--write]");
}

const graph = JSON.parse(await readFile(dataPath, "utf8"));
const roadmap = await readFile(roadmapPath, "utf8");
const errors = [];
const projects = Array.isArray(graph.projects) ? graph.projects : [];
const units = Array.isArray(graph.units) ? graph.units : [];
const mappings = Array.isArray(graph.openPrProjects) ? graph.openPrProjects : [];
const projectBySlug = new Map();
const unitById = new Map();
const mappingBySlug = new Map();
const terminalSlug = graph.terminalNode?.slug;

function check(condition, message) {
  if (!condition) errors.push(message);
}

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function isNonEmptyArray(value) {
  return Array.isArray(value) && value.length > 0 && value.every(isNonEmptyString);
}

function countBy(values) {
  const counts = new Map();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return counts;
}

function countText(counts) {
  return [...counts.entries()].map(([key, value]) => `${key}=${value}`).join("，");
}

check(graph.target?.total === 60, "当前总目标必须为 60");
check(graph.target?.core === 24, "核心主干目标必须为 24");
check(graph.target?.elective === 24, "兴趣选修目标必须为 24");
check(graph.target?.capstone === 12, "综合作品目标必须为 12");
check(graph.openPrSnapshot?.publishedCompleteCount === 0, "开放 PR 的已发布完成计数必须为 0");
check(isNonEmptyString(terminalSlug), "必须声明开放再创作终点");

for (const unit of units) {
  check(isNonEmptyString(unit.id) && !unitById.has(unit.id), `单元 ID 缺失或重复：${unit.id}`);
  check(["core", "elective", "capstone"].includes(unit.track), `单元 ${unit.id} 的 track 无效`);
  check(isNonEmptyString(unit.title), `单元 ${unit.id} 缺少标题`);
  unitById.set(unit.id, unit);
}

for (const project of projects) {
  const slug = project.slug;
  check(isNonEmptyString(slug) && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug), `slug 无效：${slug}`);
  check(!projectBySlug.has(slug), `项目 slug 重复：${slug}`);
  projectBySlug.set(slug, project);
  for (const field of ["title", "track", "unit", "pattern", "age", "lifecycle", "outcome", "distinctFrom"]) {
    check(isNonEmptyString(project[field]), `项目 ${slug} 缺少 ${field}`);
  }
  check(["core", "elective", "capstone"].includes(project.track), `项目 ${slug} 的 track 无效`);
  check(["guided", "design", "independent"].includes(project.pattern), `项目 ${slug} 的 pattern 无效`);
  check(["planned", "open-pr-pilot"].includes(project.lifecycle), `项目 ${slug} 不得标记为已发布`);
  for (const field of ["prerequisiteSkills", "newConcepts", "masteryEvidence", "transferTo"]) {
    check(isNonEmptyArray(project[field]), `项目 ${slug} 的 ${field} 必须是非空字符串数组`);
  }
  check(Array.isArray(project.prerequisiteProjects), `项目 ${slug} 缺少 prerequisiteProjects`);
  check(new Set(project.prerequisiteProjects).size === project.prerequisiteProjects.length, `项目 ${slug} 的先修项目重复`);
  check(new Set(project.transferTo).size === project.transferTo.length, `项目 ${slug} 的迁移项目重复`);
  check(!project.prerequisiteProjects.includes(slug), `项目 ${slug} 不能以自身为先修`);
  check(!project.transferTo.includes(slug), `项目 ${slug} 不能迁移到自身`);
  const unit = unitById.get(project.unit);
  check(Boolean(unit), `项目 ${slug} 引用了不存在的单元 ${project.unit}`);
  if (unit) check(unit.track === project.track, `项目 ${slug} 与单元 ${project.unit} 的 track 不一致`);
}

check(projects.length === graph.target.total, `项目总数为 ${projects.length}，不是 60`);
const trackCounts = countBy(projects.map((project) => project.track));
for (const track of ["core", "elective", "capstone"]) {
  check(trackCounts.get(track) === graph.target[track], `${track} 数量为 ${trackCounts.get(track) ?? 0}，目标为 ${graph.target[track]}`);
}

for (const unit of units) {
  const members = projects.filter((project) => project.unit === unit.id);
  if (unit.track === "core" || unit.track === "elective") {
    check(members.length === 6, `六项目单元 ${unit.id} 实际为 ${members.length} 项`);
    const patterns = countBy(members.map((project) => project.pattern));
    check(patterns.get("guided") === 3, `单元 ${unit.id} 必须有 3 个引导项目`);
    check(patterns.get("design") === 2, `单元 ${unit.id} 必须有 2 个自主设计项目`);
    check(patterns.get("independent") === 1, `单元 ${unit.id} 必须有 1 个独立创作/展示项目`);
  } else {
    check(members.length === 3, `综合分组 ${unit.id} 实际为 ${members.length} 项，应为 3`);
  }
}

const outgoing = new Map(projects.map((project) => [project.slug, new Set()]));
const incoming = new Map(projects.map((project) => [project.slug, new Set()]));
for (const project of projects) {
  for (const prerequisite of project.prerequisiteProjects) {
    check(projectBySlug.has(prerequisite), `项目 ${project.slug} 的先修不存在：${prerequisite}`);
    if (projectBySlug.has(prerequisite)) {
      outgoing.get(prerequisite).add(project.slug);
      incoming.get(project.slug).add(prerequisite);
    }
  }
  for (const target of project.transferTo) {
    check(projectBySlug.has(target) || target === terminalSlug, `项目 ${project.slug} 的迁移目标不存在：${target}`);
    if (projectBySlug.has(target)) {
      outgoing.get(project.slug).add(target);
      incoming.get(target).add(project.slug);
    }
  }
}

const visitState = new Map();
function visit(slug) {
  if (visitState.get(slug) === "visiting") {
    errors.push(`成长图存在循环，经过 ${slug}`);
    return;
  }
  if (visitState.get(slug) === "visited") return;
  visitState.set(slug, "visiting");
  for (const target of outgoing.get(slug) ?? []) visit(target);
  visitState.set(slug, "visited");
}
for (const project of projects) visit(project.slug);

for (const project of projects.filter((item) => item.track === "core")) {
  const degree = (outgoing.get(project.slug)?.size ?? 0) + (incoming.get(project.slug)?.size ?? 0);
  check(degree > 0, `核心项目 ${project.slug} 是孤立节点`);
  check(project.transferTo.some((target) => projectBySlug.has(target)), `核心项目 ${project.slug} 缺少后续项目迁移`);
}

const coreProjects = projects.filter((project) => project.track === "core");
const coreSlugs = new Set(coreProjects.map((project) => project.slug));
const coreReachable = new Set();
function markCoreReachable(slug) {
  if (coreReachable.has(slug)) return;
  coreReachable.add(slug);
  for (const target of outgoing.get(slug) ?? []) {
    if (coreSlugs.has(target)) markCoreReachable(target);
  }
  for (const source of incoming.get(slug) ?? []) {
    if (coreSlugs.has(source)) markCoreReachable(source);
  }
}
if (coreProjects[0]) markCoreReachable(coreProjects[0].slug);
for (const project of coreProjects) {
  check(coreReachable.has(project.slug), `核心项目 ${project.slug} 与核心主干能力图断开`);
}

const roots = projects.filter((project) => project.prerequisiteProjects.length === 0).map((project) => project.slug);
check(roots.length > 0, "成长图至少需要一个无项目先修的入口");
const reachable = new Set();
function markReachable(slug) {
  if (reachable.has(slug)) return;
  reachable.add(slug);
  for (const target of outgoing.get(slug) ?? []) markReachable(target);
}
for (const rootSlug of roots) markReachable(rootSlug);
for (const project of projects) {
  check(reachable.has(project.slug), `项目 ${project.slug} 无法从任何入口到达`);
}

for (const mapping of mappings) {
  check(isNonEmptyString(mapping.slug) && !mappingBySlug.has(mapping.slug), `开放 PR 映射 slug 缺失或重复：${mapping.slug}`);
  mappingBySlug.set(mapping.slug, mapping);
  check(Array.isArray(mapping.prs) && mapping.prs.length > 0 && mapping.prs.every((pr) => Number.isInteger(pr) && pr > 0), `开放 PR ${mapping.slug} 缺少有效 PR 号`);
  check(["example", "draft", "published"].includes(mapping.frontmatterStatus), `开放 PR ${mapping.slug} 的 frontmatter 状态无效`);
  check(mapping.statusHistory === undefined || isNonEmptyString(mapping.statusHistory), `开放 PR ${mapping.slug} 的分支状态说明无效`);
  check(["core", "elective", "capstone", "candidate"].includes(mapping.placement), `开放 PR ${mapping.slug} 的映射类别无效`);
  check(isNonEmptyString(mapping.note), `开放 PR ${mapping.slug} 缺少映射说明`);
  const project = projectBySlug.get(mapping.slug);
  if (mapping.placement === "candidate") {
    check(!project, `候选项目 ${mapping.slug} 不得同时占用 60 项名额`);
    check(["example-only", "rework-required", "candidate-retained", "merge-as-challenge"].includes(mapping.disposition), `候选项目 ${mapping.slug} 缺少明确教育处置`);
    check(isNonEmptyString(mapping.candidatePlan), `候选项目 ${mapping.slug} 缺少具体处置计划`);
  } else {
    check(Boolean(project), `开放 PR ${mapping.slug} 映射到不存在的图内项目`);
    if (project) {
      check(project.track === mapping.placement, `开放 PR ${mapping.slug} 的映射 track 不一致`);
      check(project.unit === mapping.target, `开放 PR ${mapping.slug} 的映射单元不一致`);
      check(project.lifecycle === "open-pr-pilot", `开放 PR ${mapping.slug} 必须标记为试点`);
    }
  }
  if (mapping.mergedInto !== undefined) {
    check(mapping.placement === "candidate" && mapping.disposition === "merge-as-challenge", `项目 ${mapping.slug} 的合并挑战处置不一致`);
    check(projectBySlug.has(mapping.mergedInto), `项目 ${mapping.slug} 合并入不存在的项目 ${mapping.mergedInto}`);
  }
}
check(mappings.length === graph.openPrSnapshot?.uniqueProjects, `开放 PR 映射为 ${mappings.length} 项，快照声明为 ${graph.openPrSnapshot?.uniqueProjects} 项`);
for (const project of projects) {
  const mapping = mappingBySlug.get(project.slug);
  if (project.lifecycle === "open-pr-pilot") {
    check(mapping && mapping.placement !== "candidate", `图内试点 ${project.slug} 缺少开放 PR 映射`);
  } else {
    check(!mapping, `规划项目 ${project.slug} 不应出现在开放 PR 映射中`);
  }
}

const greetingMapping = mappingBySlug.get("greeting-card");
check(JSON.stringify(greetingMapping?.prs) === JSON.stringify([1, 3, 12]), "greeting-card 必须关联内容 PR #1/#3 和清单 PR #12");
for (const slug of ["magic-name-generator", "number-explorer"]) {
  const mapping = mappingBySlug.get(slug);
  check(mapping?.frontmatterStatus === "published", `${slug} 必须反映 PR15 的 published 状态`);
  check(mapping?.statusHistory === "#4 draft → #15 published", `${slug} 必须保留 #4 draft → #15 published 的分支状态说明`);
  check(graph.openPrSnapshot?.publishedCompleteCount === 0, `${slug} 的分支 published 不得增加本站完成数`);
}
const expectedDispositions = {
  "greeting-card": "example-only",
  "number-explorer": "rework-required",
  "night-constellations": "candidate-retained",
  "rainbow-rain": "merge-as-challenge",
};
for (const [slug, disposition] of Object.entries(expectedDispositions)) {
  check(mappingBySlug.get(slug)?.disposition === disposition, `候选项目 ${slug} 的教育处置应为 ${disposition}`);
}
check(mappingBySlug.get("rainbow-rain")?.mergedInto === "star-rescue", "rainbow-rain 必须并入 star-rescue 进阶挑战");
check(projectBySlug.get("star-rescue")?.distinctFrom.includes("进阶挑战"), "star-rescue 必须说明 rainbow-rain 的进阶挑战关系");
for (const slug of ["school-science-fair", "living-art-greenhouse"]) {
  check(projectBySlug.get(slug)?.prerequisiteProjects.includes("seed-growth-lab"), `${slug} 必须保留 seed-growth-lab 跨方向先修`);
}
check(roadmap.includes("单方向默认综合选项为 `city-data-atlas`"), "数据旅程必须以 city-data-atlas 为单方向默认综合选项");
check(roadmap.includes("`school-science-fair` 是跨方向扩展选项") && roadmap.includes("仅完成 24 主干 + 数据与 AI 六选修并不能直接到达它"), "数据旅程必须说明 school-science-fair 的 seed-growth-lab 跨方向补修");
check(roadmap.includes("单方向默认综合选项为 `story-art-gallery`"), "艺术旅程必须以 story-art-gallery 为单方向默认综合选项");
check(roadmap.includes("`living-art-greenhouse` 是跨方向扩展选项") && roadmap.includes("仅完成 24 主干 + 艺术音乐与 3D 六选修不能直接到达"), "艺术旅程必须说明 living-art-greenhouse 的 seed-growth-lab 跨方向补修");
const numberPlan = mappingBySlug.get("number-explorer")?.candidatePlan ?? "";
for (const concept of ["上下界", "线性", "随机", "二分", "终止条件"]) {
  check(numberPlan.includes(concept), `number-explorer 的二分策略重做计划缺少 ${concept}`);
}
const rainbowPlan = mappingBySlug.get("rainbow-rain")?.candidatePlan ?? "";
for (const concept of ["连续高度", "水平距离", "边界用例", "两个条件"]) {
  check(rainbowPlan.includes(concept), `rainbow-rain 的进阶碰撞挑战缺少 ${concept}`);
}
check(mappingBySlug.get("night-constellations")?.candidatePlan.includes("不得成为第 61 项"), "night-constellations 必须保留候选且不得扩成第 61 项");

function escapeCell(value) {
  return String(value).replaceAll("|", "\\|").replaceAll("\n", " ");
}

function listCell(values) {
  return values.length > 0 ? values.map((value) => `\`${escapeCell(value)}\``).join("<br>") : "无（入口项目）";
}

const patternLabels = { guided: "引导", design: "自主设计", independent: "独立创作/展示" };
const lifecycleLabels = { planned: "规划", "open-pr-pilot": "开放 PR 试点" };
const placementLabels = { core: "核心主干", elective: "兴趣选修", capstone: "综合作品", candidate: "候选库" };
const dispositionLabels = {
  "example-only": "仅短示例",
  "rework-required": "需实质重做",
  "candidate-retained": "保留候选",
  "merge-as-challenge": "并入进阶挑战",
};

function renderMarkdown() {
  const lines = [
    "# 60 个精品项目成长图",
    "",
    "本文件由 `node scripts/research/check-project-growth-graph.mjs --write` 从 `project-growth-graph.json` 生成；修改关系时请编辑 JSON 并重新校验。",
    "",
    "> 当前验收目标为 60 个精品项目及项目级掌握关系。双倍/620 已被所有者于 2027-01-01 的决策取代；官方 289 基线仅保留为历史研究。",
    "",
    "## 阅读规则",
    "",
    "- 结构为 24 个核心主干、24 个兴趣选修、12 个综合作品。60 不是孩子全部刷完的数量；典型路径为 24 主干 + 一个方向 6 选修 + 1–2 综合。",
    "- 每个核心/选修六项目单元均为 3 个引导 + 2 个自主设计 + 1 个独立创作/展示。箭头表示能力可迁移关系，不是强制长队。",
    "- `open-pr-pilot` 只表示开放 PR 中已有试点；`planned` 表示规划。两者都不是已发布完成项目，当前完成计数为 0。",
    `- \`${terminalSlug}\` 是“${graph.terminalNode.label}”，允许作为迁移终点但不计入 60。`,
    "",
    "| 类别 | 数量 | 验收重点 |",
    "| --- | ---: | --- |",
    "| 核心主干 | 24 | 四个六项目单元，覆盖长期必备能力 |",
    "| 兴趣选修 | 24 | 四个六项目方向，典型路径只选一个方向 |",
    "| 综合作品库 | 12 | 选择 1–2 个完成跨单元整合与展示 |",
    "",
  ];

  for (const unit of [...units].sort((left, right) => left.order - right.order)) {
    const members = projects.filter((project) => project.unit === unit.id);
    lines.push(
      `## ${unit.title}`,
      "",
      `单元 ID：\`${unit.id}\`；项目数：${members.length}。`,
      "",
      "| 项目 / slug | 先修项目 | 先修能力 | 新增概念 | 作品成果 | 理解/掌握证据 | 后续可迁移项目 | distinctFrom |",
      "| --- | --- | --- | --- | --- | --- | --- | --- |",
    );
    for (const project of members) {
      lines.push(`| **${escapeCell(project.title)}**<br>\`${project.slug}\`<br>${patternLabels[project.pattern]} · ${project.age} 岁 · ${lifecycleLabels[project.lifecycle]} | ${listCell(project.prerequisiteProjects)} | ${escapeCell(project.prerequisiteSkills.join("；"))} | ${escapeCell(project.newConcepts.join("；"))} | ${escapeCell(project.outcome)} | ${escapeCell(project.masteryEvidence.join("；"))} | ${listCell(project.transferTo)} | ${escapeCell(project.distinctFrom)} |`);
    }
    lines.push("");
  }

  lines.push(
    "## 开放 PR 项目映射",
    "",
    `映射快照日期：${graph.openPrSnapshot.date}；共 ${mappings.length} 个唯一 slug。所有条目仍是开放 PR 试点或短示例，已发布完成计数为 **0**；frontmatter 的 \`published\` 只描述对应分支，不能越过合并、独立审核与发布门槛。PR15 的交付改动不重复增加项目。`,
    "",
    "| PR | slug | 分支 frontmatter | 当前映射 | 试点/候选说明 |",
    "| --- | --- | --- | --- | --- |",
  );
  for (const mapping of mappings) {
    const prs = mapping.prs.map((pr) => `#${pr}`).join("、");
    const status = `\`${mapping.frontmatterStatus}\`${mapping.statusHistory ? `<br>${escapeCell(mapping.statusHistory)}` : ""}`;
    const disposition = mapping.candidatePlan ? `<br>**${dispositionLabels[mapping.disposition]}**：${escapeCell(mapping.candidatePlan)}` : "";
    lines.push(`| ${prs} | \`${mapping.slug}\` | ${status} | ${placementLabels[mapping.placement]}：\`${mapping.target}\` | ${escapeCell(mapping.note)}${disposition} |`);
  }
  lines.push(
    "",
    "## 路径完整性校验",
    "",
    "运行 `node scripts/research/check-project-growth-graph.mjs`。校验包括目标数量、每单元 3-2-1、字段完整、slug 唯一、先修与迁移目标存在、无循环、无孤立核心项目、入口可达、开放 PR 映射与分支状态、候选教育处置、跨方向先修，以及完成计数为 0。",
    "",
  );
  return `${lines.join("\n").replace(/\n+$/, "")}\n`;
}

if (errors.length > 0) {
  console.error(`成长图校验失败：\n- ${errors.join("\n- ")}`);
  process.exitCode = 1;
} else {
  const markdown = renderMarkdown();
  if (writeMarkdown) {
    await writeFile(markdownPath, markdown);
  } else {
    const actual = await readFile(markdownPath, "utf8").catch(() => null);
    check(actual === markdown, "成长图 Markdown 与 JSON 不一致；请运行带 --write 的生成命令");
  }
  if (errors.length > 0) {
    console.error(`成长图校验失败：\n- ${errors.join("\n- ")}`);
    process.exitCode = 1;
  } else {
    const edgeCount = [...outgoing.values()].reduce((sum, targets) => sum + targets.size, 0);
    console.log(JSON.stringify({
      total: projects.length,
      tracks: Object.fromEntries(trackCounts),
      coreUnits: units.filter((unit) => unit.track === "core").length,
      electiveUnits: units.filter((unit) => unit.track === "elective").length,
      capstones: trackCounts.get("capstone"),
      edges: edgeCount,
      connectedCoreProjects: coreReachable.size,
      roots,
      openPrMappings: mappings.length,
      candidateProjects: mappings.filter((mapping) => mapping.placement === "candidate").length,
      candidateDispositions: Object.fromEntries(mappings.filter((mapping) => mapping.placement === "candidate").map((mapping) => [mapping.slug, mapping.disposition])),
      pr15PublishedMappings: ["magic-name-generator", "number-explorer"],
      crossDirectionJourneysChecked: 2,
      publishedCompleteCount: graph.openPrSnapshot.publishedCompleteCount,
      markdown: writeMarkdown ? "written" : "up-to-date",
    }, null, 2));
  }
}
