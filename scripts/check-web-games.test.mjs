import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";
import vm from "node:vm";

const variants = ["starter", "solution"];
const projects = [
  {
    slug: "star-rescue",
    script: "rescue.js",
    courseSource: "original-pr5b-star-rescue-course",
    codeSource: "original-pr5b-star-rescue-code",
  },
  {
    slug: "rainbow-rain",
    script: "rain.js",
    courseSource: "original-pr5b-rainbow-rain-course",
    codeSource: "original-pr5b-rainbow-rain-code",
  },
];

function projectDirectory(slug) {
  return path.join("public", "projects", slug);
}

async function readVariant(slug, variant, file) {
  return readFile(path.join(projectDirectory(slug), variant, file), "utf8");
}

class FakeElement {
  constructor(id) {
    this.id = id;
    this.listeners = new Map();
    this.styleValues = new Map();
    this.textContent = "";
    this.hidden = false;
    this.disabled = false;
    this.value = "50";
    this.style = {
      setProperty: (name, value) => this.styleValues.set(name, String(value)),
    };
  }

  addEventListener(event, listener) {
    this.listeners.set(event, listener);
  }

  querySelector(selector) {
    if (selector === "span") {
      this.span ??= new FakeElement(`${this.id}-span`);
      return this.span;
    }
    return null;
  }
}

function runScript(script, ids) {
  const elements = new Map(ids.map((id) => [id, new FakeElement(id)]));
  const documentListeners = new Map();
  const timers = new Map();
  let nextTimer = 1;
  const document = {
    querySelector(selector) {
      return elements.get(selector.slice(1)) ?? null;
    },
    addEventListener(event, listener) {
      documentListeners.set(event, listener);
    },
  };
  const context = vm.createContext({
    document,
    Math,
    Number,
    setInterval(callback) {
      const id = nextTimer;
      nextTimer += 1;
      timers.set(id, callback);
      return id;
    },
    clearInterval(id) {
      timers.delete(id);
    },
  });
  vm.runInContext(script, context);

  return {
    context,
    elements,
    documentListeners,
    timers,
    click(id) {
      elements.get(id).listeners.get("click")();
    },
    input(id, value) {
      const element = elements.get(id);
      element.value = String(value);
      element.listeners.get("input")({ target: element });
    },
    evaluate(expression) {
      return vm.runInContext(expression, context);
    },
    tick() {
      for (const callback of [...timers.values()]) callback();
    },
  };
}

