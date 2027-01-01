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
    slug: "seed-growth-lab",
    script: "lab.js",
    sourceIds: ["original-pr5g-seed-growth-course", "original-pr5g-seed-growth-code"],
    challenge: "自主挑战：设计三组公平实验",
  },
  {
    slug: "moon-gravity-jump",
    script: "jump.js",
    sourceIds: ["original-pr5g-moon-jump-course", "original-pr5g-moon-jump-code"],
    challenge: "自主挑战：当一次实验设计师",
  },
];

class FakeElement {
  constructor(tagName = "div") {
    this.tagName = tagName;
    this.value = "";
    this.textContent = "";
    this.disabled = false;
    this.dataset = {};
    this.style = {};
    this.children = [];
    this.listeners = new Map();
    this.attributes = new Map();
  }

  addEventListener(event, listener) {
    this.listeners.set(event, listener);
  }

  setAttribute(name, value) {
    this.attributes.set(name, value);
  }

  replaceChildren(...children) {
    this.children = children;
  }

  append(...children) {
    this.children.push(...children);
  }

  animate(frames, options) {
    this.animationFrames = frames;
    this.animationOptions = options;
    return {
      cancel: () => {
        this.animationCancelled = true;
      },
    };
  }
}

function createDocument(html) {
  const elements = new Map();
  for (const match of html.matchAll(/<([a-z][a-z0-9]*)\b[^>]*\bid="([^"]+)"[^>]*>/g)) {
    const element = new FakeElement(match[1]);
    const value = match[0].match(/\bvalue="([^"]+)"/);
    const gravity = match[0].match(/\bdata-gravity="([^"]+)"/);
    if (value) element.value = value[1];
    if (gravity) element.dataset.gravity = gravity[1];
    elements.set(match[2], element);
  }

  return {
    elements,
    ready: null,
    addEventListener(event, listener) {
      if (event === "DOMContentLoaded") this.ready = listener;
    },
    getElementById(id) {
      return elements.get(id) ?? null;
    },
    querySelectorAll(selector) {
      if (selector !== "[data-gravity]") return [];
      return [...elements.values()].filter((element) => element.dataset.gravity);
    },
    createElement(tagName) {
      return new FakeElement(tagName);
    },
  };
}

async function loadProject(project, variant) {
  const directory = path.join("public/projects", project.slug, variant);
  const html = await readFile(path.join(directory, "index.html"), "utf8");
  const script = await readFile(path.join(directory, project.script), "utf8");
  const document = createDocument(html);
  const context = vm.createContext({
    document,
    window: { matchMedia: () => ({ matches: false }) },
  });
  vm.runInContext(script, context);
  assert.equal(typeof document.ready, "function", `${project.slug}/${variant} 应登记初始化动作`);
  document.ready();
  return { context, document, directory };
}

