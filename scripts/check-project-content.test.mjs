import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";
import vm from "node:vm";
import { unzipSync } from "fflate";

const projectDirectory = "public/projects/forest-letter";
const starterPackage = `${projectDirectory}/downloads/forest-letter-starter.zip`;
const variants = ["starter", "solution"];
const requiredFiles = ["index.html", "style.css", "story.js"];
const elementIds = ["open-letter", "letter", "letter-title", "letter-message", "reply"];

async function readVariant(variant, file) {
  return readFile(path.join(projectDirectory, variant, file), "utf8");
}

function runStory(html, script) {
  const elements = new Map(elementIds.map((id) => [id, {
    hidden: new RegExp(`id="${id}"[^>]*\\shidden`).test(html),
    listeners: new Map(),
    textContent: "",
    addEventListener(event, listener) {
      this.listeners.set(event, listener);
    },
  }]));
  const document = {
    querySelector(selector) {
      return elements.get(selector.slice(1)) ?? null;
    },
  };

  vm.runInNewContext(script, { document });
  const button = elements.get("open-letter");
  assert.equal(typeof button.listeners.get("click"), "function", "按钮必须登记点击事件");
  button.listeners.get("click")();

  return {
    buttonText: button.textContent,
    letterHidden: elements.get("letter").hidden,
    letterTitle: elements.get("letter-title").textContent,
    letterMessage: elements.get("letter-message").textContent,
    reply: elements.get("reply").textContent,
  };
}

