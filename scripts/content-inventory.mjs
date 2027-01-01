import { existsSync, readdirSync, statSync } from "node:fs";
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";

const statuses = ["example", "draft", "published"];
const difficulties = ["入门", "进阶", "挑战"];
const inventoryJsonPath = "content/inventory.json";
const inventoryMarkdownPath = "content/inventory.md";
const legacyPr0Example = {
  path: "src/content/projects/greeting-card.mdx",
  status: "example",
  sourceId: "original-pr0-greeting-card",
};
const scaffoldPlaceholders = new Set([
  "待补充项目摘要。",
  "待补充一个可观察的学习目标",
  "待补充所需工具",
  "待细化",
]);

export class ContentToolError extends Error {
  constructor(messages) {
    super(messages.join("\n"));
    this.messages = messages;
  }
}

function toPosix(value) {
  return value.split(path.sep).join("/");
}

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isNonemptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function isSafeRelativePath(value) {
  return isNonemptyString(value)
    && !value.includes("\\")
    && !path.posix.isAbsolute(value)
    && !value.split("/").some((part) => part === "" || part === "." || part === "..");
}

function isFile(file) {
  try {
    return statSync(file).isFile();
  } catch (error) {
    if (error.code === "ENOENT" || error.code === "ENOTDIR") return false;
    throw error;
  }
}

function parseScalar(value, file, line) {
  if (value.startsWith('"')) {
    try {
      return JSON.parse(value);
    } catch {
      throw new Error(`${file}:${line} 双引号字符串格式不正确`);
    }
  }
  if (value.startsWith("'")) {
    if (!/^'(?:[^']|'')*'$/.test(value)) {
      throw new Error(`${file}:${line} 单引号字符串格式不正确`);
    }
    return value.slice(1, -1).replaceAll("''", "'");
  }
  if (value === "[]") return [];
  if (value === "{}") return {};
  if (value === "null") return null;
  if (value === "true") return true;
  if (value === "false") return false;
  if (/^-?\d+(?:\.\d+)?$/.test(value)) return Number(value);
  return value;
}

function parseFrontmatter(raw, file) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!match) throw new Error(`${file} 缺少完整的 YAML frontmatter`);

  const tokens = match[1].split(/\r?\n/).flatMap((text, index) => {
    if (!text.trim() || text.trimStart().startsWith("#")) return [];
    if (text.includes("\t")) throw new Error(`${file}:${index + 1} frontmatter 不能使用 Tab 缩进`);
    const indent = text.length - text.trimStart().length;
    return [{ indent, text: text.trimStart(), line: index + 1 }];
  });

  function parseBlock(start, indent) {
    const arrayMode = tokens[start]?.text.startsWith("-");
    const result = arrayMode ? [] : {};
    let index = start;

    while (index < tokens.length && tokens[index].indent === indent) {
      const token = tokens[index];
      if (arrayMode) {
        if (!token.text.startsWith("- ")) {
          throw new Error(`${file}:${token.line} 列表项必须是简单标量`);
        }
        result.push(parseScalar(token.text.slice(2).trim(), file, token.line));
        index += 1;
        continue;
      }

      const field = token.text.match(/^([A-Za-z][A-Za-z0-9]*):(?:\s+(.*))?$/);
      if (!field) {
        throw new Error(`${file}:${token.line} 仅支持简单字段、字符串列表和两层对象`);
      }
      if (Object.hasOwn(result, field[1])) {
        throw new Error(`${file}:${token.line} 字段 ${field[1]} 重复`);
      }

      if (field[2] !== undefined) {
        result[field[1]] = parseScalar(field[2].trim(), file, token.line);
        index += 1;
      } else if (tokens[index + 1]?.indent > indent) {
        const child = parseBlock(index + 1, tokens[index + 1].indent);
        result[field[1]] = child.value;
        index = child.index;
      } else {
        result[field[1]] = null;
        index += 1;
      }
    }

    if (index < tokens.length && tokens[index].indent > indent) {
      throw new Error(`${file}:${tokens[index].line} 缩进层级不正确`);
    }
    return { value: result, index };
  }

  if (tokens.length === 0) return { data: {}, body: raw.slice(match[0].length) };
  const parsed = parseBlock(0, tokens[0].indent);
  if (parsed.index !== tokens.length) {
    throw new Error(`${file}:${tokens[parsed.index].line} 无法解析该行`);
  }
  return { data: parsed.value, body: raw.slice(match[0].length) };
}

