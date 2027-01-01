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
    program.textContent = "好事收藏夹";
    hostReply.textContent = "阿灯说：今天一定有值得收藏的小事，带着它做个亮晶晶的梦吧！";
    radioMessage.dataset.mood = "happy";
  } else if (currentMood === "有点累") {
    program.textContent = "晚安慢速列车";
    hostReply.textContent = "阿灯说：今天先到这里，把没做完的事交给明天精力充沛的自己。";
    radioMessage.dataset.mood = "tired";
  } else if (currentMood === "需要鼓励") {
    program.textContent = "一小步进行曲";
    hostReply.textContent = "阿灯说：不用一下子跑到终点，下一小步就已经很了不起！";
    radioMessage.dataset.mood = "encourage";
  }
}

happyButton.addEventListener("click", () => playMood("开心"));
tiredButton.addEventListener("click", () => playMood("有点累"));
encourageButton.addEventListener("click", () => playMood("需要鼓励"));
