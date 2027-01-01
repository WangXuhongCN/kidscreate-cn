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
    slug: "rhyme-lab",
    script: "rhyme.js",
    courseSource: "original-pr5p-rhyme-lab-course",
    codeSource: "original-pr5p-rhyme-lab-code",
    ids: ["rhyme-select", "make-line", "made-line", "make-count", "line-input", "check-line", "check-result"],
  },
  {
    slug: "word-chain",
    script: "chain.js",
    courseSource: "original-pr5p-word-chain-course",
    codeSource: "original-pr5p-word-chain-code",
    ids: ["current-word", "current-player", "used-count", "score-0", "score-1", "player-0", "player-1", "goal", "history", "word-list", "message", "word-form", "word-input", "submit-word", "check-stuck", "restart"],
  },
];

class FakeElement {
  constructor(id) {
    this.id = id;
    this.listeners = new Map();
    this.children = [];
    this.textContent = "";
    this.value = "";
    this.disabled = false;
  }

  addEventListener(event, listener) {
    this.listeners.set(event, listener);
  }

  replaceChildren() {
    this.children = [];
  }

  append(child) {
    this.children.push(child);
  }
}

function runScript(script, ids) {
  const elements = new Map(ids.map((id) => [id, new FakeElement(id)]));
  const document = {
    querySelector(selector) {
      return elements.get(selector.slice(1)) ?? null;
    },
    createElement(tagName) {
      return new FakeElement(tagName);
    },
  };
  const context = vm.createContext({ document });
  vm.runInContext(script, context);

  return {
    elements,
    evaluate(expression) {
      return vm.runInContext(expression, context);
    },
    click(id) {
      const listener = elements.get(id).listeners.get("click");
      assert.equal(typeof listener, "function", `${id} 必须登记点击事件`);
      return listener();
    },
    change(id, value) {
      const element = elements.get(id);
      element.value = value;
      const listener = element.listeners.get("change");
      assert.equal(typeof listener, "function", `${id} 必须登记变更事件`);
      return listener();
    },
    submitWord(word) {
      const input = elements.get("word-input");
      input.value = word;
      const listener = elements.get("word-form").listeners.get("submit");
      assert.equal(typeof listener, "function", "词语表单必须登记提交事件");
      listener({ preventDefault() {} });
    },
  };
}

function projectDirectory(slug, variant) {
  return path.join("public", "projects", slug, variant);
}

async function readProject(slug, variant, file) {
  return readFile(path.join(projectDirectory(slug, variant), file), "utf8");
}

