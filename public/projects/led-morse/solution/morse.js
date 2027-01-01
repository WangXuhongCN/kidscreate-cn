const unitMilliseconds = 180;

const morseCode = {
  A: ".-", B: "-...", C: "-.-.", D: "-..", E: ".", F: "..-.",
  G: "--.", H: "....", I: "..", J: ".---", K: "-.-", L: ".-..",
  M: "--", N: "-.", O: "---", P: ".--.", Q: "--.-", R: ".-.",
  S: "...", T: "-", U: "..-", V: "...-", W: ".--", X: "-..-",
  Y: "-.--", Z: "--..", 0: "-----", 1: ".----", 2: "..---",
  3: "...--", 4: "....-", 5: ".....", 6: "-....", 7: "--...",
  8: "---..", 9: "----.",
};

const messageInput = document.querySelector("#message");
const led = document.querySelector("#led");
const startButton = document.querySelector("#start-button");
const stopButton = document.querySelector("#stop-button");
const signalPreview = document.querySelector("#signal-preview");
const status = document.querySelector("#status");
let runNumber = 0;

function wait(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function isCurrentRun(run) {
  return run === runNumber;
}

function setLed(isOn) {
  led.classList.toggle("is-on", isOn);
  led.setAttribute("aria-label", `模拟 LED，当前${isOn ? "点亮" : "熄灭"}`);
}

async function flash(milliseconds, run) {
  if (!isCurrentRun(run)) return;
  setLed(true);
  await wait(milliseconds);
  if (isCurrentRun(run)) setLed(false);
}

async function dot(run) {
  await flash(unitMilliseconds, run);
}

async function dash(run) {
  await flash(unitMilliseconds * 3, run);
}

async function sendLetter(letter, run) {
  const symbols = morseCode[letter];

  for (let index = 0; index < symbols.length; index += 1) {
    if (!isCurrentRun(run)) return false;
    if (symbols[index] === ".") {
      await dot(run);
    } else {
      await dash(run);
    }
    if (!isCurrentRun(run)) return false;
    if (index < symbols.length - 1) await wait(unitMilliseconds);
  }

  await wait(unitMilliseconds * 3);
  return isCurrentRun(run);
}

async function startSending() {
  const message = messageInput.value.trim().toUpperCase();
  if (!message) {
    status.textContent = "请先输入一个英文或数字信号。";
    return;
  }

  const unsupported = [...message].find((character) => !morseCode[character]);
  if (unsupported) {
    status.textContent = `暂时没有“${unsupported}”的电码，请改用英文字母或数字。`;
    return;
  }

  const run = ++runNumber;
  startButton.disabled = true;
  stopButton.disabled = false;
  messageInput.disabled = true;
  signalPreview.textContent = [...message].map((letter) => morseCode[letter]).join(" / ");
  status.textContent = `正在发送 ${message}，请观察灯光。`;

  try {
    for (const letter of message) {
      if (!await sendLetter(letter, run)) return;
    }
    if (isCurrentRun(run)) status.textContent = `${message} 发送完成！可以再发送一次。`;
  } finally {
    if (isCurrentRun(run)) {
      setLed(false);
      startButton.disabled = false;
      stopButton.disabled = true;
      messageInput.disabled = false;
    }
  }
}

function stopSending() {
  runNumber += 1;
  setLed(false);
  startButton.disabled = false;
  stopButton.disabled = true;
  messageInput.disabled = false;
  status.textContent = "已停止，灯光熄灭。可以修改信号后再发送。";
}

startButton.addEventListener("click", startSending);
stopButton.addEventListener("click", stopSending);
