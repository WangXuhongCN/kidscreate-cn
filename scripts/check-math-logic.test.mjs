import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";
import vm from "node:vm";

const projects = [
  { slug: "fraction-slicer", script: "fraction.js", challenge: "增加三分之一信号" },
  { slug: "prime-detective", script: "detective.js", challenge: "让搜查机少做一些工作" },
];
const variants = ["starter", "solution"];
const requiredFiles = ["index.html", "style.css"];

function projectDirectory(slug) {
  return path.join("public/projects", slug);
}

async function readVariant(slug, variant, file) {
  return readFile(path.join(projectDirectory(slug), variant, file), "utf8");
}

class FakeElement {
  constructor(tagName = "div") {
    this.tagName = tagName;
    this.children = [];
    this.dataset = {};
    this.listeners = new Map();
    this.attributes = new Map();
    this.classes = new Set();
    this.className = "";
    this._textContent = "";
    this.value = "";
    this.classList = {
      toggle: (name, force) => {
        if (force) {
          this.classes.add(name);
        } else {
          this.classes.delete(name);
        }
      },
    };
  }

  set textContent(value) {
    this._textContent = String(value);
  }

  get textContent() {
    return this._textContent;
  }

  addEventListener(event, listener) {
    this.listeners.set(event, listener);
  }

  append(child) {
    this.children.push(child);
  }

  replaceChildren(...children) {
    this.children = children;
  }

  setAttribute(name, value) {
    this.attributes.set(name, String(value));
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
      createElement(tagName) {
        return new FakeElement(tagName);
      },
    },
  };
}

function click(element) {
  const listener = element.listeners.get("click");
  assert.equal(typeof listener, "function", "按钮必须登记点击事件");
  listener();
}

function runFraction(html, script) {
  const ids = [
    "slices",
    "numerator",
    "denominator",
    "fraction-words",
    "feedback",
    "cut-2",
    "cut-4",
    "cut-6",
    "cut-8",
    "reset",
  ];
  const { document, elements } = makeDocument(html, ids);
  vm.runInNewContext(script, { document });
  return elements;
}

function runPrime(html, script) {
  const ids = [
    "number-form",
    "number-input",
    "detective-result",
    "evidence",
    "test-list",
    "test-summary",
    "run-tests",
  ];
  const { document, elements } = makeDocument(html, ids);
  const context = { document };
  vm.runInNewContext(`${script}\n;globalThis.mathApi = { isPrime, findFactor, testCases };`, context);
  return { elements, mathApi: context.mathApi };
}

function investigate(elements, value) {
  elements.get("number-input").value = String(value);
  const submit = elements.get("number-form").listeners.get("submit");
  assert.equal(typeof submit, "function", "调查表单必须登记提交事件");
  let defaultPrevented = false;
  submit({ preventDefault() { defaultPrevented = true; } });
  assert.equal(defaultPrevented, true);
}

test("两个完整课程都有六步创作路径、理解检查和自主挑战", async () => {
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
  }
});

