import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

const directoryUrl = "https://projects.raspberrypi.org/en/projects";
const apiUrl = "https://learning-admin.raspberrypi.org/api/v2/projects?locale=en";

function countBy(values) {
  const counts = new Map();
  for (const value of values) {
    const key = value ?? "uncategorized";
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return Object.fromEntries(
    [...counts.entries()].sort(([left], [right]) => left.localeCompare(right)),
  );
}

function parseOutputArgument(args) {
  if (args.length === 0) return null;
  if (args.length === 2 && args[0] === "--output") return resolve(args[1]);
  throw new Error("用法：node scripts/research/raspberry-pi-catalog.mjs [--output <快照路径>]");
}

const outputPath = parseOutputArgument(process.argv.slice(2));
const retrievedAt = new Date().toISOString();
const response = await fetch(apiUrl, {
  headers: { Accept: "application/vnd.api+json" },
});

if (!response.ok) {
  throw new Error(`官方目录请求失败：HTTP ${response.status}`);
}

const responseText = await response.text();
const payload = JSON.parse(responseText);
if (!Array.isArray(payload.projects)) {
  throw new Error("官方目录响应缺少 projects 数组");
}

const seenSlugs = new Set();
const seenIds = new Set();
const projects = payload.projects.map((project) => {
  const slug = project.repositoryName;
  const locale = project.revision?.content?.locale;
  if (typeof slug !== "string" || slug.length === 0) {
    throw new Error(`项目 ${project.id} 缺少 repositoryName`);
  }
  if (seenSlugs.has(slug)) throw new Error(`发现重复 slug：${slug}`);
  if (seenIds.has(project.id)) throw new Error(`发现重复项目 ID：${project.id}`);
  if (locale !== "en") throw new Error(`项目 ${slug} 返回了非英文内容：${locale}`);
  seenSlugs.add(slug);
  seenIds.add(project.id);

  return {
    projectId: project.id,
    slug,
    url: `${directoryUrl}/${encodeURIComponent(slug)}`,
    primaryTechnology: project.primaryTechnology ?? null,
    difficultyLevel: project.difficultyLevel ?? null,
    stepCount: project.revision.content.stepCount ?? null,
    technologyLabels: project.technologyLabels ?? [],
    interestLabels: project.interestLabels ?? [],
    hardwareLabels: project.hardwareLabels ?? [],
    directToEditor: project.directToEditor,
    importedAt: project.revision.importedAt,
    gitCommit: project.revision.gitCommit,
  };
}).sort((left, right) => left.slug.localeCompare(right.slug));

const titleGroups = new Map();
for (const project of payload.projects) {
  const title = project.revision.content.title.trim().toLowerCase();
  const slugs = titleGroups.get(title) ?? [];
  slugs.push(project.repositoryName);
  titleGroups.set(title, slugs);
}
const sameTitleSlugGroups = [...titleGroups.values()]
  .filter((slugs) => slugs.length > 1)
  .map((slugs) => slugs.sort())
  .sort((left, right) => left[0].localeCompare(right[0]));

const snapshot = {
  schemaVersion: 2,
  directoryUrl,
  apiUrl,
  retrievedAt,
  sourceDate: response.headers.get("date"),
  responseSha256: createHash("sha256").update(responseText).digest("hex"),
  decision: {
    status: "historical-baseline-only",
    supersededAt: "2027-01-01",
    supersededTargets: [578, 620],
    currentAcceptanceTarget: 60,
    currentPlan: "docs/roadmap/content-scale-plan.md",
  },
  enumeration: {
    locale: "en",
    deduplication: "repositoryName（slug）与项目 ID 均必须唯一",
    included: "仅官方 projects API 返回的英文项目目录记录",
    excluded: "pathway、步骤/打印/完成/编辑器子页、其他语言副本、作者/检索/账户页及目录外页面",
    semanticDeduplication: "不按标题合并；同标题的不同 slug 保留并单独披露",
  },
  baseline: {
    uniqueProjectSlugs: projects.length,
  },
  primaryTechnologyDistribution: countBy(
    projects.map((project) => project.primaryTechnology),
  ),
  interestLabelDistribution: countBy(
    projects.flatMap((project) => project.interestLabels),
  ),
  projectsWithoutInterestLabels: projects.filter(
    (project) => project.interestLabels.length === 0,
  ).length,
  sameTitleSlugGroups,
  projects,
};

if (outputPath) {
  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, `${JSON.stringify(snapshot, null, 2)}\n`);
}

console.log(JSON.stringify({
  retrievedAt: snapshot.retrievedAt,
  sourceDate: snapshot.sourceDate,
  responseSha256: snapshot.responseSha256,
  decision: snapshot.decision,
  baseline: snapshot.baseline,
  primaryTechnologyDistribution: snapshot.primaryTechnologyDistribution,
  sameTitleSlugGroups: snapshot.sameTitleSlugGroups,
  outputPath,
}, null, 2));
