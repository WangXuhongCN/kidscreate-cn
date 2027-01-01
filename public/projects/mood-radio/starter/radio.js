let currentMood = "等待选择";

const moodState = document.querySelector("#mood-state");
const program = document.querySelector("#program");
const hostReply = document.querySelector("#host-reply");
const radioMessage = document.querySelector("#radio-message");
const happyButton = document.querySelector("#mood-happy");
const tiredButton = document.querySelector("#mood-tired");
const encourageButton = document.querySelector("#mood-encourage");

function playMood(mood) {
  currentMood = mood;
  moodState.textContent = currentMood;

  if (currentMood === "开心") {
    program.textContent = "泡泡舞步";
    hostReply.textContent = "小波说：把这份开心装进口袋，也分一点给身边的朋友吧！";
    radioMessage.dataset.mood = "happy";
  } else if (currentMood === "有点累") {
    program.textContent = "云朵休息站";
    hostReply.textContent = "小波说：先慢慢呼吸，再喝口水。休息不是偷懒，是在照顾自己。";
    radioMessage.dataset.mood = "tired";
  } else if (currentMood === "需要鼓励") {
    program.textContent = "勇气放大镜";
    hostReply.textContent = "小波说：你已经愿意试一试了，这就是值得记住的进步！";
    radioMessage.dataset.mood = "encourage";
  }
}

happyButton.addEventListener("click", () => playMood("开心"));
tiredButton.addEventListener("click", () => playMood("有点累"));
encourageButton.addEventListener("click", () => playMood("需要鼓励"));