async function listFiles(directory) {
  if (!existsSync(directory)) return [];
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries.sort((left, right) => left.name.localeCompare(right.name))) {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await listFiles(target));
    if (entry.isFile()) files.push(target);
  }
  return files;
}

export function normalizeTitle(title) {
  return title.normalize("NFKC").toLocaleLowerCase("zh-CN").replace(/[\s\p{P}\p{S}]+/gu, "");
}

function normalizeSlug(slug) {
  return slug.normalize("NFKC").toLowerCase();
}

export async function readContent(root = process.cwd()) {
  const repository = { root, projects: [], sources: [], errors: [] };
  const projectDirectory = path.join(root, "src/content/projects");
  const projectFiles = (await listFiles(projectDirectory))
    .filter((file) => /\.mdx?$/.test(file));

  for (const file of projectFiles) {
    const projectPath = toPosix(path.relative(root, file));
    const relativePath = toPosix(path.relative(projectDirectory, file));
    const raw = await readFile(file, "utf8");
    try {
      const parsed = parseFrontmatter(raw, projectPath);
      repository.projects.push({
        path: projectPath,
        slug: relativePath.replace(/\.mdx?$/, ""),
        raw,
        body: parsed.body,
        data: parsed.data,
      });
    } catch (error) {
      repository.errors.push(error.message);
      repository.projects.push({
        path: projectPath,
        slug: relativePath.replace(/\.mdx?$/, ""),
        raw,
        body: "",
        data: {},
      });
    }
  }

  try {
    repository.sources = JSON.parse(await readFile(path.join(root, "content/sources.json"), "utf8"));
    if (!Array.isArray(repository.sources)) throw new Error("顶层必须是数组");
  } catch (error) {
    repository.errors.push(`content/sources.json 无法解析：${error.message}`);
    repository.sources = [];
  }

  repository.projects.sort((left, right) => left.slug.localeCompare(right.slug));
  return repository;
}

function validateStringList(errors, project, field, maximum) {
  const value = project.data[field];
  if (!Array.isArray(value) || value.length < 1 || value.length > maximum
    || value.some((item) => !isNonemptyString(item))) {
    errors.push(`${project.path}：${field} 必须包含 1–${maximum} 个非空字符串`);
  }
}

function isLegacyPr0Example(project) {
  return project.path === legacyPr0Example.path
    && project.data.status === legacyPr0Example.status
    && project.data.sourceId === legacyPr0Example.sourceId;
}

