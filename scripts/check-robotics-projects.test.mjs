import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";
import vm from "node:vm";

const projects = [
  { slug: "robot-parcel", script: "robot.js", sourceId: "original-pr5j-robot-parcel-course" },
  { slug: "obstacle-car", script: "car.js", sourceId: "original-pr5j-obstacle-car-course" },
];
const variants = ["starter", "solution"];

async function loadCore(slug, variant, names) {
  const scriptPath = path.join("public/projects", slug, variant, projects.find((project) => project.slug === slug).script);
  const source = await readFile(scriptPath, "utf8");
  const context = vm.createContext({});
  vm.runInContext(`${source}\n;globalThis.core = { ${names.join(", ")} };`, context);
  return context.core;
}

function assertDeliveryCoordinates(state, config) {
  for (const position of [...state.path, state.position]) {
    assert.ok(Number.isInteger(position.x), `横坐标必须是整数，实际为 ${position.x}`);
    assert.ok(Number.isInteger(position.y), `纵坐标必须是整数，实际为 ${position.y}`);
    assert.ok(position.x >= 0 && position.x < config.columns, "横坐标必须留在网格内");
    assert.ok(position.y >= 0 && position.y < config.rows, "纵坐标必须留在网格内");
    assert.equal(config.obstacles.some((obstacle) => obstacle.x === position.x && obstacle.y === position.y), false, "路径不能进入路障格");
  }
}

