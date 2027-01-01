const game = {
  players: ["星星队", "月亮队"],
  startWord: "天空",
  goal: 4,
  words: [
    "天空", "空气", "气球", "球拍", "拍打", "打开", "开门", "门口",
    "口头", "头发", "发卡", "卡片", "花朵", "云朵", "大米", "米饭",
    "饭盒", "盒子", "生活", "活动", "动物", "门铃", "铃声", "声音", "音乐",
  ],
};

let currentWord = game.startWord;
let currentPlayer = 0;
let usedWords = [game.startWord];
let scores = [0, 0];
let history = [`起始词：${game.startWord}`];
let finished = false;
let winner = null;

const currentWordElement = document.querySelector("#current-word");
const currentPlayerElement = document.querySelector("#current-player");
const usedCountElement = document.querySelector("#used-count");
const scoreElements = [document.querySelector("#score-0"), document.querySelector("#score-1")];
const playerElements = [document.querySelector("#player-0"), document.querySelector("#player-1")];
const goalElement = document.querySelector("#goal");
const historyElement = document.querySelector("#history");
const wordListElement = document.querySelector("#word-list");
const messageElement = document.querySelector("#message");
const wordForm = document.querySelector("#word-form");
const wordInput = document.querySelector("#word-input");
const submitButton = document.querySelector("#submit-word");
const stuckButton = document.querySelector("#check-stuck");
const restartButton = document.querySelector("#restart");

function lastCharacter(word) {
  return Array.from(word).at(-1) ?? "";
}

function firstCharacter(word) {
  return Array.from(word)[0] ?? "";
}

function findAvailableWords(word = currentWord) {
  return game.words.filter((candidate) => {
    return !usedWords.includes(candidate) && firstCharacter(candidate) === lastCharacter(word);
  });
}

function validateWord(rawText) {
  if (finished) {
    return { ok: false, message: "本轮已经结束，请按“重新开始”再玩。" };
  }

  const word = rawText.trim();
  if (!word) {
    return { ok: false, message: "先输入一个词，再提交。" };
  }
  if (!game.words.includes(word)) {
    return { ok: false, message: `词表中没有“${word}”，请从本局词表里选择。` };
  }
  if (usedWords.includes(word)) {
    return { ok: false, message: `“${word}”已经用过，本轮不能重复。` };
  }

  const expected = lastCharacter(currentWord);
  if (firstCharacter(word) !== expected) {
    return { ok: false, message: `“${word}”的开头不是“${expected}”，分数和回合都不变。` };
  }
  return { ok: true, word };
}

function render() {
  currentWordElement.textContent = currentWord;
  currentPlayerElement.textContent = game.players[currentPlayer];
  usedCountElement.textContent = `已经使用 ${usedWords.length} 个词`;
  goalElement.textContent = game.goal;
  historyElement.textContent = history.join("；");
  wordListElement.textContent = game.words.join("、");
  wordInput.disabled = finished;
  submitButton.disabled = finished;
  stuckButton.disabled = finished;

  for (let index = 0; index < game.players.length; index += 1) {
    scoreElements[index].textContent = scores[index];
    playerElements[index].textContent = game.players[index];
  }
}

function playWord(rawText) {
  const result = validateWord(rawText);
  if (!result.ok) {
    messageElement.textContent = result.message;
    return result;
  }

  const word = result.word;
  usedWords.push(word);
  history.push(`${game.players[currentPlayer]}：${word}`);
  scores[currentPlayer] += 1;
  currentWord = word;
  wordInput.value = "";

  if (scores[currentPlayer] >= game.goal) {
    finished = true;
    winner = currentPlayer;
    messageElement.textContent = `${game.players[currentPlayer]}先得到 ${game.goal} 分，本轮完成！按“重新开始”可以再玩。`;
  } else {
    currentPlayer = 1 - currentPlayer;
    messageElement.textContent = `接龙成功！现在轮到${game.players[currentPlayer]}接“${currentWord}”。`;
  }

  render();
  return { ok: true, word, finished };
}

function checkStuck() {
  if (finished) {
    messageElement.textContent = "本轮已经结束，请重新开始。";
    return [];
  }

  const choices = findAvailableWords();
  if (choices.length > 0) {
    messageElement.textContent = `还有 ${choices.length} 个词可以接，例如“${choices[0]}”。本轮继续，仍由${game.players[currentPlayer]}提交。`;
    return choices;
  }

  finished = true;
  winner = null;
  messageElement.textContent = `词表中没有能接“${currentWord}”的新词，本轮平和结束。`;
  render();
  return [];
}

function restartGame() {
  currentWord = game.startWord;
  currentPlayer = 0;
  usedWords = [game.startWord];
  scores = [0, 0];
  history = [`起始词：${game.startWord}`];
  finished = false;
  winner = null;
  wordInput.value = "";
  messageElement.textContent = `请${game.players[0]}先接“${game.startWord}”。`;
  render();
}

wordForm.addEventListener("submit", (event) => {
  event.preventDefault();
  playWord(wordInput.value);
});

stuckButton.addEventListener("click", checkStuck);
restartButton.addEventListener("click", restartGame);

render();
messageElement.textContent = `请${game.players[0]}先接“${game.startWord}”。`;