export function validateContent(repository) {
  const errors = [...repository.errors];
  const sourceById = new Map();
  const registeredAssets = new Set();

  for (const [index, source] of repository.sources.entries()) {
    const label = `content/sources.json[${index}]`;
    if (!isObject(source) || !isNonemptyString(source.id)) {
      errors.push(`${label}：id 必须是非空字符串`);
      continue;
    }
    if (sourceById.has(source.id)) {
      errors.push(`${label}：来源编号 ${source.id} 重复，请保留一个稳定且唯一的编号`);
      continue;
    }
    sourceById.set(source.id, source);

    for (const field of ["title", "creator", "license", "licenseUrl", "changes", "registeredAt"]) {
      if (!isNonemptyString(source[field])) errors.push(`${label}：${field} 不能为空`);
    }
    if (!['original', 'third-party'].includes(source.kind)) {
      errors.push(`${label}：kind 只能是 original 或 third-party`);
    }
    if (source.kind === "original" && source.sourceUrl !== null) {
      errors.push(`${label}：原创登记的 sourceUrl 必须为 null`);
    }
    if (source.kind === "third-party" && !isNonemptyString(source.sourceUrl)) {
      errors.push(`${label}：第三方登记必须填写 sourceUrl`);
    }
    if (isNonemptyString(source.licenseUrl) && !/^https:\/\//.test(source.licenseUrl)) {
      errors.push(`${label}：licenseUrl 必须使用可核查的 HTTPS 地址`);
    }
    if (isNonemptyString(source.registeredAt) && !/^\d{4}-\d{2}-\d{2}$/.test(source.registeredAt)) {
      errors.push(`${label}：registeredAt 必须使用 YYYY-MM-DD`);
    }
    if (!Array.isArray(source.assets) || source.assets.some((asset) => !isSafeRelativePath(asset))) {
      errors.push(`${label}：assets 必须是仓库内相对文件路径数组`);
      continue;
    }
    for (const asset of source.assets) {
      if (registeredAssets.has(asset)) {
        errors.push(`${label}：资源 ${asset} 被重复登记，请明确它属于哪一项许可`);
      }
      registeredAssets.add(asset);
      if (!isFile(path.join(repository.root, asset))) {
        errors.push(`${label}：登记的资源不存在或不是文件：${asset}`);
      }
    }
  }

  const slugOwners = new Map();
  const titleOwners = new Map();
  const chapterTitles = new Map();
  for (const project of repository.projects) {
    const { data } = project;
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*$/.test(project.slug)) {
      errors.push(`${project.path}：slug 只能使用小写字母、数字、单连字符和目录分隔符`);
    }
    const normalizedSlug = normalizeSlug(project.slug);
    if (slugOwners.has(normalizedSlug)) {
      errors.push(`${project.path}：slug 与 ${slugOwners.get(normalizedSlug)} 冲突，请重命名文件`);
    } else {
      slugOwners.set(normalizedSlug, project.path);
    }

    if (!isNonemptyString(data.title) || data.title.length > 40) {
      errors.push(`${project.path}：title 必须是 1–40 个字符`);
    } else {
      const normalized = normalizeTitle(data.title);
      if (!normalized) {
        errors.push(`${project.path}：title 规范化后不能为空`);
      } else if (titleOwners.has(normalized)) {
        errors.push(`${project.path}：标题与 ${titleOwners.get(normalized)} 规范化后相同，请改成可区分的标题`);
      } else {
        titleOwners.set(normalized, project.path);
      }
    }
    if (!isNonemptyString(data.summary) || data.summary.length > 120) {
      errors.push(`${project.path}：summary 必须是 1–120 个字符`);
    }
    for (const field of ["ageMin", "ageMax"]) {
      if (!Number.isInteger(data[field]) || data[field] < 6 || data[field] > 12) {
        errors.push(`${project.path}：${field} 必须是 6–12 的整数`);
      }
    }
    if (Number.isInteger(data.ageMin) && Number.isInteger(data.ageMax) && data.ageMin > data.ageMax) {
      errors.push(`${project.path}：ageMin 不能大于 ageMax`);
    }
    if (!Number.isInteger(data.durationMinutes) || data.durationMinutes < 1 || data.durationMinutes > 120) {
      errors.push(`${project.path}：durationMinutes 必须是 1–120 的整数`);
    }
    if (!difficulties.includes(data.difficulty)) {
      errors.push(`${project.path}：difficulty 只能是 ${difficulties.join("、")}`);
    }
    validateStringList(errors, project, "learningGoals", 4);
    validateStringList(errors, project, "tags", 5);
    if (!Number.isInteger(data.order) || data.order < 1) {
      errors.push(`${project.path}：order 必须是正整数`);
    }
    if (!statuses.includes(data.status)) {
      errors.push(`${project.path}：非法状态 ${String(data.status)}；只能使用 example、draft 或 published`);
    }
    if (!isNonemptyString(data.sourceId) || !sourceById.has(data.sourceId)) {
      errors.push(`${project.path}：sourceId 必须在 content/sources.json 中登记`);
    }

    if (data.chapter !== undefined) {
      if (!isObject(data.chapter) || !isNonemptyString(data.chapter.id) || !isNonemptyString(data.chapter.title)) {
        errors.push(`${project.path}：chapter 必须包含非空 id 和 title，便于分章统计`);
      } else if (chapterTitles.has(data.chapter.id) && chapterTitles.get(data.chapter.id) !== data.chapter.title) {
        errors.push(`${project.path}：章节 ${data.chapter.id} 已使用名称“${chapterTitles.get(data.chapter.id)}”，不能改成“${data.chapter.title}”`);
      } else {
        chapterTitles.set(data.chapter.id, data.chapter.title);
      }
    }
    if (data.runtime !== undefined
      && (!isNonemptyString(data.runtime) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(data.runtime))) {
      errors.push(`${project.path}：runtime 必须使用小写字母、数字和单连字符`);
    }

    const source = sourceById.get(data.sourceId);
    if (source && Array.isArray(source.assets)
      && !source.assets.includes(project.path) && !isLegacyPr0Example(project)) {
      errors.push(`${project.path}：请把该文件加入来源 ${data.sourceId} 的 assets；仅 PR0 greeting-card 短示例可豁免`);
    }

    const resourceRoot = path.join(repository.root, "public/projects", ...project.slug.split("/"));
    const resourceFiles = awaitlessResourceFiles(resourceRoot);
    for (const file of resourceFiles) {
      const relative = toPosix(path.relative(repository.root, file));
      if (path.basename(file) === ".gitkeep") continue;
      if (!registeredAssets.has(relative)) {
        errors.push(`${project.path}：资源 ${relative} 未登记到任何来源的 assets，请先核查许可并登记`);
      }
    }

    if (data.status !== "published") continue;
    validateStringList(errors, project, "tools", 5);
    for (const field of ["summary", "learningGoals", "tools", "tags"]) {
      const values = Array.isArray(data[field]) ? data[field] : [data[field]];
      if (values.some((value) => scaffoldPlaceholders.has(value))) {
        errors.push(`${project.path}：${field} 仍含脚手架占位内容，补全后才能设为 published`);
      }
    }
    if (project.raw.includes("<!-- content-scaffold: draft -->")) {
      errors.push(`${project.path}：仍含草稿脚手架标记，完成正文和复核后移除该标记`);
    }
    if (data.chapter?.id === "unassigned" || data.runtime === "unspecified") {
      errors.push(`${project.path}：发布前必须填写实际 chapter 和 runtime，不能使用 unassigned/unspecified`);
    }
    for (const [heading, pattern] of [
      ["理解检查", /^## 理解检查\s*$/m],
      ["参考答案", /^## 参考答案\s*$/m],
      ["再创作挑战", /^## 再创作挑战(?:\s|$|：|:)/m],
      ["来源与许可", /^## 来源与许可\s*$/m],
    ]) {
      if (!pattern.test(project.body)) errors.push(`${project.path}：完整项目缺少“${heading}”章节`);
    }

    if (!isObject(data.resources)) {
      errors.push(`${project.path}：完整项目必须提供 resources.starterPath、solutionPath 和 entryFile`);
      continue;
    }
    const expectedStarter = `projects/${project.slug}/starter/`;
    const expectedSolution = `projects/${project.slug}/solution/`;
    if (data.resources.starterPath !== expectedStarter) {
      errors.push(`${project.path}：resources.starterPath 必须是 ${expectedStarter}`);
    }
    if (data.resources.solutionPath !== expectedSolution) {
      errors.push(`${project.path}：resources.solutionPath 必须是 ${expectedSolution}`);
    }
    if (!isSafeRelativePath(data.resources.entryFile)) {
      errors.push(`${project.path}：resources.entryFile 必须是资源目录内的安全相对文件路径`);
      continue;
    }
    for (const [kind, resourcePath] of [["起始资源", expectedStarter], ["参考实现", expectedSolution]]) {
      const entry = path.join(repository.root, "public", ...resourcePath.split("/"), ...data.resources.entryFile.split("/"));
      if (!isFile(entry)) {
        errors.push(`${project.path}：${kind}缺少入口文件或入口不是文件：${toPosix(path.relative(repository.root, entry))}`);
      }
    }
  }
  return errors;
}

function awaitlessResourceFiles(directory) {
  if (!existsSync(directory)) return [];
  const files = [];
  const pending = [directory];
  while (pending.length > 0) {
    const current = pending.pop();
    for (const entry of readdirSyncWithTypes(current)) {
      const target = path.join(current, entry.name);
      if (entry.isDirectory()) pending.push(target);
      if (entry.isFile()) files.push(target);
    }
  }
  return files.sort();
}

function readdirSyncWithTypes(directory) {
  return readdirSync(directory, { withFileTypes: true })
    .sort((left, right) => left.name.localeCompare(right.name));
}

function emptyGroup() {
  return { total: 0, complete: 0, example: 0, draft: 0, published: 0 };
}

function addToGroup(group, project) {
  group.total += 1;
  group[project.status] += 1;
  if (project.status === "published") group.complete += 1;
}

function sortedGroups(groups, keyName) {
  return [...groups.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, value]) => ({ [keyName]: key, ...value }));
}

export function buildInventory(repository) {
  const byStatus = Object.fromEntries(statuses.map((status) => [status, 0]));
  const chapters = new Map();
  const runtimes = new Map();
  const ages = new Map(Array.from({ length: 7 }, (_, index) => [index + 6, emptyGroup()]));
  const projects = repository.projects.map((project) => {
    const chapter = project.data.chapter ?? { id: "unassigned", title: "未分章" };
    const runtime = project.data.runtime ?? "unspecified";
    const complete = project.data.status === "published";
    byStatus[project.data.status] += 1;
    if (!chapters.has(chapter.id)) chapters.set(chapter.id, { title: chapter.title, ...emptyGroup() });
    addToGroup(chapters.get(chapter.id), project.data);
    if (!runtimes.has(runtime)) runtimes.set(runtime, emptyGroup());
    addToGroup(runtimes.get(runtime), project.data);
    for (let age = project.data.ageMin; age <= project.data.ageMax; age += 1) {
      if (ages.has(age)) addToGroup(ages.get(age), project.data);
    }
    return {
      slug: project.slug,
      title: project.data.title,
      path: project.path,
      status: project.data.status,
      complete,
      chapter,
      ageMin: project.data.ageMin,
      ageMax: project.data.ageMax,
      runtime,
      resources: project.data.resources ?? null,
    };
  });

  return {
    schemaVersion: 1,
    generatedBy: "npm run content:inventory",
    summary: {
      total: projects.length,
      complete: byStatus.published,
      incomplete: byStatus.example + byStatus.draft,
      byStatus,
      byChapter: [...chapters.entries()]
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([id, value]) => ({ id, ...value })),
      byAge: [...ages.entries()].map(([age, value]) => ({ age, ...value })),
      byRuntime: sortedGroups(runtimes, "runtime"),
    },
    projects,
  };
}

