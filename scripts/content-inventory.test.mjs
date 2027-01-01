import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  ContentToolError,
  buildInventory,
  generateInventory,
  readContent,
  scaffoldProject,
  validateContent,
} from "./content-inventory.mjs";

const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const completeBody = `
## 理解检查

问题。

## 参考答案

解释。

## 再创作挑战：新的作品

任务。

## 来源与许可

原创。
`;

function serializeValue(value, indent) {
  const padding = " ".repeat(indent);
  if (Array.isArray(value)) {
    return value.map((item) => `${padding}- ${JSON.stringify(item)}`).join("\n");
  }
  if (value !== null && typeof value === "object") {
    return Object.entries(value).map(([key, item]) => {
      if (item !== null && typeof item === "object") {
        return `${padding}${key}:\n${serializeValue(item, indent + 2)}`;
      }
      return `${padding}${key}: ${JSON.stringify(item)}`;
    }).join("\n");
  }
  return `${padding}${JSON.stringify(value)}`;
}

function projectData(overrides = {}) {
  return {
    title: "测试项目",
    summary: "用于测试的原创项目摘要。",
    ageMin: 6,
    ageMax: 12,
    durationMinutes: 30,
    difficulty: "入门",
    learningGoals: ["说出一个观察结果"],
    tags: ["测试"],
    order: 1,
    status: "draft",
    sourceId: "original-test",
    ...overrides,
  };
}

