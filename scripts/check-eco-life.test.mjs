import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";
import vm from "node:vm";
import { unzipSync } from "fflate";

const projects = [
  {
    slug: "water-observatory",
    script: "water.js",
    apiName: "WaterObserver",
    challenge: "设计三档提示规则",
    sourceCourse: "original-pr5n-water-observatory-course",
    sourceCode: "original-pr5n-water-observatory-code",
  },
  {
    slug: "low-carbon-travel",
    script: "travel.js",
    apiName: "TravelComparer",
    challenge: "加入一种新的虚构方式",
    sourceCourse: "original-pr5n-low-carbon-travel-course",
    sourceCode: "original-pr5n-low-carbon-travel-code",
  },
];
const variants = ["starter", "solution"];
const domIds = {
  "water-observatory": ["period-label", "total-water", "average-water", "highest-water", "goal-label", "water-tip", "water-table", "empty-message", "water-rows", "water-chart"],
  "low-carbon-travel": ["total-trips", "total-points", "zero-trips", "goal-label", "travel-tip", "travel-table", "empty-message", "travel-rows", "travel-chart"],
};

function projectDirectory(slug) {
  return path.join("public/projects", slug);
}

async function readVariant(slug, variant, file) {
  return readFile(path.join(projectDirectory(slug), variant, file), "utf8");
}

async function loadApi(project, variant) {
  const script = await readVariant(project.slug, variant, project.script);
  const context = vm.createContext({});
  vm.runInContext(script, context, { filename: `${project.slug}/${variant}/${project.script}` });
  return context[project.apiName];
}

class FakeElement {
  constructor() {
    this.children = [];
    this.attributes = new Map();
    this.styles = new Map();
    this.textContent = "";
    this.className = "";
    this.hidden = false;
    this.style = {
      setProperty: (name, value) => this.styles.set(name, value),
    };
  }

  append(...children) {
    this.children.push(...children);
  }

  replaceChildren(...children) {
    this.children = [...children];
  }

  setAttribute(name, value) {
    this.attributes.set(name, value);
  }
}

function makeDocument(html, ids) {
  const elements = new Map(ids.map((id) => [id, new FakeElement()]));
  for (const id of ids) {
    assert.match(html, new RegExp(`id="${id}"`), `页面缺少 #${id}`);
  }
  return {
    elements,
    document: {
      querySelector(selector) {
        return elements.get(selector.slice(1)) ?? null;
      },
      createElement() {
        return new FakeElement();
      },
    },
  };
}