function escapeMarkdown(value) {
  return String(value).replaceAll("|", "\\|").replaceAll("\n", " ");
}

function groupTable(rows, headings) {
  return [
    `| ${headings.join(" | ")} |`,
    `| ${headings.map(() => "---").join(" | ")} |`,
    ...rows.map((row) => `| ${row.map(escapeMarkdown).join(" | ")} |`),
  ];
}

export function renderInventoryMarkdown(inventory) {
  const lines = [
    "# 项目内容清单",
    "",
    "<!-- 由 npm run content:inventory 生成，请勿手动编辑。 -->",
    "",
    `共 ${inventory.summary.total} 个项目；完整项目 ${inventory.summary.complete} 个；短示例与草稿 ${inventory.summary.incomplete} 个。`,
    "",
    "只有 `published` 计入完整项目，`example` 和 `draft` 不计入。年龄统计按项目适用年龄逐岁计入，因此同一年龄段项目可能在多行出现。",
    "",
    "## 按状态",
    "",
    ...groupTable(statuses.map((status) => [status, inventory.summary.byStatus[status]]), ["状态", "数量"]),
    "",
    "## 按章节",
    "",
    ...groupTable(
      inventory.summary.byChapter.map((group) => [group.id, group.title, group.total, group.complete, group.example, group.draft, group.published]),
      ["章节 ID", "章节名称", "总数", "完整", "example", "draft", "published"],
    ),
    "",
    "## 按运行环境",
    "",
    ...groupTable(
      inventory.summary.byRuntime.map((group) => [group.runtime, group.total, group.complete, group.example, group.draft, group.published]),
      ["运行环境", "总数", "完整", "example", "draft", "published"],
    ),
    "",
    "## 按年龄",
    "",
    ...groupTable(
      inventory.summary.byAge.map((group) => [`${group.age} 岁`, group.total, group.complete]),
      ["年龄", "适用项目数", "其中完整项目"],
    ),
    "",
    "## 项目路径",
    "",
    ...groupTable(
      inventory.projects.map((project) => [
        project.title,
        project.slug,
        project.status,
        project.complete ? "是" : "否",
        project.chapter.title,
        `${project.ageMin}–${project.ageMax} 岁`,
        project.runtime,
        `\`${project.path}\``,
      ]),
      ["标题", "slug", "状态", "完整", "章节", "年龄", "运行环境", "路径"],
    ),
    "",
  ];
  return lines.join("\n");
}