test("两个完整课程都有六步、理解检查、参考答案和自主挑战", async () => {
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

test("四个版本资源、页面元素、JavaScript 语法和许可登记齐全", async () => {
  const sources = JSON.parse(await readFile("content/sources.json", "utf8"));
  const registeredIds = new Set(sources.map((source) => source.id));

  for (const project of projects) {
    assert.ok(registeredIds.has(project.courseSource));
    assert.ok(registeredIds.has(project.codeSource));

    for (const variant of variants) {
      for (const file of ["index.html", "style.css", project.script]) {
        const filePath = path.join(projectDirectory(project.slug, variant), file);
        assert.ok(existsSync(filePath), `缺少 ${filePath}`);
        const source = await readFile(filePath, "utf8");
        assert.doesNotMatch(source, /(?:https?:)?\/\//, `${filePath} 不应引用外部资源`);
        assert.doesNotMatch(source, /\bfetch\s*\(|XMLHttpRequest|Math\.random\s*\(/, `${filePath} 不应联网或随机生成文本`);
      }

      const html = await readProject(project.slug, variant, "index.html");
      assert.match(html, /<html lang="zh-CN">/);
      assert.match(html, /<meta name="viewport"/);
      assert.match(html, new RegExp(`<script src="${project.script}" defer></script>`));
      for (const id of project.ids) assert.ok(html.includes(`id="${id}"`), `${project.slug}/${variant} 缺少 #${id}`);

      const scriptPath = path.join(projectDirectory(project.slug, variant), project.script);
      const syntax = spawnSync(process.execPath, ["--check", scriptPath], { encoding: "utf8" });
      assert.equal(syntax.status, 0, syntax.stderr);
    }

    assert.notEqual(
      await readProject(project.slug, "starter", project.script),
      await readProject(project.slug, "solution", project.script),
    );
  }

  for (const source of sources) {
    assert.ok(source.license && source.licenseUrl, `${source.id} 缺少许可`);
    for (const asset of source.assets) assert.ok(existsSync(asset), `登记资源不存在：${asset}`);
  }
});

test("押韵实验室按列表状态组装，切换韵脚后复用同一规则", async () => {
  for (const variant of variants) {
    const project = projects[0];
    const script = await readProject("rhyme-lab", variant, "rhyme.js");
    const lab = runScript(script, project.ids);
    const expectedGroupCount = variant === "solution" ? 3 : 2;
    assert.equal(lab.elements.get("rhyme-select").children.length, expectedGroupCount);

    lab.click("make-line");
    assert.equal(lab.elements.get("made-line").textContent, "晨风亲吻小窗。");
    assert.equal(lab.elements.get("line-input").value, "晨风亲吻小窗。");
    lab.click("make-line");
    assert.equal(lab.elements.get("made-line").textContent, "晚霞亲吻荷塘。");
    lab.click("make-line");
    const expectedThird = variant === "solution" ? "星光亲吻山岗。" : "月光亲吻山岗。";
    assert.equal(lab.elements.get("made-line").textContent, expectedThird);
    assert.equal(lab.elements.get("make-count").textContent, "已经组装 3 句");

    lab.change("rhyme-select", "ao");
    lab.click("make-line");
    assert.equal(lab.elements.get("made-line").textContent, "晨风绕过树梢。");
    assert.equal(lab.evaluate('inspectLine("晨风绕过树梢。").ok'), true);

    if (variant === "solution") {
      lab.change("rhyme-select", "ou");
      lab.click("make-line");
      assert.equal(lab.elements.get("made-line").textContent, "晚霞守护小舟。");
      assert.equal(lab.evaluate('inspectLine("晚霞守护小舟。").ok'), true);
      assert.equal(lab.evaluate('lab.rhymeGroups[0].endings.includes("稻香")'), true);
    } else {
      assert.equal(lab.evaluate('lab.rhymeGroups.some((group) => group.id === "ou")'), false);
    }
  }
});

test("押韵检查覆盖空、短、长、错误韵脚与连续标点", async () => {
  for (const variant of variants) {
    const project = projects[0];
    const script = await readProject("rhyme-lab", variant, "rhyme.js");
    const lab = runScript(script, project.ids);

    assert.match(lab.evaluate('inspectLine("   ").message'), /先写一句/);
    assert.match(lab.evaluate('inspectLine("小窗。").message'), /至少写 5 个/);
    assert.equal(lab.evaluate('inspectLine("  晨风亲吻小窗。！ ").ok'), true);
    assert.match(lab.evaluate('inspectLine("晨风亲吻小桥。").message'), /还没有对上 ang 韵/);
    assert.match(lab.evaluate('inspectLine("星".repeat(20) + "窗").message'), /20 个以内/);

    lab.elements.get("line-input").value = "晨风亲吻小桥。";
    lab.click("check-line");
    assert.match(lab.elements.get("check-result").textContent, /还没有对上/);
    lab.elements.get("line-input").value = "晨风亲吻小窗。";
    lab.click("check-line");
    assert.match(lab.elements.get("check-result").textContent, /检查通过/);
  }
});

test("词语接龙只为有效提交计分换队，重复和错误输入保持状态", async () => {
  for (const variant of variants) {
    const project = projects[1];
    const script = await readProject("word-chain", variant, "chain.js");
    const chain = runScript(script, project.ids);

    assert.equal(chain.evaluate("currentWord"), "天空");
    assert.equal(chain.evaluate("scores.join(',')"), "0,0");
    chain.submitWord("   ");
    assert.match(chain.elements.get("message").textContent, /先输入/);
    chain.submitWord("秘密");
    assert.match(chain.elements.get("message").textContent, /词表中没有/);
    chain.submitWord("打开");
    assert.match(chain.elements.get("message").textContent, /开头不是/);
    assert.equal(chain.evaluate("currentPlayer"), 0);
    assert.equal(chain.evaluate("scores.join(',')"), "0,0");

    chain.submitWord(" 空气 ");
    assert.equal(chain.evaluate("currentWord"), "空气");
    assert.equal(chain.evaluate("currentPlayer"), 1);
    assert.equal(chain.evaluate("scores.join(',')"), "1,0");
    assert.equal(chain.elements.get("score-0").textContent, 1);

    chain.submitWord("空气");
    assert.match(chain.elements.get("message").textContent, /已经用过/);
    chain.submitWord("天空");
    assert.match(chain.elements.get("message").textContent, /已经用过/);
    assert.equal(chain.evaluate("currentPlayer"), 1);
    assert.equal(chain.evaluate("scores.join(',')"), "1,0");

    chain.submitWord("气球");
    assert.equal(chain.evaluate("currentPlayer"), 0);
    assert.equal(chain.evaluate("scores.join(',')"), "1,1");
    assert.match(chain.elements.get("history").textContent, /空气；.+：气球/);
  }
});

test("词语接龙在目标分数停止，重新开始完整复位", async () => {
  const route = ["空气", "气球", "球拍", "拍打", "打开", "开门", "门口", "口头"];

  for (const variant of variants) {
    const project = projects[1];
    const script = await readProject("word-chain", variant, "chain.js");
    const chain = runScript(script, project.ids);
    const goal = chain.evaluate("game.goal");
    assert.equal(goal, variant === "solution" ? 4 : 3);

    for (const word of route) {
      if (!chain.evaluate("finished")) chain.submitWord(word);
    }

    assert.equal(chain.evaluate("finished"), true);
    assert.equal(chain.evaluate("winner"), 0);
    assert.equal(chain.evaluate(`scores[0]`), goal);
    assert.equal(chain.elements.get("word-input").disabled, true);
    assert.equal(chain.elements.get("submit-word").disabled, true);
    const finalWord = chain.evaluate("currentWord");
    const finalScores = chain.evaluate("scores.join(',')");
    chain.submitWord("头发");
    assert.match(chain.elements.get("message").textContent, /已经结束/);
    assert.equal(chain.evaluate("currentWord"), finalWord);
    assert.equal(chain.evaluate("scores.join(',')"), finalScores);

    chain.click("restart");
    assert.equal(chain.evaluate("finished"), false);
    assert.equal(chain.evaluate("winner === null"), true);
    assert.equal(chain.evaluate("currentWord"), "天空");
    assert.equal(chain.evaluate("currentPlayer"), 0);
    assert.equal(chain.evaluate("scores.join(',')"), "0,0");
    assert.equal(chain.evaluate("usedWords.join(',')"), "天空");
    assert.equal(chain.elements.get("word-input").disabled, false);
  }
});

test("默认 3 分目标在打开后终止并拒绝开门和门铃", async () => {
  const project = projects[1];
  const starter = await readProject("word-chain", "starter", "chain.js");
  const script = starter.replace(
    '    "饭盒", "盒子", "生活", "活动", "动物",\n',
    '    "饭盒", "盒子", "生活", "活动", "动物", "门铃", "铃声", "声音", "音乐",\n',
  );
  assert.notEqual(script, starter, "测试必须加入步骤 3 的四个词");
  const chain = runScript(script, project.ids);

  for (const word of ["空气", "气球", "球拍", "拍打", "打开"]) chain.submitWord(word);
  assert.equal(chain.evaluate("currentWord"), "打开");
  assert.equal(chain.evaluate("scores.join(',')"), "3,2");
  assert.equal(chain.evaluate("finished"), true);
  assert.equal(chain.elements.get("word-input").disabled, true);

  for (const word of ["开门", "门铃"]) {
    chain.submitWord(word);
    assert.match(chain.elements.get("message").textContent, /已经结束/);
    assert.equal(chain.evaluate("currentWord"), "打开");
    assert.equal(chain.evaluate("scores.join(',')"), "3,2");
  }
});

test("课程先改成 4 分后可完整验证打开到开门再到门铃", async () => {
  const project = projects[1];
  const content = await readFile("src/content/projects/word-chain.mdx", "utf8");
  const goalStep = content.indexOf("### 步骤 2：改变目标分数");
  const wordsStep = content.indexOf("### 步骤 3：给词表增加一条新支路");
  assert.ok(goalStep >= 0 && wordsStep > goalStep, "课程必须先提高目标，再执行新增词路线");
  assert.match(content, /提交“打开”后比分是 3:2，本轮还没有结束/);

  const starter = await readProject("word-chain", "starter", "chain.js");
  const script = starter
    .replace("goal: 3,", "goal: 4,")
    .replace(
      '    "饭盒", "盒子", "生活", "活动", "动物",\n',
      '    "饭盒", "盒子", "生活", "活动", "动物", "门铃", "铃声", "声音", "音乐",\n',
    );
  assert.match(script, /goal: 4,/);
  assert.match(script, /"动物", "门铃", "铃声", "声音", "音乐"/);
  const chain = runScript(script, project.ids);

  for (const word of ["空气", "气球", "球拍", "拍打", "打开"]) chain.submitWord(word);
  assert.equal(chain.evaluate("currentWord"), "打开");
  assert.equal(chain.evaluate("scores.join(',')"), "3,2");
  assert.equal(chain.evaluate("finished"), false);

  chain.submitWord("开门");
  assert.equal(chain.evaluate("currentWord"), "开门");
  assert.equal(chain.evaluate("scores.join(',')"), "3,3");
  assert.equal(chain.evaluate("finished"), false);

  chain.submitWord("门铃");
  assert.equal(chain.evaluate("currentWord"), "门铃");
  assert.equal(chain.evaluate("scores.join(',')"), "4,3");
  assert.equal(chain.evaluate("finished"), true);
  assert.equal(chain.elements.get("submit-word").disabled, true);
});

test("无词可接同时检查首尾和已用状态，参考版新增词可实际使用", async () => {
  for (const variant of variants) {
    const project = projects[1];
    const script = await readProject("word-chain", variant, "chain.js");
    const chain = runScript(script, project.ids);

    const initialChoices = chain.evaluate("findAvailableWords().join(',')");
    assert.equal(initialChoices, "空气");
    chain.click("check-stuck");
    assert.equal(chain.evaluate("finished"), false);
    assert.equal(chain.evaluate("currentPlayer"), 0);
    assert.equal(chain.evaluate("scores.join(',')"), "0,0");

    chain.evaluate("game.goal = 99");
    const deadEndRoute = ["空气", "气球", "球拍", "拍打", "打开", "开门", "门口", "口头", "头发", "发卡", "卡片"];
    for (const word of deadEndRoute) {
      assert.equal(chain.evaluate(`playWord(${JSON.stringify(word)}).ok`), true, `${variant} 无法提交 ${word}`);
    }
    assert.equal(chain.evaluate("currentWord"), "卡片");
    assert.equal(chain.evaluate("findAvailableWords().length"), 0);
    chain.click("check-stuck");
    assert.equal(chain.evaluate("finished"), true);
    assert.equal(chain.evaluate("winner === null"), true);
    assert.match(chain.elements.get("message").textContent, /平和结束/);

    if (variant === "solution") {
      chain.click("restart");
      for (const word of ["空气", "气球", "球拍", "拍打", "打开", "开门"]) chain.submitWord(word);
      assert.equal(chain.evaluate('game.words.includes("门铃")'), true);
      assert.equal(chain.evaluate('playWord("门铃").ok'), true);
      assert.equal(chain.evaluate("currentWord"), "门铃");
    }
  }
});