function approximately(actual, expected, tolerance = 1e-9) {
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} 应接近 ${expected}`);
}

for (const project of projects) {
  test(`${project.slug} 课程包含完整学习环节与许可登记`, async () => {
    const content = await readFile(`src/content/projects/${project.slug}.mdx`, "utf8");
    for (const field of ["ageMin", "ageMax", "durationMinutes", "learningGoals", "tools", "resources", "sourceId"]) {
      assert.match(content, new RegExp(`^${field}:`, "m"), `缺少字段 ${field}`);
    }
    for (const heading of ["最后会做出什么", "准备什么", "起始文件", "六个短步骤", "观察问题", "理解检查", "参考答案", project.challenge, "来源与许可"]) {
      assert.ok(content.includes(`## ${heading}`), `缺少章节 ${heading}`);
    }
    const steps = [...content.matchAll(/^### 步骤 ([1-6])：/gm)].map((match) => Number(match[1]));
    assert.deepEqual(steps, [1, 2, 3, 4, 5, 6]);
    assert.match(content, /简化模型/);
    assert.match(content, /不是.*证明|不作为真实科学证明/);
    assert.match(content, /\[先打开起始作品\]\(starter\/\)/);
    assert.match(content, /\[打开参考版\]\(solution\/\)/);

    const sources = JSON.parse(await readFile("content/sources.json", "utf8"));
    for (const sourceId of project.sourceIds) {
      const source = sources.find((item) => item.id === sourceId);
      assert.ok(source, `缺少来源登记 ${sourceId}`);
      assert.ok(source.license && source.licenseUrl);
      for (const asset of source.assets) assert.ok(existsSync(asset), `来源资源不存在：${asset}`);
    }
  });

  test(`${project.slug} 两套作品资源独立且无外部依赖`, async () => {
    const files = ["index.html", "style.css", project.script];
    for (const variant of variants) {
      const directory = path.join("public/projects", project.slug, variant);
      const html = await readFile(path.join(directory, "index.html"), "utf8");
      assert.match(html, /<html lang="zh-CN">/);
      assert.match(html, /<meta name="viewport"/);
      assert.match(html, /<link rel="stylesheet" href="style.css"/);
      assert.match(html, new RegExp(`<script src="${project.script}" defer></script>`));
      for (const id of ["run", "record", "clear", "status", "record-list"]) {
        assert.match(html, new RegExp(`id="${id}"`), `${variant} 缺少 ${id}`);
      }
      for (const file of files) {
        const source = await readFile(path.join(directory, file), "utf8");
        assert.doesNotMatch(source, /(?:https?:)?\/\//, `${variant}/${file} 不应引用外部资源`);
      }
      const syntax = spawnSync(process.execPath, ["--check", path.join(directory, project.script)], { encoding: "utf8" });
      assert.equal(syntax.status, 0, syntax.stderr);
    }
    assert.notEqual(
      await readFile(path.join("public/projects", project.slug, "starter/index.html"), "utf8"),
      await readFile(path.join("public/projects", project.slug, "solution/index.html"), "utf8"),
    );
    assert.notEqual(
      await readFile(path.join("public/projects", project.slug, `starter/${project.script}`), "utf8"),
      await readFile(path.join("public/projects", project.slug, `solution/${project.script}`), "utf8"),
    );
  });

  test(`${project.slug} 起始版与参考版都能运行、修改条件和记录`, async () => {
    for (const variant of variants) {
      const { document } = await loadProject(project, variant);
      const run = document.getElementById("run");
      const record = document.getElementById("record");
      const recordList = document.getElementById("record-list");
      const emptyRecord = document.getElementById("empty-record");
      assert.ok(document.getElementById("status").textContent.length > 0);
      assert.equal(record.disabled, false);

      record.listeners.get("click")();
      assert.equal(recordList.children.length, 1);
      assert.notEqual(recordList.children[0], emptyRecord);
      assert.equal(record.disabled, true);

      run.listeners.get("click")();
      record.listeners.get("click")();
      assert.equal(recordList.children.length, 2);
      document.getElementById("clear").listeners.get("click")();
      assert.deepEqual(recordList.children, [emptyRecord]);
    }
  });
}