function inventoryFiles(inventory) {
  return {
    [inventoryJsonPath]: `${JSON.stringify(inventory, null, 2)}\n`,
    [inventoryMarkdownPath]: renderInventoryMarkdown(inventory),
  };
}

export async function generateInventory(root = process.cwd(), { check = false } = {}) {
  const repository = await readContent(root);
  const errors = validateContent(repository);
  if (errors.length > 0) throw new ContentToolError(errors);
  const inventory = buildInventory(repository);
  const files = inventoryFiles(inventory);

  for (const [relativePath, expected] of Object.entries(files)) {
    const target = path.join(root, relativePath);
    if (check) {
      let actual;
      try {
        actual = await readFile(target, "utf8");
      } catch {
        errors.push(`${relativePath} 缺失，请运行 npm run content:inventory`);
        continue;
      }
      if (actual.replace(/\r\n?/g, "\n") !== expected) {
        errors.push(`${relativePath} 与当前项目内容不一致，请运行 npm run content:inventory 后提交更新`);
      }
    } else {
      await mkdir(path.dirname(target), { recursive: true });
      await writeFile(target, expected, "utf8");
    }
  }
  if (errors.length > 0) throw new ContentToolError(errors);
  return { repository, inventory };
}

function parseOptions(args) {
  const options = {};
  for (let index = 0; index < args.length; index += 1) {
    const key = args[index];
    if (!key.startsWith("--")) throw new ContentToolError([`无法识别参数 ${key}`]);
    const value = args[index + 1];
    if (!value || value.startsWith("--")) throw new ContentToolError([`参数 ${key} 缺少值`]);
    options[key.slice(2)] = value;
    index += 1;
  }
  return options;
}