async function createFixture(t) {
  const root = await mkdtemp(path.join(tmpdir(), "content-inventory-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(path.join(root, "src/content/projects"), { recursive: true });
  await mkdir(path.join(root, "content"), { recursive: true });
  return root;
}

async function addProject(root, slug, overrides = {}, body = "草稿正文。\n") {
  const projectPath = path.join(root, "src/content/projects", `${slug}.mdx`);
  await mkdir(path.dirname(projectPath), { recursive: true });
  const data = projectData(overrides);
  await writeFile(projectPath, `---\n${serializeValue(data, 0)}\n---\n${body}`, "utf8");
  return `src/content/projects/${slug}.mdx`;
}

async function setSources(root, assets, overrides = {}) {
  const sources = [{
    id: "original-test",
    kind: "original",
    title: "测试来源",
    creator: "童创星球贡献者",
    sourceUrl: null,
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    changes: "原创，无第三方改动",
    assets,
    registeredAt: "2027-01-01",
    ...overrides,
  }];
  await writeFile(path.join(root, "content/sources.json"), `${JSON.stringify(sources, null, 2)}\n`, "utf8");
}

async function addResource(root, slug, variant, content) {
  const resourcePath = path.join(root, "public/projects", slug, variant, "index.html");
  await mkdir(path.dirname(resourcePath), { recursive: true });
  await writeFile(resourcePath, content, "utf8");
  return `public/projects/${slug}/${variant}/index.html`;
}

test("PR0 短示例通过检查但不计为完整项目，清单保持最新", async () => {
  const { inventory } = await generateInventory(repositoryRoot, { check: true });
  assert.equal(inventory.summary.total, 1);
  assert.equal(inventory.summary.complete, 0);
  assert.equal(inventory.summary.incomplete, 1);
  assert.equal(inventory.summary.byStatus.example, 1);
  assert.equal(inventory.projects[0].complete, false);
});

test("规模清单按章节、年龄、状态和运行环境统计数百个项目", () => {
  const projects = Array.from({ length: 300 }, (_, index) => {
    const status = ["example", "draft", "published"][index % 3];
    return {
      slug: `project-${index}`,
      path: `src/content/projects/project-${index}.mdx`,
      data: {
        title: `项目 ${index}`,
        status,
        ageMin: 6 + index % 6,
        ageMax: 12,
        chapter: { id: `chapter-${index % 6}`, title: `章节 ${index % 6}` },
        runtime: ["browser", "local", "python"][index % 3],
      },
    };
  });
  const inventory = buildInventory({ projects });
  assert.equal(inventory.summary.total, 300);
  assert.equal(inventory.summary.complete, 100);
  assert.equal(inventory.summary.incomplete, 200);
  assert.equal(inventory.summary.byChapter.length, 6);
  assert.equal(inventory.summary.byRuntime.length, 3);
  assert.equal(inventory.summary.byChapter[0].total, 50);
  assert.equal(inventory.summary.byAge.at(-1).total, 300);
  assert.equal(inventory.projects.length, 300);
});

test("相同 slug 的 md 与 mdx 文件给出可操作错误", async (t) => {
  const root = await createFixture(t);
  const first = await addProject(root, "same", { title: "第一个标题" });
  await writeFile(path.join(root, "src/content/projects/same.md"), `---\n${serializeValue(projectData({ title: "第二个标题" }), 0)}\n---\n`, "utf8");
  await setSources(root, [first, "src/content/projects/same.md"]);
  const errors = validateContent(await readContent(root));
  assert.match(errors.join("\n"), /slug 与 .* 冲突，请重命名文件/);
});

test("忽略空白、全半角和标点后的标题冲突会被拒绝", async (t) => {
  const root = await createFixture(t);
  const first = await addProject(root, "first", { title: "学习 卡片！" });
  const second = await addProject(root, "second", { title: "学习卡片" });
  await setSources(root, [first, second]);
  const errors = validateContent(await readContent(root));
  assert.match(errors.join("\n"), /标题与 .* 规范化后相同/);
});

test("同一章节 ID 不能使用两个名称", async (t) => {
  const root = await createFixture(t);
  const first = await addProject(root, "first", {
    title: "第一个项目",
    chapter: { id: "chapter-one", title: "第一章" },
  });
  const second = await addProject(root, "second", {
    title: "第二个项目",
    chapter: { id: "chapter-one", title: "另一章" },
  });
  await setSources(root, [first, second]);
  const errors = validateContent(await readContent(root));
  assert.match(errors.join("\n"), /章节 chapter-one 已使用名称“第一章”/);
});

test("draft 和 example 均不计入完整项目，非法状态会失败", async (t) => {
  const root = await createFixture(t);
  const draft = await addProject(root, "draft-project", { title: "草稿", status: "draft" });
  const example = await addProject(root, "example-project", { title: "示例", status: "example" });
  await setSources(root, [draft, example]);
  const { inventory } = await generateInventory(root);
  assert.equal(inventory.summary.total, 2);
  assert.equal(inventory.summary.complete, 0);
  assert.equal(inventory.summary.incomplete, 2);

  await addProject(root, "bad-status", { title: "错误状态", status: "complete" });
  const errors = validateContent(await readContent(root));
  assert.match(errors.join("\n"), /非法状态 complete/);
});

test("来源 assets 豁免仅适用于指定 PR0 短示例", async (t) => {
  const root = await createFixture(t);
  await addProject(root, "greeting-card", {
    title: "会打招呼的卡片",
    status: "example",
    sourceId: "original-pr0-greeting-card",
  });
  await setSources(root, [], { id: "original-pr0-greeting-card" });
  assert.deepEqual(validateContent(await readContent(root)), []);

  const other = await addProject(root, "other-example", {
    title: "另一个示例",
    status: "example",
    sourceId: "original-pr0-greeting-card",
  });
  assert.ok(other);
  const errors = validateContent(await readContent(root));
  assert.match(errors.join("\n"), /仅 PR0 greeting-card 短示例可豁免/);
});

test("完整项目缺少教育字段、起始资源和参考实现时给出中文错误", async (t) => {
  const root = await createFixture(t);
  const project = await addProject(root, "incomplete", {
    title: "未完成项目",
    status: "published",
    chapter: { id: "chapter-one", title: "第一章" },
    runtime: "browser",
  }, completeBody);
  await setSources(root, [project]);
  const errors = validateContent(await readContent(root)).join("\n");
  assert.match(errors, /tools 必须包含/);
  assert.match(errors, /完整项目必须提供 resources.starterPath、solutionPath 和 entryFile/);
});

test("PR1 结构的完整项目无需新增 chapter 或 runtime 即可通过", async (t) => {
  const root = await createFixture(t);
  const project = await addProject(root, "forest-letter", {
    title: "互动故事：森林来信",
    status: "published",
    tools: ["现代浏览器"],
    resources: {
      starterPath: "projects/forest-letter/starter/",
      solutionPath: "projects/forest-letter/solution/",
      entryFile: "index.html",
    },
  }, completeBody);
  const starter = await addResource(root, "forest-letter", "starter", "起始作品");
  const solution = await addResource(root, "forest-letter", "solution", "参考实现");
  await setSources(root, [project, starter, solution]);
  assert.deepEqual(validateContent(await readContent(root)), []);
  const { inventory } = await generateInventory(root);
  assert.equal(inventory.summary.complete, 1);
  assert.equal(inventory.summary.byChapter[0].id, "unassigned");
  assert.equal(inventory.summary.byRuntime[0].runtime, "unspecified");
});

test("项目资源未登记许可时检查失败", async (t) => {
  const root = await createFixture(t);
  const project = await addProject(root, "asset-project");
  await addResource(root, "asset-project", "starter", "未登记资源");
  await setSources(root, [project]);
  const errors = validateContent(await readContent(root)).join("\n");
  assert.match(errors, /未登记到任何来源的 assets/);
});

test("清单过期时 check 要求重新生成", async (t) => {
  const root = await createFixture(t);
  const project = await addProject(root, "one-project");
  await setSources(root, [project]);
  await generateInventory(root);
  await writeFile(path.join(root, "content/inventory.json"), "{}\n", "utf8");
  await assert.rejects(
    generateInventory(root, { check: true }),
    (error) => error instanceof ContentToolError && error.messages.some((message) => /清单|不一致/.test(message)),
  );
});

test("脚手架创建唯一 draft、资源目录和来源骨架，不伪造完整项目", async (t) => {
  const root = await createFixture(t);
  await setSources(root, []);
  const result = await scaffoldProject(root, {
    slug: "wind-story",
    title: "风中的故事",
    chapter: "chapter-one",
    "chapter-title": "第一章",
    runtime: "browser",
    date: "2027-01-01",
  });
  assert.equal(result.status, "draft");
  const content = await readFile(path.join(root, result.projectPath), "utf8");
  assert.match(content, /status: draft/);
  assert.match(content, /content-scaffold: draft/);
  const { inventory } = await generateInventory(root, { check: true });
  assert.equal(inventory.summary.complete, 0);
  assert.equal(inventory.summary.byStatus.draft, 1);
  assert.equal(inventory.projects[0].chapter.id, "chapter-one");

  await assert.rejects(
    scaffoldProject(root, { slug: "wind-story", title: "另一个标题" }),
    /slug wind-story 已存在/,
  );
});
