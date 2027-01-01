import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";
import vm from "node:vm";

const projects = [
  {
    slug: "school-science-fair",
    script: "science.js",
    globalName: "ScienceFair",
    course: "original-pr5o-science-fair-course",
    code: "original-pr5o-science-fair-code"
  },
  {
    slug: "little-city-dispatcher",
    script: "city.js",
    globalName: "CityDispatcher",
    course: "original-pr5o-city-dispatcher-course",
    code: "original-pr5o-city-dispatcher-code"
  }
];

async function loadApi(project, variant) {
  const scriptPath = path.join("public/projects", project.slug, variant, project.script);
  const script = await readFile(scriptPath, "utf8");
  const syntax = spawnSync(process.execPath, ["--check", scriptPath], { encoding: "utf8" });
  assert.equal(syntax.status, 0, syntax.stderr);
  const context = { structuredClone, console };
  vm.runInNewContext(script, context);
  return context[project.globalName];
}

test("两个综合作品包含完整学习路径、关键决策和独立资源", async () => {
  for (const project of projects) {
    const content = await readFile(`src/content/projects/${project.slug}.mdx`, "utf8");
    for (const field of ["ageMin", "ageMax", "durationMinutes", "learningGoals", "tools", "resources", "sourceId"]) {
      assert.match(content, new RegExp(`^${field}:`, "m"), `${project.slug} 缺少 ${field}`);
    }
    for (const heading of ["最后会做出什么", "准备什么", "起始文件", "关键设计决策", "六个制作步骤", "理解检查", "参考答案", "自主挑战", "来源与许可"]) {
      assert.ok(content.includes(`## ${heading}`), `${project.slug} 缺少章节 ${heading}`);
    }
    const steps = [...content.matchAll(/^### 步骤 ([1-6])：/gm)].map((match) => Number(match[1]));
    assert.deepEqual(steps, [1, 2, 3, 4, 5, 6]);
    assert.ok(content.includes("[先打开起始作品](starter/)"));
    assert.ok(content.includes("[打开参考版](solution/)"));

    for (const variant of ["starter", "solution"]) {
      const directory = path.join("public/projects", project.slug, variant);
      for (const file of ["index.html", "style.css", project.script]) {
        const filePath = path.join(directory, file);
        assert.ok(existsSync(filePath), `缺少 ${filePath}`);
        const source = await readFile(filePath, "utf8");
        assert.doesNotMatch(source, /(?:https?:)?\/\//, `${filePath} 不应依赖外部资源`);
      }
      const html = await readFile(path.join(directory, "index.html"), "utf8");
      assert.match(html, /<html lang="zh-CN">/);
      assert.match(html, /<meta name="viewport"/);
      assert.match(html, new RegExp(`<script src="${project.script}" defer></script>`));
    }
    assert.notEqual(
      await readFile(path.join("public/projects", project.slug, "starter", project.script), "utf8"),
      await readFile(path.join("public/projects", project.slug, "solution", project.script), "utf8")
    );
  }
});

test("城市课程用距离表脚手架替代未学搜索算法", async () => {
  const content = await readFile("src/content/projects/little-city-dispatcher.mdx", "utf8");
  assert.ok(content.includes("起始版的 `stationDistances` 已经提供三站距离表"));
  assert.ok(content.includes("不需要学习队列、`visited` 集合或广度优先搜索"));
  assert.ok(content.includes("本项目的必做部分不实现搜索算法"));
  assert.ok(!content.includes("用站点 `links` 搜索距离"));
  for (const variant of ["starter", "solution"]) {
    const source = await readFile(`public/projects/little-city-dispatcher/${variant}/city.js`, "utf8");
    assert.ok(source.includes("const stationDistances"));
    assert.doesNotMatch(source, /queue\.shift|visited\.has/);
  }
});

test("四个原创登记均存在且登记资源完整", async () => {
  const sources = JSON.parse(await readFile("content/sources.json", "utf8"));
  for (const project of projects) {
    for (const id of [project.course, project.code]) {
      const entry = sources.find((source) => source.id === id);
      assert.ok(entry, `缺少来源登记 ${id}`);
      assert.equal(entry.kind, "original");
      assert.ok(entry.license && entry.licenseUrl);
      assert.ok(entry.assets.length > 0);
      entry.assets.forEach((asset) => assert.ok(existsSync(asset), `登记资源不存在：${asset}`));
    }
  }
});

test("科学博览会的平均值、逐轮展开和空数据缩放正确", async () => {
  for (const variant of ["starter", "solution"]) {
    const api = await loadApi(projects[0], variant);
    assert.equal(api.average([12, 14, 13]), 13);
    assert.equal(api.average([3, 4, 10]), 5.7);
    assert.equal(api.average([]), null);
    assert.equal(api.average(null), null);
    assert.equal(api.average([0, 0, 0]), 0);
    assert.equal(api.scaleMaximum([]), 1);
    assert.equal(api.scaleMaximum([{ value: 0 }, { value: 0 }]), 1);
    assert.equal(api.scaleMaximum([{ value: null }, { value: null }]), 1);
    assert.equal(api.scaleMaximum([{ value: 4 }, { value: 9 }]), 9);
    assert.equal(api.bestCategory(api.exhibits[0]).name, "窗边");
    assert.equal(api.bestCategory(api.exhibits[1]).name, "50 ℃");
    assert.equal(api.bestCategory(api.exhibits[2]).name, "瓦楞折");
  }

  const solution = await loadApi(projects[0], "solution");
  assert.equal(solution.chartRows(solution.exhibits[0], "average").length, 3);
  assert.equal(solution.chartRows(solution.exhibits[0], "trials").length, 9);
  assert.equal(solution.chartRows(solution.exhibits[0], "trials")[3].label, "室内亮处 · 第1轮");
});

test("空记录不产生最佳组，部分空记录不会遮蔽有数据的组", async () => {
  for (const variant of ["starter", "solution"]) {
    const api = await loadApi(projects[0], variant);
    const emptyExhibit = {
      ...api.exhibits[0],
      categories: api.exhibits[0].categories.map((category) => ({ ...category, trials: [] }))
    };
    assert.equal(api.bestCategory(emptyExhibit), null);
    const partialExhibit = {
      ...api.exhibits[0],
      categories: api.exhibits[0].categories.map((category, index) => index === 0 ? { ...category, trials: [] } : category)
    };
    assert.equal(api.bestCategory(partialExhibit).name, "室内亮处");
    const rows = variant === "solution" ? api.chartRows(emptyExhibit, "average") : api.chartRows(emptyExhibit);
    assert.ok(rows.every((row) => row.value === null));
    if (variant === "starter") {
      const result = api.checkObservation(emptyExhibit, "窗边");
      assert.equal(result.hasData, false);
      assert.equal(result.correctCategory, false);
      assert.match(result.message, /无法判断最佳组/);
    }
  }
});

test("科学讲解分别检查组别与结论边界", async () => {
  const api = await loadApi(projects[0], "solution");
  const exhibit = api.exhibits[0];
  const correct = api.checkExplanation(exhibit, "窗边", "careful");
  assert.equal(correct.correctCategory, true);
  assert.equal(correct.carefulClaim, true);
  assert.match(correct.message, /讲解完整/);
  assert.match(api.checkExplanation(exhibit, "窗边", "certain").message, /组别找对了/);
  assert.match(api.checkExplanation(exhibit, "遮光柜", "careful").message, /结论范围很谨慎/);
  assert.match(api.checkExplanation(exhibit, "遮光柜", "certain").message, /再检查两处/);
  const blankClaim = api.checkExplanation(exhibit, "窗边", "");
  assert.equal(blankClaim.correctCategory, false);
  assert.match(blankClaim.message, /请先选择结论范围/);
  assert.doesNotMatch(blankClaim.message, /一定如此/);
  assert.match(api.checkExplanation(exhibit, "", "careful").message, /请先选择组别/);
  const emptyExhibit = { ...exhibit, categories: exhibit.categories.map((category) => ({ ...category, trials: [] })) };
  const emptyResult = api.checkExplanation(emptyExhibit, "窗边", "careful");
  assert.equal(emptyResult.hasData, false);
  assert.equal(emptyResult.correctCategory, false);
  assert.match(emptyResult.message, /无法判断最佳组/);
});

test("城市状态按上客、移动、下车、新增需求推进且不修改原状态", async () => {
  for (const variant of ["starter", "solution"]) {
    const api = await loadApi(projects[1], variant);
    const initial = api.createInitialState();
    const snapshot = JSON.stringify(initial);
    const next = api.advanceState(initial, "library", "fifo");
    assert.equal(JSON.stringify(initial), snapshot);
    assert.equal(next.round, 1);
    assert.equal(next.bus.at, "library");
    assert.deepEqual([...next.served], ["p1"]);
    assert.deepEqual([...next.bus.passengers], ["p2"]);
    assert.deepEqual([...next.waiting.home], []);
    assert.deepEqual([...next.waiting.library], ["p3", "p5", "p6"]);
    assert.equal(next.lastEvent.boarded.length, 2);
    assert.equal(next.lastEvent.arrived.length, 1);
    assert.equal(next.lastEvent.arrivals.length, 2);
    assert.match(next.log[0], /阿禾、小满在云朵小区上车/);
    assert.match(next.log[0], /巴士从云朵小区开往绘本图书馆/);
    assert.match(next.log[0], /阿禾在绘本图书馆下车/);
    assert.match(next.log[0], /晶晶、阳阳在绘本图书馆开始等候/);
    assert.doesNotMatch(next.log[0], /小满在绘本图书馆下车/);
    assert.throws(() => api.advanceState(initial, "home", "fifo"), /相邻/);
    assert.throws(() => api.advanceState(initial, "museum", "fifo"), /相邻/);
  }
});

test("调度记录保留上车、下车和新增需求的人物与地点", async () => {
  const api = await loadApi(projects[1], "solution");
  const event = api.formatRoundEvent(2, "library", "museum", ["p3", "p6"], ["p2", "p3"], ["p7", "p8"]);
  assert.match(event, /乐乐、阳阳在绘本图书馆上车/);
  assert.match(event, /小满、乐乐在星星科技馆下车/);
  assert.match(event, /可可在星星科技馆开始等候/);
  assert.match(event, /林林在云朵小区开始等候/);
  const emptyEvent = api.formatRoundEvent(6, "museum", "library", [], [], []);
  assert.match(emptyEvent, /无人在星星科技馆上车/);
  assert.match(emptyEvent, /无人在绘本图书馆下车/);
  assert.match(emptyEvent, /没有新增等候/);
});

test("城市调度尊重容量、距离优先、同分顺序和非法规则", async () => {
  const api = await loadApi(projects[1], "solution");
  assert.equal(api.distance("home", "library"), 1);
  assert.equal(api.distance("home", "museum"), 2);
  assert.equal(api.distance("museum", "museum"), 0);
  assert.deepEqual([...api.boardingOrder(["p2", "p1"], "home", "nearest")], ["p1", "p2"]);
  assert.deepEqual([...api.boardingOrder(["p2", "p1"], "home", "fifo")], ["p2", "p1"]);
  assert.deepEqual([...api.boardingOrder(["p6", "p5"], "library", "nearest")], ["p6", "p5"]);

  const initial = api.createInitialState();
  initial.bus.capacity = 1;
  initial.waiting.home = ["p2", "p1"];
  const next = api.advanceState(initial, "library", "nearest");
  assert.deepEqual([...next.served], ["p1"]);
  assert.deepEqual([...next.waiting.home], ["p2"]);
  assert.equal(next.bus.passengers.length, 0);
  assert.throws(() => api.advanceState(initial, "library", "random"), /未知上客规则/);
});

test("六轮后停止推进，所有虚构居民始终只有一份状态", async () => {
  const api = await loadApi(projects[1], "solution");
  let state = api.createInitialState();
  for (let round = 0; round < state.totalRounds; round += 1) {
    state = api.advanceState(state, api.recommendNextStop(state), round % 2 === 0 ? "nearest" : "fifo");
    const allLocations = [...Object.values(state.waiting).flat(), ...state.bus.passengers, ...state.served];
    assert.equal(new Set(allLocations).size, allLocations.length, "居民不能同时出现在两个状态");
    assert.ok(state.bus.passengers.length <= state.bus.capacity, "车上人数不能超过容量");
  }
  assert.equal(state.round, 6);
  assert.equal(state.route.length, 7);
  assert.equal(Object.values(state.waiting).flat().length + state.bus.passengers.length + state.served.length, api.people.length);
  assert.throws(() => api.advanceState(state, "library", "fifo"), /已经结束/);
});