function yamlString(value) {
  return JSON.stringify(value);
}

export async function scaffoldProject(root = process.cwd(), options) {
  const slug = options.slug?.trim();
  const title = options.title?.trim();
  if (!slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw new ContentToolError(["--slug 必须使用小写字母、数字和单连字符，且不能包含目录"]);
  }
  if (!isNonemptyString(title)) throw new ContentToolError(["--title 不能为空"]);
  if (title.length > 40) throw new ContentToolError(["--title 不能超过 40 个字符"]);
  if (!normalizeTitle(title)) throw new ContentToolError(["--title 规范化后不能为空，请使用可区分的文字"]);

  const repository = await readContent(root);
  const errors = validateContent(repository);
  if (errors.length > 0) {
    throw new ContentToolError(["现有内容尚未通过检查，请先修复以下问题再创建草稿：", ...errors]);
  }
  if (repository.projects.some((project) => normalizeSlug(project.slug) === normalizeSlug(slug))) {
    throw new ContentToolError([`slug ${slug} 已存在，请换一个唯一 slug`]);
  }
  if (repository.projects.some((project) => normalizeTitle(project.data.title) === normalizeTitle(title))) {
    throw new ContentToolError([`标题“${title}”与现有项目规范化后冲突，请换一个标题`]);
  }

  const chapterId = options.chapter ?? "unassigned";
  const chapterTitle = options["chapter-title"] ?? "未分章";
  const runtime = options.runtime ?? "unspecified";
  const entryFile = options["entry-file"] ?? "index.html";
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(chapterId) || !isNonemptyString(chapterTitle)) {
    throw new ContentToolError(["--chapter 必须使用小写字母、数字和单连字符，--chapter-title 不能为空"]);
  }
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(runtime)) {
    throw new ContentToolError(["--runtime 必须使用小写字母、数字和单连字符"]);
  }
  if (!isSafeRelativePath(entryFile)) {
    throw new ContentToolError(["--entry-file 必须是资源目录内的安全相对文件路径"]);
  }

  const sourceId = `original-${slug}-course`;
  if (repository.sources.some((source) => source.id === sourceId)) {
    throw new ContentToolError([`来源编号 ${sourceId} 已存在，请调整 slug 或来源编号`]);
  }
  const projectPath = `src/content/projects/${slug}.mdx`;
  const resourceRoot = `public/projects/${slug}`;
  if (existsSync(path.join(root, projectPath)) || existsSync(path.join(root, resourceRoot))) {
    throw new ContentToolError([`${projectPath} 或 ${resourceRoot} 已存在，为避免覆盖已停止`]);
  }

  const order = Math.max(0, ...repository.projects.map((project) => project.data.order)) + 1;
  const frontmatter = [
    "---",
    `title: ${yamlString(title)}`,
    'summary: "待补充项目摘要。"',
    "ageMin: 6",
    "ageMax: 12",
    "durationMinutes: 30",
    'difficulty: "入门"',
    "learningGoals:",
    '  - "待补充一个可观察的学习目标"',
    "tools:",
    '  - "待补充所需工具"',
    "resources:",
    `  starterPath: "projects/${slug}/starter/"`,
    `  solutionPath: "projects/${slug}/solution/"`,
    `  entryFile: ${yamlString(entryFile)}`,
    "tags:",
    '  - "待细化"',
    `order: ${order}`,
    "status: draft",
    `sourceId: ${yamlString(sourceId)}`,
    "chapter:",
    `  id: ${yamlString(chapterId)}`,
    `  title: ${yamlString(chapterTitle)}`,
    `runtime: ${yamlString(runtime)}`,
    "---",
    "",
    "<!-- content-scaffold: draft -->",
    "",
    "## 项目简介",
    "",
    "待补充作品效果和适合孩子的学习情境。",
    "",
    "## 准备什么",
    "",
    "待补充工具、材料和前置经验；不得假设孩子已有编程基础。",
    "",
    "## 制作步骤",
    "",
    "待作者小批量编写选择、修改、运行和观察步骤，本脚手架不会生成课程正文。",
    "",
    "## 理解检查",
    "",
    "待补充需要孩子用自己的话解释的问题。",
    "",
    "## 参考答案",
    "",
    "待补充参考实现的使用方式和一种解释，不把参考答案写成唯一答案。",
    "",
    "## 再创作挑战",
    "",
    "待补充能够迁移所学、允许不同答案的新任务。",
    "",
    "## 来源与许可",
    "",
    "待核查并说明课程文字、代码和每项素材的来源与许可。",
    "",
  ].join("\n");
  const source = {
    id: sourceId,
    kind: "original",
    title: `${title}（课程文字与学习设计）`,
    creator: "童创星球贡献者",
    sourceUrl: null,
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    changes: "原创，无第三方改动",
    assets: [projectPath],
    registeredAt: options.date ?? new Date().toISOString().slice(0, 10),
  };

  const rollbackPaths = ["content/sources.json", inventoryJsonPath, inventoryMarkdownPath];
  const snapshots = new Map();
  for (const relativePath of rollbackPaths) {
    try {
      snapshots.set(relativePath, await readFile(path.join(root, relativePath), "utf8"));
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
      snapshots.set(relativePath, null);
    }
  }

  try {
    await mkdir(path.join(root, resourceRoot, "starter"), { recursive: true });
    await mkdir(path.join(root, resourceRoot, "solution"), { recursive: true });
    await writeFile(path.join(root, projectPath), frontmatter, { encoding: "utf8", flag: "wx" });
    await writeFile(path.join(root, resourceRoot, "starter/.gitkeep"), "", { flag: "wx" });
    await writeFile(path.join(root, resourceRoot, "solution/.gitkeep"), "", { flag: "wx" });
    await writeFile(
      path.join(root, "content/sources.json"),
      `${JSON.stringify([...repository.sources, source], null, 2)}\n`,
      "utf8",
    );
    await generateInventory(root);
  } catch (error) {
    const rollbackErrors = [];
    for (const relativePath of [projectPath, resourceRoot]) {
      try {
        await rm(path.join(root, relativePath), { recursive: true, force: true });
      } catch (rollbackError) {
        rollbackErrors.push(`${relativePath}：${rollbackError.message}`);
      }
    }
    for (const [relativePath, content] of snapshots) {
      try {
        if (content === null) {
          await rm(path.join(root, relativePath), { force: true });
        } else {
          await writeFile(path.join(root, relativePath), content, "utf8");
        }
      } catch (rollbackError) {
        rollbackErrors.push(`${relativePath}：${rollbackError.message}`);
      }
    }
    if (rollbackErrors.length > 0) {
      const messages = error instanceof ContentToolError ? error.messages : [error.message];
      throw new ContentToolError([...messages, "脚手架失败后回滚不完整：", ...rollbackErrors]);
    }
    throw error;
  }

  return { projectPath, resourceRoot, sourceId, status: "draft" };
}

