const { testColors } = window.colorData;

function recognizeColor(color) {
  if (color.red >= 180 && color.green <= 150 && color.blue <= 160) {
    return "红色";
  }
  if (color.red <= 150 && color.green >= 150 && color.blue <= 190) {
    return "绿色";
  }
  if (color.red <= 120 && color.green <= 190 && color.blue >= 150) {
    return "蓝色";
  }
  if (color.red >= 180 && color.green >= 150 && color.blue <= 120) {
    return "黄色";
  }
  if (color.red >= 100 && color.blue >= 140 && color.blue > color.green) {
    return "紫色";
  }
  return "不知道";
}

let showOnlyErrors = false;

const resultSummary = document.querySelector("#result-summary");
const testResults = document.querySelector("#test-results");
const allCorrect = document.querySelector("#all-correct");
const runButton = document.querySelector("#run-tests");
const errorButton = document.querySelector("#toggle-errors");

function addAnswer(card, label, answer) {
  const line = document.createElement("span");
  line.textContent = `${label}：${answer}`;
  card.append(line);
}

function createTestCard(color, prediction) {
  const isCorrect = prediction === color.expected;
  const card = document.createElement("article");
  card.className = `test-card ${isCorrect ? "correct" : "wrong"}`;

  const sample = document.createElement("div");
  sample.className = "color-sample";
  sample.style.backgroundColor = `rgb(${color.red}, ${color.green}, ${color.blue})`;
  sample.setAttribute("aria-label", `${color.name}色块`);

  const content = document.createElement("div");
  content.className = "card-content";
  const heading = document.createElement("div");
  heading.className = "card-heading";
  const title = document.createElement("h3");
  title.textContent = color.name;
  const badge = document.createElement("span");
  badge.className = "result-badge";
  badge.textContent = isCorrect ? "答对" : "答错";
  heading.append(title, badge);

  const rgbValue = document.createElement("p");
  rgbValue.className = "rgb-value";
  rgbValue.textContent = `红 ${color.red} · 绿 ${color.green} · 蓝 ${color.blue}`;
  const answers = document.createElement("p");
  answers.className = "answers";
  addAnswer(answers, "标好答案", color.expected);
  addAnswer(answers, "识别器回答", prediction);

  content.append(heading, rgbValue, answers);
  card.append(sample, content);
  return card;
}

function runTests() {
  const results = testColors.map((color) => ({
    color,
    prediction: recognizeColor(color),
  }));
  const correctCount = results.filter((result) => result.prediction === result.color.expected).length;
  const errorCount = results.length - correctCount;
  resultSummary.textContent = `${results.length} 种测试颜色，答对 ${correctCount} 种，答错 ${errorCount} 种`;

  testResults.replaceChildren();
  for (const result of results) {
    const isCorrect = result.prediction === result.color.expected;
    if (showOnlyErrors && isCorrect) {
      continue;
    }
    testResults.append(createTestCard(result.color, result.prediction));
  }

  allCorrect.hidden = errorCount !== 0;
  errorButton.textContent = showOnlyErrors ? "显示全部" : "只看答错";
  errorButton.setAttribute("aria-pressed", String(showOnlyErrors));
}

runButton.addEventListener("click", () => {
  showOnlyErrors = false;
  runTests();
});

errorButton.addEventListener("click", () => {
  showOnlyErrors = !showOnlyErrors;
  runTests();
});

runTests();