test("两个完整课程都有六步路径、理解检查、挑战和虚构数据边界", async () => {
  for (const project of projects) {
    const content = await readFile(`src/content/projects/${project.slug}.mdx`, "utf8");
    for (const field of ["ageMin", "ageMax", "durationMinutes", "learningGoals", "tools", "resources", "sourceId"]) {
      assert.match(content, new RegExp(`^${field}:`, "m"), `${project.slug} 缺少字段 ${field}`);
    }
    for (const heading of ["最后会做出什么", "准备什么", "起始文件", "六个短步骤", "理解检查", "参考答案", "来源与许可"]) {
      assert.ok(content.includes(`## ${heading}`), `${project.slug} 缺少章节 ${heading}`);
    }
    assert.ok(content.includes(`## 再创作挑战：${project.challenge}`));
    const steps = [...content.matchAll(/^### 步骤 ([1-6])：/gm)].map((match) => Number(match[1]));
    assert.deepEqual(steps, [1, 2, 3, 4, 5, 6]);
    assert.match(content, /\[先打开起始作品\]\(starter\/\)/);
    assert.match(content, /\[打开参考答案\]\(solution\/\)/);
    assert.ok(content.includes(`downloads/${project.slug}-starter.zip`));
    assert.ok(content.includes("虚构"));
    assert.ok(content.includes("科学结论"));
    assert.match(content, new RegExp(`^sourceId: ${project.sourceCourse}$`, "m"));
  }
});

test("四套作品资源齐全、无外部依赖且 JavaScript 语法有效", async () => {
  for (const project of projects) {
    for (const variant of variants) {
      for (const file of ["index.html", "style.css", project.script]) {
        const filePath = path.join(projectDirectory(project.slug), variant, file);
        assert.ok(existsSync(filePath), `缺少 ${filePath}`);
        const source = await readFile(filePath, "utf8");
        assert.doesNotMatch(source, /(?:https?:)?\/\//, `${filePath} 不应引用外部资源`);
      }
      const html = await readVariant(project.slug, variant, "index.html");
      assert.match(html, /<html lang="zh-CN">/);
      assert.match(html, /<meta name="viewport"/);
      assert.match(html, /<link rel="stylesheet" href="style.css"/);
      assert.match(html, new RegExp(`<script src="${project.script}" defer></script>`));
      const scriptPath = path.join(projectDirectory(project.slug), variant, project.script);
      const syntax = spawnSync(process.execPath, ["--check", scriptPath], { encoding: "utf8" });
      assert.equal(syntax.status, 0, syntax.stderr);
    }
  }
});

test("两个起始 ZIP 路径正确且与源文件完全一致", async () => {
  for (const project of projects) {
    const archivePath = path.join(projectDirectory(project.slug), "downloads", `${project.slug}-starter.zip`);
    assert.ok(existsSync(archivePath), `缺少 ${archivePath}`);
    const entries = unzipSync(await readFile(archivePath));
    const files = ["index.html", "style.css", project.script];
    assert.deepEqual(Object.keys(entries).sort(), files.map((file) => `starter/${file}`).sort());
    for (const file of files) {
      const archived = Buffer.from(entries[`starter/${file}`]);
      const source = await readFile(path.join(projectDirectory(project.slug), "starter", file));
      assert.deepEqual(archived, source, `${project.slug} ZIP 中的 ${file} 已过期`);
    }
  }
});

test("用水统计、条件提示和柱宽通过计算与边界测试", async () => {
  const expectedDefaults = [908, 855];
  for (const [index, variant] of variants.entries()) {
    const api = await loadApi(projects[0], variant);
    const summary = api.getWaterSummary([
      { day: "第1天", liters: 10 },
      { day: "第2天", liters: 20 },
      { day: "第3天", liters: 0 },
    ]);
    assert.equal(summary.total, 30);
    assert.equal(summary.average, 10);
    assert.equal(summary.highest, 20);
    assert.equal(api.getWaterSummary(api.waterRecords).total, expectedDefaults[index]);

    const empty = api.getWaterSummary([]);
    assert.equal(empty.total, 0);
    assert.equal(empty.average, 0);
    assert.equal(empty.highest, 0);
    assert.equal(api.getWaterSummary([{ day: "零值", liters: 0 }]).highest, 0);
    assert.equal(api.getDayStatus(130, 130), "正好达到");
    assert.equal(api.getDayStatus(129, 130), "低于目标");
    assert.equal(api.getDayStatus(131, 130), "高于目标");
    assert.match(api.getWaterTip(130, 130), /正好/);
    assert.match(api.getWaterTip(129, 130), /低于/);
    assert.match(api.getWaterTip(131, 130), /高于/);
    assert.match(api.getWaterTip(10, 0), /目标/);
    assert.equal(api.getWaterBarWidth(5, 10), 50);
    assert.equal(api.getWaterBarWidth(10, 10), 100);
    assert.equal(api.getWaterBarWidth(0, 10), 0);
    assert.equal(api.getWaterBarWidth(0, 0), 0);
    assert.throws(() => api.getWaterSummary([{ day: "错误", liters: -1 }]), /大于或等于 0/);
    assert.throws(() => api.getWaterSummary(null), /数组/);
  }
});

test("出行规则、小计、合计和零值边界在两个版本中一致有效", async () => {
  const expectedDefaults = [
    { totalTrips: 10, totalPoints: 20, zeroPointTrips: 7 },
    { totalTrips: 10, totalPoints: 9, zeroPointTrips: 7 },
  ];
  for (const [index, variant] of variants.entries()) {
    const api = await loadApi(projects[1], variant);
    const rules = [
      { mode: "步行", pointsEach: 0 },
      { mode: "自行车", pointsEach: 0 },
      { mode: "公交车", pointsEach: 4 },
      { mode: "小汽车", pointsEach: 12 },
    ];
    const report = api.buildTravelReport(rules, [
      { mode: "步行", trips: 4 },
      { mode: "自行车", trips: 3 },
      { mode: "公交车", trips: 2 },
      { mode: "小汽车", trips: 1 },
    ]);
    assert.equal(report.totalTrips, 10);
    assert.equal(report.totalPoints, 20);
    assert.equal(report.zeroPointTrips, 7);
    assert.equal(report.highestSubtotal, 12);
    assert.equal(report.rows[2].subtotal, 8);

    const defaults = api.buildTravelReport(api.travelRules, api.weeklyTrips);
    assert.equal(defaults.totalTrips, expectedDefaults[index].totalTrips);
    assert.equal(defaults.totalPoints, expectedDefaults[index].totalPoints);
    assert.equal(defaults.zeroPointTrips, expectedDefaults[index].zeroPointTrips);
    const zero = api.buildTravelReport(rules, [
      { mode: "步行", trips: 2 },
      { mode: "小汽车", trips: 0 },
    ]);
    assert.equal(zero.totalTrips, 2);
    assert.equal(zero.totalPoints, 0);
    assert.equal(zero.zeroPointTrips, 2);
    assert.equal(zero.highestSubtotal, 0);
    assert.equal(api.buildTravelReport(rules, []).rows.length, 0);
    assert.match(api.getTravelTip(0, 0), /0 点.*正好等于.*0 点/);
    assert.match(api.getTravelTip(16, 16), /正好/);
    assert.match(api.getTravelTip(15, 16), /低于/);
    assert.match(api.getTravelTip(17, 16), /高于/);
    assert.equal(api.getTravelBarWidth(5, 10), 50);
    assert.equal(api.getTravelBarWidth(10, 10), 100);
    assert.equal(api.getTravelBarWidth(0, 10), 0);
    assert.equal(api.getTravelBarWidth(0, 0), 0);
    assert.throws(() => api.buildTravelReport([{ mode: "错误", pointsEach: -1 }], []), /大于或等于 0/);
    assert.throws(() => api.buildTravelReport(rules, [{ mode: "步行", trips: 0.5 }]), /整数/);
    assert.throws(() => api.buildTravelReport(rules, [{ mode: "未知", trips: 1 }]), /找不到/);
  }
});

test("四套作品都能渲染摘要、表格和图表", async () => {
  for (const project of projects) {
    for (const variant of variants) {
      const html = await readVariant(project.slug, variant, "index.html");
      const script = await readVariant(project.slug, variant, project.script);
      const { document, elements } = makeDocument(html, domIds[project.slug]);
      const context = vm.createContext({ document });
      vm.runInContext(script, context);
      const api = context[project.apiName];
      if (project.slug === "water-observatory") {
        assert.equal(elements.get("water-rows").children.length, api.waterRecords.length);
        assert.equal(elements.get("water-chart").children.length, api.waterRecords.length);
        assert.equal(elements.get("total-water").textContent, `${api.getWaterSummary(api.waterRecords).total} 升`);
        assert.ok(elements.get("water-chart").children.some((row) => row.children[1].children[0].styles.get("--bar-width") === "100%"));
      } else {
        const report = api.buildTravelReport(api.travelRules, api.weeklyTrips);
        assert.equal(elements.get("travel-rows").children.length, report.rows.length);
        assert.equal(elements.get("travel-chart").children.length, report.rows.length);
        assert.equal(elements.get("total-points").textContent, `${report.totalPoints} 点`);
        assert.ok(elements.get("travel-chart").children.some((row) => row.children[1].children[0].styles.get("--bar-width") === "100%"));
      }
    }
  }
});

test("空用水记录和零点零目标在渲染函数执行后显示一致状态", async () => {
  for (const variant of variants) {
    const waterProject = projects[0];
    const waterHtml = await readVariant(waterProject.slug, variant, "index.html");
    const waterScript = (await readVariant(waterProject.slug, variant, waterProject.script))
      .replace(/const waterRecords = \[[\s\S]*?\];/, "const waterRecords = [];");
    const waterPage = makeDocument(waterHtml, domIds[waterProject.slug]);
    vm.runInNewContext(waterScript, { document: waterPage.document });
    assert.equal(waterPage.elements.get("period-label").textContent, "暂无记录");
    assert.equal(waterPage.elements.get("total-water").textContent, "—");
    assert.equal(waterPage.elements.get("average-water").textContent, "无法计算");
    assert.equal(waterPage.elements.get("highest-water").textContent, "—");
    assert.match(waterPage.elements.get("water-tip").textContent, /无法计算平均量/);
    assert.doesNotMatch(waterPage.elements.get("average-water").textContent, /0\.0/);
    assert.equal(waterPage.elements.get("water-table").hidden, true);
    assert.equal(waterPage.elements.get("empty-message").hidden, false);
    assert.equal(waterPage.elements.get("water-rows").children.length, 0);
    assert.equal(waterPage.elements.get("water-chart").children.length, 0);

    const travelProject = projects[1];
    const travelHtml = await readVariant(travelProject.slug, variant, "index.html");
    const travelScript = (await readVariant(travelProject.slug, variant, travelProject.script))
      .replace(/pointsEach: \d+/g, "pointsEach: 0")
      .replace(/const travelGoal = \d+;/, "const travelGoal = 0;");
    const travelPage = makeDocument(travelHtml, domIds[travelProject.slug]);
    vm.runInNewContext(travelScript, { document: travelPage.document });
    assert.equal(travelPage.elements.get("total-points").textContent, "0 点");
    assert.match(travelPage.elements.get("goal-label").textContent, /0 点/);
    assert.match(travelPage.elements.get("travel-tip").textContent, /0 点.*正好等于.*0 点/);
  }
});

test("本章来源登记完整，参考版不是起始版的副本", async () => {
  const sources = JSON.parse(await readFile("content/sources.json", "utf8"));
  for (const project of projects) {
    for (const id of [project.sourceCourse, project.sourceCode]) {
      const matches = sources.filter((source) => source.id === id);
      assert.equal(matches.length, 1, `来源编号缺失或重复：${id}`);
      assert.equal(matches[0].kind, "original");
      assert.ok(matches[0].license && matches[0].licenseUrl);
      assert.ok(matches[0].assets.length > 0);
      for (const asset of matches[0].assets) {
        assert.ok(existsSync(asset), `来源登记的资源不存在：${asset}`);
      }
    }
    for (const file of ["index.html", "style.css", project.script]) {
      assert.notEqual(
        await readVariant(project.slug, "starter", file),
        await readVariant(project.slug, "solution", file),
        `${project.slug}/${file} 的起始版和参考版应不同`,
      );
    }
  }
});

test("构建后的本章页面、下载包与内部链接全部存在", async () => {
  const baseUrl = "https://kidscreate.local/kidscreate-cn/";
  const baseRoot = new URL(baseUrl).pathname.replace(/\/$/, "");
  for (const project of projects) {
    const pages = [
      `dist/projects/${project.slug}/index.html`,
      `dist/projects/${project.slug}/starter/index.html`,
      `dist/projects/${project.slug}/solution/index.html`,
    ];
    for (const page of pages) {
      assert.ok(existsSync(page), `页面未生成：${page}`);
      const html = await readFile(page, "utf8");
      const pagePath = new URL(page.slice("dist/".length, -"index.html".length), baseUrl);
      for (const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
        const reference = match[1];
        if (reference.startsWith("#")) continue;
        const targetUrl = new URL(reference, pagePath);
        if (targetUrl.origin !== new URL(baseUrl).origin) continue;
        const relativePath = targetUrl.pathname.replace(new RegExp(`^${baseRoot}/?`), "");
        let target = path.join("dist", relativePath);
        if (!relativePath || targetUrl.pathname.endsWith("/") || !path.extname(target)) {
          target = path.join(target, "index.html");
        }
        assert.ok(existsSync(target), `${page} 存在失效链接：${reference}`);
      }
    }
  }
});