test("两个完整课程都有六步、理解检查、参考答案和再创作", async () => {
  for (const project of projects) {
    const content = await readFile(`src/content/projects/${project.slug}.mdx`, "utf8");
    for (const field of ["ageMin", "ageMax", "durationMinutes", "learningGoals", "tools", "resources", "sourceId"]) {
      assert.match(content, new RegExp(`^${field}:`, "m"), `${project.slug} 缺少 ${field}`);
    }
    for (const heading of ["最后会做出什么", "准备什么", "起始文件", "六个短步骤", "理解检查", "参考答案", "来源与许可"]) {
      assert.ok(content.includes(`## ${heading}`), `${project.slug} 缺少 ${heading}`);
    }
    assert.match(content, /^## 再创作挑战：/m);
    const steps = [...content.matchAll(/^### 步骤 ([1-6])：/gm)].map((match) => Number(match[1]));
    assert.deepEqual(steps, [1, 2, 3, 4, 5, 6]);
    assert.match(content, /\[先打开起始作品\]\(starter\/\)/);
    assert.match(content, /\[打开参考答案\]\(solution\/\)/);
    assert.ok(content.includes(`sourceId: ${project.courseSource}`));
  }
});

test("四个版本的本地资源、语法和来源登记齐全", async () => {
  const sources = JSON.parse(await readFile("content/sources.json", "utf8"));
  const registeredIds = new Set(sources.map((source) => source.id));

  for (const project of projects) {
    assert.ok(registeredIds.has(project.courseSource));
    assert.ok(registeredIds.has(project.codeSource));

    for (const variant of variants) {
      const directory = path.join(projectDirectory(project.slug), variant);
      const files = ["index.html", "style.css", project.script];
      for (const file of files) {
        assert.ok(existsSync(path.join(directory, file)), `${directory} 缺少 ${file}`);
        const source = await readVariant(project.slug, variant, file);
        assert.doesNotMatch(source, /(?:https?:)?\/\//, `${directory}/${file} 不应引用外部资源`);
      }

      const html = await readVariant(project.slug, variant, "index.html");
      assert.match(html, /<html lang="zh-CN">/);
      assert.match(html, /<meta name="viewport"/);
      assert.match(html, new RegExp(`<script src="${project.script}" defer></script>`));
      const syntax = spawnSync(process.execPath, ["--check", path.join(directory, project.script)], { encoding: "utf8" });
      assert.equal(syntax.status, 0, syntax.stderr);
    }

    assert.notEqual(
      await readVariant(project.slug, "starter", project.script),
      await readVariant(project.slug, "solution", project.script),
    );
  }

  for (const source of sources) {
    for (const asset of source.assets) assert.ok(existsSync(asset), `登记资源不存在：${asset}`);
  }
});

test("星际救援两版本共用按钮和键盘移动，并按相同格子计分", async () => {
  for (const variant of variants) {
    const script = await readVariant("star-rescue", variant, "rescue.js");
    const game = runScript(script, ["ship", "friend", "score", "goal", "message", "move-left", "move-right"]);
    const goal = game.evaluate("game.goal");
    assert.equal(game.evaluate("score"), 0);
    assert.equal(game.evaluate("shipLane"), 2);
    assert.equal(game.evaluate("friendLane"), 4);

    game.click("move-right");
    assert.equal(game.evaluate("shipLane"), 3);
    assert.equal(game.evaluate("score"), 0, "错开一格不能加分");
    game.click("move-right");
    assert.equal(game.evaluate("shipLane"), 4);
    assert.equal(game.evaluate("score"), 1, "位置相同应加一分");

    game.documentListeners.get("keydown")({ key: "ArrowLeft", preventDefault() {} });
    assert.equal(game.evaluate("shipLane"), 3, "方向键应调用移动");

    if (variant === "solution") {
      game.documentListeners.get("keydown")({ key: "d", preventDefault() {} });
      assert.equal(game.evaluate("shipLane"), 4, "参考答案应支持 D 键");
      game.documentListeners.get("keydown")({ key: "a", preventDefault() {} });
      assert.equal(game.evaluate("shipLane"), 3, "参考答案应支持 A 键");
    }

    while (game.evaluate("score") < goal) {
      const difference = game.evaluate("friendLane - shipLane");
      const button = difference > 0 ? "move-right" : "move-left";
      for (let count = 0; count < Math.abs(difference); count += 1) game.click(button);
    }

    assert.equal(game.evaluate("finished"), true);
    assert.equal(game.elements.get("score").textContent, goal);
    assert.match(game.elements.get("message").textContent, /救援完成/);
    const finalLane = game.evaluate("shipLane");
    game.click("move-left");
    game.click("move-right");
    assert.equal(game.evaluate("shipLane"), finalLane, "完成后不应继续移动");
  }
});

test("彩虹接雨两版本区分接住和落空，并在达标后停止", async () => {
  for (const variant of variants) {
    const script = await readVariant("rainbow-rain", variant, "rain.js");
    const game = runScript(script, ["drop", "bucket", "caught", "goal", "message", "start-rain", "bucket-control"]);
    const goal = game.evaluate("game.goal");
    assert.equal(game.evaluate("caught"), 0);
    game.click("start-rain");
    assert.equal(game.evaluate("running"), true);
    assert.equal(game.elements.get("drop").hidden, false);
    assert.equal(game.elements.get("start-rain").disabled, true);

    game.input("bucket-control", game.evaluate("dropX"));
    const speed = game.evaluate("game.dropSpeed");
    for (let count = 0; count < Math.ceil(80 / speed); count += 1) game.tick();
    assert.equal(game.evaluate("caught"), 1, "对准小桶应接住一滴");

    const farPosition = game.evaluate("dropX") <= 50 ? 90 : 10;
    game.input("bucket-control", farPosition);
    for (let count = 0; count < Math.ceil(80 / speed); count += 1) game.tick();
    assert.equal(game.evaluate("caught"), 1, "落空不能加分");
    assert.match(game.elements.get("message").textContent, /落空/);

    while (game.evaluate("running")) {
      if (game.evaluate("dropY") === 0) game.input("bucket-control", game.evaluate("dropX"));
      game.tick();
    }

    assert.equal(game.evaluate("caught"), goal);
    assert.equal(game.elements.get("caught").textContent, goal);
    assert.equal(game.elements.get("drop").hidden, true);
    assert.equal(game.elements.get("start-rain").disabled, false);
    assert.equal(game.elements.get("start-rain").textContent, "再玩一次");
    assert.equal(game.timers.size, 0, "完成后不应保留下落计时器");

    game.click("start-rain");
    assert.equal(game.evaluate("caught"), 0, "再玩一次应清零");
    assert.equal(game.evaluate("running"), true);
    game.evaluate("clearInterval(timer)");
  }
});
