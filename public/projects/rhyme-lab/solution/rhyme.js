const lab = {
  subjects: ["晨风", "晚霞", "星光"],
  minimumLength: 5,
  maximumLength: 20,
  rhymeGroups: [
    {
      id: "ang",
      label: "ang 韵",
      verb: "亲吻",
      endings: ["小窗", "荷塘", "山岗", "稻香"],
    },
    {
      id: "ao",
      label: "ao 韵",
      verb: "绕过",
      endings: ["树梢", "小桥", "花苞"],
    },
    {
      id: "ou",
      label: "ou 韵",
      verb: "守护",
      endings: ["小舟", "渡口", "海鸥"],
    },
  ],
};

let selectedGroupId = lab.rhymeGroups[0].id;
let subjectIndex = 0;
let endingIndex = 0;
let madeCount = 0;

const rhymeSelect = document.querySelector("#rhyme-select");
const makeButton = document.querySelector("#make-line");
const madeLine = document.querySelector("#made-line");
const makeCount = document.querySelector("#make-count");
const lineInput = document.querySelector("#line-input");
const checkButton = document.querySelector("#check-line");
const checkResult = document.querySelector("#check-result");

function selectedGroup() {
  return lab.rhymeGroups.find((group) => group.id === selectedGroupId);
}

function cleanEnding(text) {
  return text.trim().replace(/[，。！？、；：,.!?;:\s]+$/u, "");
}

function lastCharacter(text) {
  return Array.from(cleanEnding(text)).at(-1) ?? "";
}

function acceptsEnding(text, group) {
  const ending = lastCharacter(text);
  return group.endings.some((candidate) => lastCharacter(candidate) === ending);
}

function inspectLine(text, group = selectedGroup()) {
  const cleaned = cleanEnding(text);
  const length = Array.from(cleaned).length;

  if (length === 0) {
    return { ok: false, message: "先写一句诗，再来检查。" };
  }
  if (length < lab.minimumLength) {
    return { ok: false, message: `去掉句尾标点后只有 ${length} 个字符，请至少写 ${lab.minimumLength} 个。` };
  }
  if (length > lab.maximumLength) {
    return { ok: false, message: `这句有 ${length} 个字符，请缩短到 ${lab.maximumLength} 个以内。` };
  }
  if (!acceptsEnding(cleaned, group)) {
    const examples = group.endings.map((ending) => lastCharacter(ending)).join("、");
    return { ok: false, message: `句尾是“${lastCharacter(cleaned)}”，还没有对上 ${group.label}。本组可以试试：${examples}。` };
  }
  return { ok: true, message: `检查通过：“${lastCharacter(cleaned)}”对上了 ${group.label}。这也是你自己组织出来的句子。` };
}

function composeLine() {
  const group = selectedGroup();
  const subject = lab.subjects[subjectIndex % lab.subjects.length];
  const ending = group.endings[endingIndex % group.endings.length];
  const line = `${subject}${group.verb}${ending}。`;

  subjectIndex += 1;
  endingIndex += 1;
  madeCount += 1;
  madeLine.textContent = line;
  makeCount.textContent = `已经组装 ${madeCount} 句`;
  lineInput.value = line;
  checkResult.textContent = "可以原样检查，也可以先改成自己的句子。";
  return line;
}

function renderOptions() {
  rhymeSelect.replaceChildren();
  for (const group of lab.rhymeGroups) {
    const option = document.createElement("option");
    option.value = group.id;
    option.textContent = `${group.label}：${group.endings.join("、")}`;
    rhymeSelect.append(option);
  }
  rhymeSelect.value = selectedGroupId;
}

rhymeSelect.addEventListener("change", () => {
  selectedGroupId = rhymeSelect.value;
  endingIndex = 0;
  checkResult.textContent = `已经换成${selectedGroup().label}，请检查新的句尾。`;
});

makeButton.addEventListener("click", composeLine);

checkButton.addEventListener("click", () => {
  const result = inspectLine(lineInput.value);
  checkResult.textContent = result.message;
});

renderOptions();
