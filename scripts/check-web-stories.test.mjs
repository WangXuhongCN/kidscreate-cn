import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";
import vm from "node:vm";

const projects = [
  { slug: "responsive-moon", script: "moon.js", challenge: "会回应的新角色" },
  { slug: "mood-radio", script: "radio.js", challenge: "增加第四种心情" },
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
  constructor() {
    this.dataset = {};
    this.listeners = new Map();
    this.textContent = "";
    this.value = "";
  }

  addEventListener(event, listener) {
    this.listeners.set(event, listener);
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
    },
  };
}

function runMoon(html, script, wish) {
  const { document, elements } = makeDocument(html, ["wish-form", "wish", "wish-echo", "moon-reply"]);
  vm.runInNewContext(script, { document });

  const form = elements.get("wish-form");
  const submit = form.listeners.get("submit");
  assert.equal(typeof submit, "function", "月亮作品必须登记表单提交事件");
  elements.get("wish").value = wish;
  let defaultPrevented = false;
  submit({ preventDefault() { defaultPrevented = true; } });

  return {
    defaultPrevented,
    echo: elements.get("wish-echo").textContent,
    reply: elements.get("moon-reply").textContent,
  };
}

function runMoodRadio(html, script) {
  const ids = [
    "mood-state",
    "program",
    "host-reply",
    "radio-message",
    "mood-happy",
    "mood-tired",
    "mood-encourage",
  ];
  const { document, elements } = makeDocument(html, ids);
  vm.runInNewContext(script, { document });

  const moods = [
    { button: "mood-happy", state: "开心", color: "happy" },
    { button: "mood-tired", state: "有点累", color: "tired" },
    { button: "mood-encourage", state: "需要鼓励", color: "encourage" },
    { button: "mood-happy", state: "开心", color: "happy" },
  ];
  const results = [];
  for (const mood of moods) {
    const click = elements.get(mood.button).listeners.get("click");
    assert.equal(typeof click, "function", `${mood.button} 必须登记点击事件`);
    click();
    const result = {
      state: elements.get("mood-state").textContent,
      program: elements.get("program").textContent,
      reply: elements.get("host-reply").textContent,
      color: elements.get("radio-message").dataset.mood,
    };
    assert.equal(result.state, mood.state, "状态应记住最近一次选择");
    assert.equal(result.color, mood.color, "条件分支应切换对应颜色");
    assert.ok(result.program.length > 0);
    assert.ok(result.reply.length > 0);
    results.push(result);
  }

  assert.equal(new Set(results.slice(0, 3).map((result) => result.program)).size, 3, "三种心情应有不同节目");
  assert.equal(new Set(results.slice(0, 3).map((result) => result.reply)).size, 3, "三种心情应有不同回应");
  assert.deepEqual(results[0], results[3], "切回开心后应恢复开心分支");
}

test("两个完整课程都有六步学习路径、理解检查和自主挑战", async () => {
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
      assert.ok(existsSync(path.join(projectDirectory(project.slug), variant, "index.html")));
    }
  }
});

test("月亮两套作品均能通过提交事件回应用户输入", async () => {
  const replies = [];
  for (const variant of variants) {
    const scriptPath = path.join(projectDirectory("responsive-moon"), variant, "moon.js");
    const syntax = spawnSync(process.execPath, ["--check", scriptPath], { encoding: "utf8" });
    assert.equal(syntax.status, 0, syntax.stderr);

    const html = await readVariant("responsive-moon", variant, "index.html");
    const script = await readVariant("responsive-moon", variant, "moon.js");
    const first = runMoon(html, script, "想给星星唱歌");
    const second = runMoon(html, script, "想和朋友去野餐");
    assert.equal(first.defaultPrevented, true);
    assert.ok(first.echo.includes("想给星星唱歌"));
    assert.ok(first.reply.includes("想给星星唱歌"));
    assert.ok(second.reply.includes("想和朋友去野餐"));
    assert.notEqual(first.reply, second.reply, "回应应随输入改变");
    replies.push(first.reply);
  }
  assert.notEqual(replies[0], replies[1], "参考作品应使用原创的不同回应");
});

test("电台两套作品均能保存状态并执行三个条件分支", async () => {
  const scripts = [];
  for (const variant of variants) {
    const scriptPath = path.join(projectDirectory("mood-radio"), variant, "radio.js");
    const syntax = spawnSync(process.execPath, ["--check", scriptPath], { encoding: "utf8" });
    assert.equal(syntax.status, 0, syntax.stderr);

    const html = await readVariant("mood-radio", variant, "index.html");
    const script = await readVariant("mood-radio", variant, "radio.js");
    assert.match(script, /let currentMood/);
    assert.match(script, /if \(currentMood === "开心"\)/);
    assert.match(script, /else if \(currentMood === "有点累"\)/);
    assert.match(script, /else if \(currentMood === "需要鼓励"\)/);
    runMoodRadio(html, script);
    scripts.push(script);
  }
  assert.notEqual(scripts[0], scripts[1], "参考作品应有不同的节目与回应");
});

test("本章来源登记完整，起始版和参考版不是同一文件", async () => {
  const sources = JSON.parse(await readFile("content/sources-pr5a-web-stories.json", "utf8"));
  const expectedIds = new Set([
    "original-pr5a-responsive-moon-course",
    "original-pr5a-responsive-moon-code",
    "original-pr5a-mood-radio-course",
    "original-pr5a-mood-radio-code",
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