function usage() {
  return [
    "用法：",
    "  node scripts/content-inventory.mjs check",
    "  node scripts/content-inventory.mjs inventory",
    "  node scripts/content-inventory.mjs new --slug <slug> --title <标题> [--chapter <id> --chapter-title <名称>] [--runtime <环境>] [--entry-file <入口文件>]",
  ].join("\n");
}

async function main() {
  const [command = "check", ...args] = process.argv.slice(2);
  if (command === "check") {
    const { inventory } = await generateInventory(process.cwd(), { check: true });
    console.log(`内容检查通过：共 ${inventory.summary.total} 个项目，完整项目 ${inventory.summary.complete} 个；example/draft ${inventory.summary.incomplete} 个不计入完整项目。`);
    return;
  }
  if (command === "inventory") {
    const { inventory } = await generateInventory(process.cwd());
    console.log(`已生成 ${inventoryJsonPath} 和 ${inventoryMarkdownPath}：共 ${inventory.summary.total} 个项目，完整项目 ${inventory.summary.complete} 个。`);
    return;
  }
  if (command === "new") {
    const result = await scaffoldProject(process.cwd(), parseOptions(args));
    console.log(`已创建 draft 项目 ${result.projectPath}`);
    console.log(`资源目录：${result.resourceRoot}/{starter,solution}/；来源编号：${result.sourceId}`);
    console.log("清单已同步。请补全占位内容、登记实际资源许可并完成复核后，再手动改为 published。");
    return;
  }
  throw new ContentToolError([usage()]);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    const messages = error instanceof ContentToolError ? error.messages : [error.message];
    console.error(`内容工具检查失败：\n${messages.map((message) => `- ${message}`).join("\n")}`);
    process.exitCode = 1;
  });
}