test("两个完整课程包含小步学习、明确任务、理解检查和自主挑战", async () => {
  for (const project of projects) {
    const content = await readFile(`src/content/projects/${project.slug}.mdx`, "utf8");
    for (const field of ["ageMin", "ageMax", "durationMinutes", "learningGoals", "tools", "resources", "sourceId"]) {
      assert.match(content, new RegExp(`^${field}:`, "m"), `${project.slug} 缺少字段 ${field}`);
    }
    for (const heading of ["最后会做出什么", "本次任务", "准备什么", "起始文件", "六个短步骤", "理解检查", "参考答案", "来源与许可"]) {
      assert.ok(content.includes(`## ${heading}`), `${project.slug} 缺少章节 ${heading}`);
    }
    const steps = [...content.matchAll(/^### 步骤 ([1-6])：/gm)].map((match) => Number(match[1]));
    assert.deepEqual(steps, [1, 2, 3, 4, 5, 6]);
    assert.match(content, /## 自主挑战：/);
    assert.match(content, /不连接、不控制真实/);
    assert.match(content, /\[先打开起始作品\]\(starter\/\)/);
    assert.match(content, /\[打开参考答案\]\(solution\/\)/);
    assert.ok(content.includes(`sourceId: ${project.sourceId}`));
  }
});

test("四套作品只使用本地原创资源并具备可访问的模拟控件", async () => {
  for (const project of projects) {
    for (const variant of variants) {
      const directory = path.join("public/projects", project.slug, variant);
      for (const file of ["index.html", "style.css", project.script]) {
        assert.ok(existsSync(path.join(directory, file)), `${directory} 缺少 ${file}`);
        const source = await readFile(path.join(directory, file), "utf8");
        assert.doesNotMatch(source, /(?:https?:)?\/\//, `${directory}/${file} 不应引用外部资源`);
      }
      const html = await readFile(path.join(directory, "index.html"), "utf8");
      assert.match(html, /<html lang="zh-CN">/);
      assert.match(html, /<meta name="viewport"/);
      assert.match(html, /aria-live="polite"/);
      assert.match(html, /id="step-button" type="button"/);
      assert.match(html, /id="run-button" type="button"/);
      assert.match(html, /id="reset-button"/);
      assert.match(html, new RegExp(`<script src="${project.script}" defer></script>`));
      assert.match(html, /浏览器模拟/);
    }
  }
});

test("四个 JavaScript 文件均通过语法检查", async () => {
  for (const project of projects) {
    for (const variant of variants) {
      const scriptPath = path.join("public/projects", project.slug, variant, project.script);
      const syntax = spawnSync(process.execPath, ["--check", scriptPath], { encoding: "utf8" });
      assert.equal(syntax.status, 0, syntax.stderr);
    }
  }
});

test("送包裹起始版定位第三条路障错误，参考版成功送达", async () => {
  const names = ["deliveryConfig", "runDelivery"];
  const starter = await loadCore("robot-parcel", "starter", names);
  const solution = await loadCore("robot-parcel", "solution", names);
  const starterResult = starter.runDelivery(starter.deliveryConfig.commands, starter.deliveryConfig);
  const solutionResult = solution.runDelivery(solution.deliveryConfig.commands, solution.deliveryConfig);

  assert.equal(starterResult.status, "blocked");
  assert.equal(starterResult.lastCommandIndex, 2);
  assert.equal(starterResult.position.x, 2);
  assert.equal(starterResult.position.y, 4);
  assertDeliveryCoordinates(starterResult, starter.deliveryConfig);
  assert.equal(solutionResult.status, "arrived");
  assert.equal(solutionResult.position.x, 4);
  assert.equal(solutionResult.position.y, 0);
  assert.equal(solutionResult.commandIndex, 8);
  assertDeliveryCoordinates(solutionResult, solution.deliveryConfig);
});

test("送包裹核心处理边界、非法命令、未完成路线和另一条正确路线", async () => {
  const core = await loadCore("robot-parcel", "solution", ["deliveryConfig", "runDelivery"]);
  assert.equal(core.runDelivery(["向左"], core.deliveryConfig).status, "outside");
  assert.equal(core.runDelivery(["飞过去"], core.deliveryConfig).status, "invalid");
  assert.equal(core.runDelivery([], core.deliveryConfig).status, "unfinished");
  assert.equal(core.runDelivery(["向右"], core.deliveryConfig).status, "unfinished");
  const alternate = ["向上", "向上", "向上", "向右", "向右", "向右", "向右", "向上"];
  assert.equal(core.runDelivery(alternate, core.deliveryConfig).status, "arrived");
});

test("起始版和参考版拒绝特殊非法命令并保持全部坐标不变量", async () => {
  const names = ["deliveryConfig", "runDelivery"];
  const illegalCommands = ["toString", "constructor", "__proto__", "hasOwnProperty", "", null, 7, {}];
  for (const variant of variants) {
    const core = await loadCore("robot-parcel", variant, names);
    for (const command of illegalCommands) {
      const result = core.runDelivery([command, "向右", "向右"], core.deliveryConfig);
      assert.equal(result.status, "invalid", `${variant} 应拒绝 ${String(command)}`);
      assert.equal(result.commandIndex, 1);
      assert.equal(result.position.x, core.deliveryConfig.start.x);
      assert.equal(result.position.y, core.deliveryConfig.start.y);
      assert.equal(result.path.length, 1);
      assert.match(result.message, /不是认识的命令/);
      assertDeliveryCoordinates(result, core.deliveryConfig);
    }
  }
});

test("避障小车两个版本均到达终点，安全距离改变首次换道位置", async () => {
  const names = ["carEnvironment", "carRules", "runCarSimulation"];
  const starter = await loadCore("obstacle-car", "starter", names);
  const solution = await loadCore("obstacle-car", "solution", names);
  const starterResult = starter.runCarSimulation(starter.carEnvironment, starter.carRules);
  const solutionResult = solution.runCarSimulation(solution.carEnvironment, solution.carRules);

  for (const result of [starterResult, solutionResult]) {
    assert.equal(result.state.status, "arrived");
    assert.equal(result.state.x, 8);
    assert.ok(result.history.every((item) => item.steps <= 30));
  }
  assert.equal(starterResult.history.find((item) => item.action === "向上绕障").x, 2);
  assert.equal(solutionResult.history.find((item) => item.action === "向上绕障").x, 1);
});

test("模拟传感器只读取同车道前方最近的障碍物", async () => {
  const core = await loadCore("obstacle-car", "starter", ["carEnvironment", "senseObstacle"]);
  assert.equal(core.senseObstacle({ x: 0, lane: 1 }, core.carEnvironment), 3);
  assert.equal(core.senseObstacle({ x: 4, lane: 1 }, core.carEnvironment), 2);
  assert.equal(core.senseObstacle({ x: 0, lane: 0 }, core.carEnvironment), Infinity);
  assert.equal(core.senseObstacle({ x: 7, lane: 1 }, core.carEnvironment), Infinity);
});

test("避障核心处理碰撞、双车道阻塞和循环次数上限", async () => {
  const core = await loadCore("obstacle-car", "starter", ["carEnvironment", "carRules", "runCarSimulation"]);
  const collision = core.runCarSimulation(core.carEnvironment, { ...core.carRules, safeDistance: 0 });
  assert.equal(collision.state.status, "collision");
  assert.equal(collision.state.x, 3);

  const blockedEnvironment = {
    ...core.carEnvironment,
    obstacles: [...core.carEnvironment.obstacles, { x: 2, lane: 0 }],
  };
  const waiting = core.runCarSimulation(blockedEnvironment, core.carRules);
  assert.equal(waiting.state.status, "waiting");
  assert.equal(waiting.state.action, "停车等待");

  const clearEnvironment = { startX: 0, finishX: 20, obstacles: [] };
  const limited = core.runCarSimulation(clearEnvironment, { safeDistance: 1, maxSteps: 3 });
  assert.equal(limited.state.status, "limit");
  assert.equal(limited.state.steps, 3);
  assert.equal(limited.history.length, 3);
});

test("避障课程步骤 5 与参考规则下的先换道再停车行为一致", async () => {
  const core = await loadCore("obstacle-car", "solution", ["carEnvironment", "carRules", "runCarSimulation"]);
  assert.equal(core.carRules.safeDistance, 2);
  const blockedEnvironment = {
    ...core.carEnvironment,
    obstacles: [...core.carEnvironment.obstacles, { x: 2, lane: 0 }],
  };
  const result = core.runCarSimulation(blockedEnvironment, core.carRules);
  const finalActions = Array.from(result.history.slice(-2), (item) => item.action);
  const finalSensors = Array.from(result.history.slice(-2), (item) => item.sensor);
  assert.deepEqual(finalActions, ["向上绕障", "停车等待"]);
  assert.deepEqual(finalSensors, [2, 1]);
  assert.equal(result.state.x, 1);
  assert.equal(result.state.lane, 0);

  const content = await readFile("src/content/projects/obstacle-car.mdx", "utf8");
  const stepFive = content.split("### 步骤 5：堵住另一条车道")[1].split("### 步骤 6：")[0];
  assert.match(stepFive, /前方 2 格有路障；向上绕障/);
  assert.match(stepFive, /下一次循环重新读取传感器/);
  assert.match(stepFive, /前方 1 格有路障/);
  assert.match(stepFive, /第 2 格、上方车道/);
});

test("统一 validate 串接章节核心测试和构建后检查", async () => {
  const packageJson = JSON.parse(await readFile("package.json", "utf8"));
  assert.equal(packageJson.scripts["check:robotics"], "node --test scripts/check-robotics-projects.test.mjs");
  assert.equal(packageJson.scripts["check:robotics-build"], "node scripts/check-robotics-build.mjs");
  const validateSteps = packageJson.scripts.validate.split(" && ");
  assert.ok(validateSteps.indexOf("npm run check:robotics") > validateSteps.indexOf("npm run check:content"));
  assert.ok(validateSteps.indexOf("npm run check:robotics") < validateSteps.indexOf("npm run build"));
  assert.ok(validateSteps.indexOf("npm run check:robotics-build") > validateSteps.indexOf("npm run build"));
  for (const workflow of [".github/workflows/ci.yml", ".github/workflows/deploy.yml"]) {
    assert.match(await readFile(workflow, "utf8"), /npm run validate/);
  }
});

test("参考版与起始版不同，许可登记中的本章节资源全部存在", async () => {
  for (const project of projects) {
    const starter = await readFile(path.join("public/projects", project.slug, "starter", project.script), "utf8");
    const solution = await readFile(path.join("public/projects", project.slug, "solution", project.script), "utf8");
    assert.notEqual(starter, solution);
  }

  const sources = JSON.parse(await readFile("content/sources.json", "utf8"));
  const ids = new Set(sources.map((source) => source.id));
  for (const project of projects) {
    assert.ok(ids.has(project.sourceId));
  }
  for (const id of ["original-pr5j-robot-parcel-code", "original-pr5j-obstacle-car-code"]) {
    assert.ok(ids.has(id));
  }
  for (const source of sources) {
    assert.ok(source.license && source.licenseUrl, `${source.id} 缺少许可`);
    for (const asset of source.assets) {
      assert.ok(existsSync(asset), `来源登记的资源不存在：${asset}`);
    }
  }
});