test("完整课程包含元数据、六步学习路径和理解迁移环节", async () => {
  const content = await readFile("src/content/projects/forest-letter.mdx", "utf8");

  for (const field of ["ageMin", "ageMax", "durationMinutes", "learningGoals", "tools", "resources", "sourceId"]) {
    assert.match(content, new RegExp(`^${field}:`, "m"), `缺少字段 ${field}`);
  }
  for (const heading of ["最后会做出什么", "准备什么", "起始文件", "六个短步骤", "理解检查", "参考答案", "再创作挑战：一封只属于你的来信", "来源与许可"]) {
    assert.ok(content.includes(`## ${heading}`), `缺少章节 ${heading}`);
  }

  const steps = [...content.matchAll(/^### 步骤 ([1-6])：/gm)].map((match) => Number(match[1]));
  assert.deepEqual(steps, [1, 2, 3, 4, 5, 6]);
  assert.match(content, /\[先打开起始作品\]\(starter\/\)/);
  assert.match(content, /<a href="downloads\/forest-letter-starter\.zip" download>下载起始作品（ZIP）<\/a>/);
  assert.match(content, /双击其中的 `index\.html`/);
  assert.match(content, /\[打开参考答案\]\(solution\/\)/);
  assert.ok(existsSync(path.join(projectDirectory, "starter/index.html")));
  assert.ok(existsSync(path.join(projectDirectory, "solution/index.html")));
});

test("下载入口对应 ZIP，包内路径与课程步骤一致且内容未过期", async () => {
  assert.ok(existsSync(starterPackage), "缺少起始作品下载包");
  const entries = unzipSync(await readFile(starterPackage));
  const expectedPaths = requiredFiles.map((file) => `starter/${file}`).sort();
  assert.deepEqual(Object.keys(entries).sort(), expectedPaths);

  for (const file of requiredFiles) {
    const archived = Buffer.from(entries[`starter/${file}`]);
    const source = await readFile(path.join(projectDirectory, "starter", file));
    assert.deepEqual(archived, source, `ZIP 中的 starter/${file} 与源文件不一致`);
  }
});

test("两套作品的本地资源齐全，不依赖外部地址", async () => {
  for (const variant of variants) {
    for (const file of requiredFiles) {
      assert.ok(existsSync(path.join(projectDirectory, variant, file)), `${variant} 缺少 ${file}`);
    }

    const html = await readVariant(variant, "index.html");
    assert.match(html, /<html lang="zh-CN">/);
    assert.match(html, /<meta name="viewport"/);
    assert.match(html, /<button id="open-letter" type="button">/);
    assert.match(html, /<section id="letter"[^>]*\shidden>/);
    assert.match(html, /<link rel="stylesheet" href="style.css"/);
    assert.match(html, /<script src="story.js" defer><\/script>/);

    for (const file of requiredFiles) {
      const source = await readVariant(variant, file);
      assert.doesNotMatch(source, /(?:https?:)?\/\//, `${variant}/${file} 不应引用外部资源`);
    }
  }
});

test("JavaScript 语法、按钮事件和天气条件在两个版本中有效", async () => {
  for (const variant of variants) {
    const scriptPath = path.join(projectDirectory, variant, "story.js");
    const syntax = spawnSync(process.execPath, ["--check", scriptPath], { encoding: "utf8" });
    assert.equal(syntax.status, 0, syntax.stderr);

    const html = await readVariant(variant, "index.html");
    const script = await readVariant(variant, "story.js");
    const sunnyScript = script.replace(/weather: "[^"]+"/, 'weather: "晴天"');
    const rainyScript = script.replace(/weather: "[^"]+"/, 'weather: "雨天"');
    const sunny = runStory(html, sunnyScript);
    const rainy = runStory(html, rainyScript);

    for (const result of [sunny, rainy]) {
      assert.equal(result.letterHidden, false, "点击后应显示来信");
      assert.equal(result.buttonText, "再读一次");
      assert.ok(result.letterTitle.endsWith("的来信"));
      assert.ok(result.letterMessage.length > 0);
      assert.ok(result.reply.length > 0);
    }
    assert.notEqual(sunny.reply, rainy.reply, "晴天和雨天应有不同回应");
  }
});

test("参考答案与起始版本不同，来源登记中的资源全部存在", async () => {
  assert.notEqual(await readVariant("starter", "story.js"), await readVariant("solution", "story.js"));
  assert.notEqual(await readVariant("starter", "index.html"), await readVariant("solution", "index.html"));

  const sources = JSON.parse(await readFile("content/sources.json", "utf8"));
  const ids = new Set();
  for (const source of sources) {
    assert.equal(ids.has(source.id), false, `来源编号重复：${source.id}`);
    ids.add(source.id);
    assert.ok(source.license && source.licenseUrl, `${source.id} 缺少许可`);
    for (const asset of source.assets) {
      assert.ok(existsSync(asset), `来源登记的资源不存在：${asset}`);
    }
  }
  assert.ok(ids.has("original-pr1-forest-letter-course"));
  assert.ok(ids.has("original-pr1-forest-letter-code"));
});

test("GPIOZero 可选依赖登记官方来源、许可、用途和实际使用文件", async () => {
  const sources = JSON.parse(await readFile("content/sources.json", "utf8"));
  const dependency = sources.find((source) => source.id === "third-party-gpiozero-optional-runtime");

  assert.ok(dependency, "缺少 GPIOZero 第三方依赖登记");
  assert.equal(dependency.kind, "third-party");
  assert.equal(dependency.dependencyName, "GPIOZero");
  assert.equal(dependency.sourceUrl, "https://github.com/gpiozero/gpiozero");
  assert.equal(dependency.officialDocumentation, "https://gpiozero.readthedocs.io/");
  assert.equal(dependency.license, "BSD 3-Clause");
  assert.equal(dependency.licenseUrl, "https://github.com/gpiozero/gpiozero/blob/main/LICENSE.rst");
  assert.ok(dependency.creator && dependency.purpose, "依赖必须登记作者和用途");
  assert.ok(dependency.usedBy.length > 0, "依赖必须列出使用它的文件");

  for (const file of dependency.usedBy) {
    assert.ok(existsSync(file), `依赖使用文件不存在：${file}`);
    assert.match(await readFile(file, "utf8"), /from gpiozero import/, `${file} 未实际导入 GPIOZero`);
  }
});