test("四套作品的本地资源齐全，不引用外部地址", async () => {
  for (const project of projects) {
    for (const variant of variants) {
      for (const file of [...requiredFiles, project.script]) {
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
    }
  }
});

test("分数两套作品覆盖切分、取消、一半、整个和重置边界", async () => {
  for (const variant of variants) {
    const scriptPath = path.join(projectDirectory("fraction-slicer"), variant, "fraction.js");
    const syntax = spawnSync(process.execPath, ["--check", scriptPath], { encoding: "utf8" });
    assert.equal(syntax.status, 0, syntax.stderr);

    const html = await readVariant("fraction-slicer", variant, "index.html");
    const script = await readVariant("fraction-slicer", variant, "fraction.js");
    const elements = runFraction(html, script);

    for (const count of [2, 4, 6, 8]) {
      click(elements.get(`cut-${count}`));
      const slices = elements.get("slices").children;
      assert.equal(slices.length, count, `${variant} 应生成 ${count} 块`);
      assert.equal(elements.get("denominator").textContent, String(count));
      assert.equal(elements.get("numerator").textContent, "0");
      assert.equal(elements.get("feedback").dataset.rule, "zero");

      click(slices[0]);
      assert.equal(elements.get("numerator").textContent, "1");
      click(slices[0]);
      assert.equal(elements.get("numerator").textContent, "0", "重复取消不能让分子小于 0");

      for (let index = 0; index < count / 2; index += 1) {
        click(slices[index]);
      }
      assert.equal(elements.get("numerator").textContent, String(count / 2));
      assert.equal(elements.get("feedback").dataset.rule, "half");

      for (let index = count / 2; index < count; index += 1) {
        click(slices[index]);
      }
      assert.equal(elements.get("numerator").textContent, String(count));
      assert.equal(elements.get("feedback").dataset.rule, "whole");

      click(elements.get("reset"));
      assert.equal(elements.get("slices").children.length, count);
      assert.equal(elements.get("numerator").textContent, "0");
      assert.equal(elements.get("feedback").dataset.rule, "zero");
    }

    click(elements.get("cut-6"));
    click(elements.get("slices").children[0]);
    click(elements.get("cut-4"));
    assert.equal(elements.get("numerator").textContent, "0", "重新切分必须清除旧选择");
    assert.equal(elements.get("slices").children.length, 4);
  }
});

test("质数两套作品覆盖定义边界、平方数、非整数和输入范围", async () => {
  const cases = [
    [-4, false],
    [0, false],
    [1, false],
    [2, true],
    [3, true],
    [4, false],
    [9, false],
    [13, true],
    [25, false],
    [49, false],
    [97, true],
    [100, false],
    [2.5, false],
  ];

  for (const variant of variants) {
    const scriptPath = path.join(projectDirectory("prime-detective"), variant, "detective.js");
    const syntax = spawnSync(process.execPath, ["--check", scriptPath], { encoding: "utf8" });
    assert.equal(syntax.status, 0, syntax.stderr);

    const html = await readVariant("prime-detective", variant, "index.html");
    const script = await readVariant("prime-detective", variant, "detective.js");
    assert.match(html, /<form id="number-form" novalidate>/, `${variant} 必须统一使用自定义输入校验`);
    const { elements, mathApi } = runPrime(html, script);
    for (const [value, expected] of cases) {
      assert.equal(mathApi.isPrime(value), expected, `${variant} 的 isPrime(${value}) 判断错误`);
    }
    assert.equal(mathApi.findFactor(9), 3);
    assert.equal(mathApi.findFactor(25), 5);
    assert.equal(mathApi.findFactor(13), null);

    for (const [value, kind] of [[0, "special"], [1, "special"], [2, "prime"], [9, "composite"], [13, "prime"]]) {
      investigate(elements, value);
      assert.equal(elements.get("detective-result").dataset.kind, kind);
      assert.ok(elements.get("evidence").textContent.length > 0);
    }
    investigate(elements, 100);
    const previousResult = elements.get("detective-result").textContent;
    const previousEvidence = elements.get("evidence").textContent;
    assert.equal(elements.get("detective-result").dataset.kind, "composite");

    for (const value of [-4, 2.5, 101, ""]) {
      investigate(elements, value);
      assert.equal(elements.get("detective-result").dataset.kind, "invalid");
      assert.notEqual(elements.get("detective-result").textContent, previousResult, "非法输入不能残留上一份结论");
      assert.notEqual(elements.get("evidence").textContent, previousEvidence, "非法输入不能残留上一份因数证据");
    }

    click(elements.get("run-tests"));
    assert.equal(elements.get("test-summary").dataset.status, "passed");
    assert.equal(elements.get("test-list").children.length, mathApi.testCases.length);

    const broken = runPrime(html, script.replace("divisor < number", "divisor <= number"));
    click(broken.elements.get("run-tests"));
    assert.equal(broken.elements.get("test-summary").dataset.status, "failed", "测试应抓住循环包含数字自己的错误");
  }
});

test("本章来源登记完整，起始版和参考版不是同一文件", async () => {
  const sources = JSON.parse(await readFile("content/sources-pr5k-math-logic.json", "utf8"));
  const expectedIds = new Set([
    "original-pr5k-fraction-slicer-course",
    "original-pr5k-fraction-slicer-code",
    "original-pr5k-prime-detective-course",
    "original-pr5k-prime-detective-code",
  ]);
  assert.equal(sources.length, expectedIds.size);

  for (const source of sources) {
    assert.ok(expectedIds.has(source.id), `未预期的来源编号：${source.id}`);
    assert.equal(source.kind, "original");
    assert.ok(source.license && source.licenseUrl, `${source.id} 缺少许可`);
    assert.ok(source.assets.length > 0);
    for (const asset of source.assets) {
      assert.ok(existsSync(asset), `来源登记的资源不存在：${asset}`);
    }
  }

  for (const project of projects) {
    assert.notEqual(
      await readVariant(project.slug, "starter", "index.html"),
      await readVariant(project.slug, "solution", "index.html"),
    );
    assert.notEqual(
      await readVariant(project.slug, "starter", project.script),
      await readVariant(project.slug, "solution", project.script),
    );
  }
});

test("构建后的本章页面与作品内部链接全部存在", async () => {
  const baseUrl = "https://kidscreate.local/kidscreate-cn/";
  const pages = projects.flatMap((project) => [
    `dist/projects/${project.slug}/index.html`,
    `dist/projects/${project.slug}/starter/index.html`,
    `dist/projects/${project.slug}/solution/index.html`,
  ]);

  for (const page of pages) {
    assert.ok(existsSync(page), `页面未生成：${page}`);
    const html = await readFile(page, "utf8");
    const pagePath = new URL(page.slice("dist/".length, -"index.html".length), baseUrl);
    for (const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      const reference = match[1];
      if (reference.startsWith("#")) continue;
      const targetUrl = new URL(reference, pagePath);
      if (targetUrl.origin !== new URL(baseUrl).origin) continue;
      const basePath = new URL(baseUrl).pathname;
      const baseRoot = basePath.replace(/\/$/, "");
      assert.ok(
        targetUrl.pathname === baseRoot || targetUrl.pathname.startsWith(basePath),
        `${page} 的链接越出站点：${reference}`,
      );
      const relativePath = targetUrl.pathname.replace(new RegExp(`^${baseRoot}/?`), "");
      let target = path.join("dist", relativePath);
      if (!relativePath || targetUrl.pathname.endsWith("/")) {
        target = path.join(target, "index.html");
      } else if (!path.extname(target)) {
        target = path.join(target, "index.html");
      }
      assert.ok(existsSync(target), `${page} 存在失效链接：${reference}`);
    }
  }
});
