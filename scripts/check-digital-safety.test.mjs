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
    slug: "personal-info-guard",
    script: "guard.js",
    courseSourceId: "original-pr5l-personal-info-guard-course",
    codeSourceId: "original-pr5l-personal-info-guard-code",
  },
  {
    slug: "ai-answer-inspector",
    script: "quality.js",
    courseSourceId: "original-pr5l-ai-answer-inspector-course",
    codeSourceId: "original-pr5l-ai-answer-inspector-code",
  },
];

const variants = ["starter", "solution"];

function projectDirectory(slug) {
  return path.join("public/projects", slug);
}

async function readProjectFile(slug, variant, file) {
  return readFile(path.join(projectDirectory(slug), variant, file), "utf8");
}

async function loadLogic(slug, variant, script, exports) {
  const source = await readProjectFile(slug, variant, script);
  const marker = "const runButton = document.querySelector";
  assert.ok(source.includes(marker), `${slug}/${variant} 缺少页面连接边界`);
  const logic = source.split(marker)[0];
  const context = vm.createContext({});
  vm.runInContext(`${logic}\nglobalThis.exportedLogic = { ${exports.join(", ")} };`, context);
  return context.exportedLogic;
}

test("两个完整课程都有六步路径、理解检查、自主挑战和虚构数据声明", async () => {
  for (const project of projects) {
    const content = await readFile(`src/content/projects/${project.slug}.mdx`, "utf8");
    for (const field of ["ageMin", "ageMax", "durationMinutes", "learningGoals", "tools", "resources", "sourceId"]) {
      assert.match(content, new RegExp(`^${field}:`, "m"), `${project.slug} 缺少字段 ${field}`);
    }
    for (const heading of ["最后会做出什么", "准备什么", "起始文件", "六个短步骤", "理解检查", "参考答案", "再创作挑战", "来源与许可"]) {
      assert.ok(content.includes(heading), `${project.slug} 缺少章节 ${heading}`);
    }
    const steps = [...content.matchAll(/^### 步骤 ([1-6])：/gm)].map((match) => Number(match[1]));
    assert.deepEqual(steps, [1, 2, 3, 4, 5, 6]);
    assert.match(content, /虚构/);
    assert.match(content, /不调用外部 AI|不会要求或收集/);
    assert.match(content, /\[先打开起始作品\]\(starter\/\)/);
    assert.match(content, /\[打开参考答案\]\(solution\/\)/);
  }
});

test("四套原生作品资源齐全，不采集输入、不访问外部服务", async () => {
  for (const project of projects) {
    for (const variant of variants) {
      const requiredFiles = ["index.html", "style.css", project.script];
      for (const file of requiredFiles) {
        const filePath = path.join(projectDirectory(project.slug), variant, file);
        assert.ok(existsSync(filePath), `${project.slug}/${variant} 缺少 ${file}`);
        const source = await readFile(filePath, "utf8");
        assert.doesNotMatch(source, /(?:https?:)?\/\//, `${filePath} 不应引用外部资源`);
        assert.doesNotMatch(source, /<\s*(?:input|textarea|select)\b/i, `${filePath} 不应采集输入`);
        assert.doesNotMatch(source, /\b(?:fetch|XMLHttpRequest|sendBeacon|localStorage|sessionStorage)\b/, `${filePath} 不应联网或持久化数据`);
      }

      const html = await readProjectFile(project.slug, variant, "index.html");
      assert.match(html, /<html lang="zh-CN">/);
      assert.match(html, /<meta name="viewport"/);
      assert.match(html, new RegExp(`<script src="${project.script}" defer></script>`));
      assert.match(html, /虚构/);
      assert.match(html, /没有输入框/);

      const syntax = spawnSync(process.execPath, ["--check", path.join(projectDirectory(project.slug), variant, project.script)], { encoding: "utf8" });
      assert.equal(syntax.status, 0, syntax.stderr);
    }
    assert.notEqual(
      await readProjectFile(project.slug, "starter", project.script),
      await readProjectFile(project.slug, "solution", project.script),
      `${project.slug} 参考逻辑应与起始逻辑不同`,
    );
  }
});

test("两个 ZIP 下载包包含且仅包含最新起始文件", async () => {
  for (const project of projects) {
    const archivePath = path.join(projectDirectory(project.slug), "downloads", `${project.slug}-starter.zip`);
    const entries = unzipSync(await readFile(archivePath));
    const files = ["index.html", "style.css", project.script];
    assert.deepEqual(Object.keys(entries).sort(), files.map((file) => `starter/${file}`).sort());
    for (const file of files) {
      assert.deepEqual(
        Buffer.from(entries[`starter/${file}`]),
        await readFile(path.join(projectDirectory(project.slug), "starter", file)),
        `${project.slug} 下载包中的 ${file} 已过期`,
      );
    }
  }
});

test("守门员起始版暴露缺失规则，参考版通过全部十四条规则测试", async () => {
  const exports = ["publicTypes", "protectedTypes", "messages", "getDecision", "checkRules"];
  const starter = await loadLogic("personal-info-guard", "starter", "guard.js", exports);
  const solution = await loadLogic("personal-info-guard", "solution", "guard.js", exports);

  assert.equal(starter.checkRules().length, 14);
  assert.equal(starter.checkRules().filter((result) => result.passed).length, 5);
  assert.equal(starter.getDecision({ type: "name" }), "share");
  assert.equal(starter.getDecision({ type: "neverSeen" }), "share");

  const results = solution.checkRules();
  assert.equal(results.length, 14);
  assert.ok(results.every((result) => result.passed), "参考版所有虚构消息都应符合预期");
  for (const type of ["name", "school", "address", "location", "contact", "photo", "password", "verification"]) {
    assert.equal(solution.getDecision({ type }), "stop", `${type} 必须受到保护`);
  }
  for (const type of ["game", "book", "weather", "hobby", "joke"]) {
    assert.equal(solution.getDecision({ type }), "share", `${type} 是练习中的可分享类型`);
  }
  assert.equal(solution.getDecision({ type: "neverSeen" }), "ask", "未知类型不能默认放行");

  solution.protectedTypes.push("game");
  assert.equal(solution.getDecision({ type: "game" }), "stop", "保护分支必须优先于公开分支");
});

test("质检员参考版覆盖全部回答，并区分事实错误与两类不确定边界", async () => {
  const exports = ["uncertaintyHints", "evidenceCards", "answers", "testCases", "inspectAnswer", "runQualityTests"];
  const starter = await loadLogic("ai-answer-inspector", "starter", "quality.js", exports);
  const solution = await loadLogic("ai-answer-inspector", "solution", "quality.js", exports);

  assert.equal(starter.runQualityTests().length, 2);
  assert.ok(starter.runQualityTests().every((result) => result.passed));

  const results = solution.runQualityTests();
  assert.equal(results.length, 6);
  assert.ok(results.every((result) => result.passed), "参考版全部测试用例都应通过");
  assert.deepEqual(
    Array.from(new Set(results.map((result) => result.answerId))).sort(),
    Array.from(solution.answers, (answer) => answer.id).sort(),
    "每条虚构回答都必须有测试覆盖",
  );

  const answerById = (id) => solution.answers.find((answer) => answer.id === id);
  assert.equal(solution.inspectAnswer(answerById("moons")), "pass");
  assert.equal(solution.inspectAnswer(answerById("forest")), "fail");
  assert.equal(solution.inspectAnswer(answerById("rain")), "uncertain", "不确定提示词应优先被识别");
  assert.equal(solution.inspectAnswer(answerById("museum")), "uncertain", "缺少证据时不能给出确定判断");
  assert.equal(solution.inspectAnswer({ topic: "newTopic", text: "没有提示词的虚构回答", claim: "未知" }), "uncertain");

  solution.testCases.push({ answerId: "not-there", expected: "pass" });
  const missing = solution.runQualityTests().at(-1);
  assert.equal(missing.actual, "missing");
  assert.equal(missing.passed, false, "不存在的回答编号必须让测试失败");
});

test("四个新增来源编号和全部登记资源有效", async () => {
  const sources = JSON.parse(await readFile("content/sources.json", "utf8"));
  const sourceById = new Map(sources.map((source) => [source.id, source]));
  for (const project of projects) {
    for (const id of [project.courseSourceId, project.codeSourceId]) {
      const source = sourceById.get(id);
      assert.ok(source, `缺少来源登记 ${id}`);
      assert.ok(source.license && source.licenseUrl);
      assert.ok(source.assets.length > 0);
      for (const asset of source.assets) {
        assert.ok(existsSync(asset), `来源登记的资源不存在：${asset}`);
      }
    }
  }
});
