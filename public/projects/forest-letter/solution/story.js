const story = {
  sender: "猫头鹰灯灯",
  letter: "雨水把小路变成了镜子，你愿意和我一起寻找倒映的星光吗？",
  reply: "小栗说：晴天时，我们再去老橡树下数真正的星星！",
  rainyReply: "小栗说：我愿意！我会带上黄色雨衣和一小罐热可可。",
  weather: "雨天",
};

const openButton = document.querySelector("#open-letter");
const letter = document.querySelector("#letter");
const letterTitle = document.querySelector("#letter-title");
const letterMessage = document.querySelector("#letter-message");
const reply = document.querySelector("#reply");

openButton.addEventListener("click", () => {
  letterTitle.textContent = `${story.sender}的来信`;
  letterMessage.textContent = story.letter;
  reply.textContent = story.weather === "雨天" ? story.rainyReply : story.reply;
  letter.hidden = false;
  openButton.textContent = "再读一次";
});
