const questionText = "课间想先读故事，还是先做运动？";
const choiceA = "读故事";
const choiceB = "做运动";

const counts = { a: 0, b: 0 };
const question = document.querySelector("#question");
const choiceAButton = document.querySelector("#choice-a-button");
const choiceBButton = document.querySelector("#choice-b-button");
const choiceALabel = document.querySelector("#choice-a-label");
const choiceBLabel = document.querySelector("#choice-b-label");
const choiceACount = document.querySelector("#choice-a-count");
const choiceBCount = document.querySelector("#choice-b-count");
const totalCount = document.querySelector("#total-count");
const resetButton = document.querySelector("#reset-button");
const status = document.querySelector("#status");

function choiceName(choice) {
  return choice === "a" ? choiceA : choiceB;
}

function render() {
  question.textContent = questionText;
  choiceAButton.textContent = `投给${choiceA}`;
  choiceBButton.textContent = `投给${choiceB}`;
  choiceALabel.textContent = choiceA;
  choiceBLabel.textContent = choiceB;
  choiceACount.textContent = counts.a;
  choiceBCount.textContent = counts.b;
  totalCount.textContent = counts.a + counts.b;
}

function vote(choice) {
  counts[choice] += 1;
  render();
  status.textContent = `已记录一票：${choiceName(choice)}。`;
}

function resetVotes() {
  counts.a = 0;
  counts.b = 0;
  render();
  status.textContent = "票数已清零，可以开始新一轮投票。";
}

choiceAButton.addEventListener("click", () => vote("a"));
choiceBButton.addEventListener("click", () => vote("b"));
resetButton.addEventListener("click", resetVotes);
render();