for (const variant of variants) {
  test(`种子模型 ${variant} 基本条件、单调性与边界正确`, async () => {
    const project = projects[0];
    const { context, document } = await loadProject(project, variant);
    const calculate = (water, light) => vm.runInContext(`calculateGrowth(${water}, ${light})`, context);
    const days = vm.runInContext("growthModel.days", context);
    const zeroWater = [...calculate(0, 8)];
    const zeroLight = [...calculate(8, 0)];
    const negativeWater = [...calculate(-2, 8)];
    const excessWater = [...calculate(100, 8)];
    const lowWater = [...calculate(2, 8)];
    const suitable = [...calculate(8, 8)];
    const extraLight = [...calculate(8, 100)];
    const maximumLight = [...calculate(8, 12)];

    for (const heights of [zeroWater, zeroLight, negativeWater, excessWater, lowWater, suitable, extraLight]) {
      assert.equal(heights.length, days);
      assert.ok(heights.every((height, index) => Number.isFinite(height) && height >= 0 && (index === 0 || height >= heights[index - 1])));
    }
    assert.ok(zeroWater.every((height) => height === 0));
    assert.ok(zeroLight.every((height) => height === 0));
    assert.ok(negativeWater.every((height) => height === 0));
    assert.ok(excessWater.every((height) => height === 0));
    assert.ok(suitable.at(-1) > lowWater.at(-1));
    assert.deepEqual(extraLight, maximumLight);

    const waterInput = document.getElementById("water");
    waterInput.value = "2";
    waterInput.listeners.get("input")();
    assert.equal(document.getElementById("record").disabled, true);
    document.getElementById("run").listeners.get("click")();
    assert.equal(document.getElementById("growth-chart").children.length, days);
    assert.equal(document.getElementById("record").disabled, false);
  });

  test(`跳跃模型 ${variant} 公式、变量比较与边界正确`, async () => {
    const project = projects[1];
    const { context, document } = await loadProject(project, variant);
    const calculate = (speed, gravity) => vm.runInContext(
      `calculateJump(${JSON.stringify(speed)}, ${JSON.stringify(gravity)})`,
      context,
    );
    const moon = calculate(4, 1.6);
    const earth = calculate(4, 9.8);
    approximately(moon.height, 4 ** 2 / (2 * 1.6));
    approximately(moon.airTime, (2 * 4) / 1.6);
    assert.ok(moon.height > earth.height);
    assert.ok(moon.airTime > earth.airTime);
    assert.equal(moon.points.length, 21);
    approximately(moon.points[0].height, 0);
    approximately(moon.points.at(-1).height, 0);
    approximately(moon.points[10].height, moon.height);
    for (let index = 0; index < moon.points.length; index += 1) {
      approximately(moon.points[index].height, moon.points.at(-1 - index).height);
    }

    const stopped = calculate(0, 1.6);
    const negativeSpeed = calculate(-3, 1.6);
    const zeroGravity = calculate(4, 0);
    const minimumGravity = calculate(4, 0.5);
    const excessGravity = calculate(4, 100);
    const maximumGravity = calculate(4, 12);
    const excessSpeed = calculate(100, 1.6);
    const maximumSpeed = calculate(8, 1.6);
    for (const result of [stopped, negativeSpeed]) {
      assert.equal(result.height, 0);
      assert.equal(result.airTime, 0);
      assert.ok(result.points.every((point) => point.height === 0));
    }
    approximately(zeroGravity.height, minimumGravity.height);
    approximately(excessGravity.height, maximumGravity.height);
    approximately(excessSpeed.height, maximumSpeed.height);
    assert.ok(Number.isFinite(calculate("无效", "无效").height));

    const earthPreset = document.getElementById("earth-preset");
    earthPreset.listeners.get("click")();
    assert.equal(document.getElementById("gravity").value, "9.8");
    assert.equal(document.getElementById("record").disabled, true);
    document.getElementById("run").listeners.get("click")();
    assert.equal(document.getElementById("scene-name").textContent, "地球数值");
    assert.equal(document.getElementById("trajectory").children.length, 21);
  });

  test(`跳跃视觉 ${variant} 使用统一尺度且不同参数不会同高或截顶`, async () => {
    const project = projects[1];
    const { document, directory } = await loadProject(project, variant);
    const gravityInput = document.getElementById("gravity");
    const speedInput = document.getElementById("speed");
    const run = document.getElementById("run");
    const trajectory = document.getElementById("trajectory");
    const stage = document.getElementById("jump-stage");
    const jumper = document.getElementById("jumper");

    function runWith(speed, gravity) {
      speedInput.value = String(speed);
      gravityInput.value = String(gravity);
      run.listeners.get("click")();
    }

    function peakPixels() {
      return Math.max(...trajectory.children.map((point) => Number.parseFloat(point.style.bottom)));
    }

    runWith(4, 1.6);
    const moonPeak = peakPixels();
    approximately(moonPeak, 40);

    runWith(4, 9.8);
    const earthPeak = peakPixels();
    approximately(earthPeak, (4 ** 2 / (2 * 9.8)) * 8);
    assert.ok(moonPeak > earthPeak, "相同速度下，月球数值的轨迹峰值必须高于地球数值");
    approximately(moonPeak / 5, earthPeak / (4 ** 2 / (2 * 9.8)));

    document.getElementById("record").listeners.get("click")();
    const recordedGravity = document.getElementById("record-list").children[0].children[3].textContent;
    assert.equal(recordedGravity, "9.8 m/s²");
    const html = await readFile(path.join(directory, "index.html"), "utf8");
    assert.match(html, /<th>重力数值（m\/s²）<\/th>/);

    runWith(2, 1.6);
    const slowerMoonPeak = peakPixels();
    approximately(slowerMoonPeak, 10);
    assert.ok(moonPeak > slowerMoonPeak, "相同重力下，较快速度的轨迹峰值必须更高");

    runWith(8, 0.5);
    approximately(peakPixels(), 512);
    approximately(Number.parseFloat(stage.style.height), 662);
    approximately(Number.parseFloat(trajectory.style.height), 540);
    const middleFrame = jumper.animationFrames[10];
    approximately(Number.parseFloat(middleFrame.transform.replace("translateY(", "")), -512);
    approximately(middleFrame.offset, 0.5);
    const jumperTopClearance = Number.parseFloat(stage.style.height) - 38 - 88 - 512;
    assert.ok(jumperTopClearance >= 0, "最大合法跳跃必须完整留在画面内");
    assert.ok(peakPixels() + 16 <= Number.parseFloat(trajectory.style.height));

    runWith(0, 1.6);
    assert.equal(peakPixels(), 0);
    assert.equal(stage.style.height, "160px");
    assert.equal(trajectory.style.height, "120px");
  });
}
