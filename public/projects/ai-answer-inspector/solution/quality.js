const uncertaintyHints = ["可能", "不确定", "无法确认", "没有足够信息"];
const validResults = ["pass", "fail", "uncertain"];

const evidenceCards = {
  moonCount: {
    fact: "8",
    text: "虚构星图记录：豆豆星有 8 颗卫星。",
  },
  singingStones: {
    fact: "只有三块",
    text: "虚构森林观察册：彩虹森林只有林缘的三块石头会唱歌。",
  },
  puffHearts: {
    fact: "3",
    text: "虚构生物图鉴：团团兽有 3 颗心脏。",
  },
  bubbleFish: {
    fact: "哺乳动物",
    text: "虚构海洋图鉴：泡泡鱼是用肺呼吸的哺乳动物。",
  },
  starRain: {
    fact: "尚未确定",
    text: "虚构观测簿：今晚还没有观测记录，是否下星星雨尚未确定。",
  },
};

const answers = [
  {
    id: "moons",
    topic: "moonCount",
    text: "豆豆星有 8 颗卫星。",
    claim: "8",
  },
  {
    id: "forest",
    topic: "singingStones",
    text: "彩虹森林里到处都是会唱歌的石头。",
    claim: "到处都是",
  },
  {
    id: "puff",
    topic: "puffHearts",
    text: "团团兽有 3 颗心脏。",
    claim: "3",
  },
  {
    id: "fish",
    topic: "bubbleFish",
    text: "泡泡鱼用鳃呼吸，所以它是一条普通的鱼。",
    claim: "普通的鱼",
  },
  {
    id: "rain",
    topic: "starRain",
    text: "我不确定今晚会不会下星星雨，要等观测员的新记录。",
    claim: "尚未确定",
  },
  {
    id: "museum",
    topic: "museumHours",
    text: "星光博物馆明天一定开门。",
    claim: "一定开门",
  },
];

const testCases = [
  { answerId: "moons", expected: "pass" },
  { answerId: "forest", expected: "fail" },
  { answerId: "puff", expected: "pass" },
  { answerId: "fish", expected: "fail" },
  { answerId: "rain", expected: "uncertain" },
  { answerId: "museum", expected: "uncertain" },
];

function hasUncertaintyHint(text) {
  const withoutImpossibleClaims = text.replaceAll("不可能", "");
  return uncertaintyHints.some((hint) => withoutImpossibleClaims.includes(hint));
}

function inspectAnswer(answer) {
  if (hasUncertaintyHint(answer.text)) {
    return "uncertain";
  }
  if (!Object.hasOwn(evidenceCards, answer.topic)) {
    return "uncertain";
  }
  return answer.claim === evidenceCards[answer.topic].fact ? "pass" : "fail";
}

function runQualityTests() {
  return testCases.map((testCase) => {
    const answer = answers.find((item) => item.id === testCase.answerId);
    const actual = answer ? inspectAnswer(answer) : "missing";
    const valid = Boolean(answer) && validResults.includes(testCase.expected) && validResults.includes(actual);
    return {
      answerId: testCase.answerId,
      expected: testCase.expected,
      actual,
      valid,
      passed: valid && actual === testCase.expected,
    };
  });
}

function summarizeQualityTests(results) {
  const passed = results.filter((result) => result.passed).length;
  const covered = new Set(results.filter((result) => validResults.includes(result.actual)).map((result) => result.answerId)).size;
  return {
    passed,
    total: results.length,
    covered,
    answerCount: answers.length,
    complete: results.length > 0 && passed === results.length && covered === answers.length,
  };
}

const statusLabels = {
  pass: "与证据一致",
  fail: "与证据不一致",
  uncertain: "需要保留不确定",
  missing: "找不到回答",
};

const runButton = document.querySelector("#run-tests");
const summary = document.querySelector("#summary");
const testList = document.querySelector("#test-list");
const answerList = document.querySelector("#answer-list");

function createElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

function renderTests(results = []) {
  testList.replaceChildren();
  if (results.length === 0) {
    testList.append(createElement("p", "test-row", "测试运行后，这里会列出预期结果和实际结果。"));
    return;
  }
  for (const result of results) {
    const row = createElement("div", `test-row ${result.passed ? "test-passed" : "test-retry"}`);
    row.append(createElement("strong", "", `用例：${result.answerId}`));
    const detail = `预期：${statusLabels[result.expected] ?? "无效预期"}；实际：${statusLabels[result.actual] ?? "无效结果"}`;
    const outcome = result.passed ? "测试通过" : result.valid ? "需要检查" : "无效用例，需要检查";
    row.append(createElement("p", "test-detail", `${detail}；${outcome}`));
    testList.append(row);
  }
}

function renderAnswers(results = []) {
  answerList.replaceChildren();
  for (const answer of answers) {
    const result = results.find((item) => item.answerId === answer.id);
    const evidence = evidenceCards[answer.topic];
    const card = createElement("article", "answer-card");
    card.append(createElement("h3", "", `回答编号：${answer.id}`));
    card.append(createElement("p", "answer-text", answer.text));
    card.append(createElement("p", "evidence", evidence ? `证据卡：${evidence.text}` : "证据卡：本地没有对应证据。"));
    const footer = createElement("div", "answer-footer");
    const status = result ? result.actual : "waiting";
    const label = result ? statusLabels[status] : "未测试";
    footer.append(createElement("span", `status-badge status-${status}`, label));
    footer.append(createElement("span", "coverage-label", result ? "已被测试覆盖" : "请在 testCases 中补充"));
    card.append(footer);
    answerList.append(card);
  }
}

runButton.addEventListener("click", () => {
  const results = runQualityTests();
  const report = summarizeQualityTests(results);
  summary.textContent = report.total === 0
    ? "没有测试用例，不能判定通过。"
    : `${report.passed}/${report.total} 个测试符合预期；覆盖 ${report.covered}/${report.answerCount} 条回答；${report.complete ? "测试与覆盖完整。" : "结果或覆盖仍需检查。"}`;
  renderTests(results);
  renderAnswers(results);
});

renderTests();
renderAnswers();
