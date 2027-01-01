const story = {
  sender: "松鼠米米",
  letter: "今晚有空吗？来老橡树下看星星吧！",
  reply: "小栗说：好呀，我会带一盏小灯。",
  rainyReply: "小栗说：下雨也很好，我们改去树洞里听雨吧！",
  weather: "晴天",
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
