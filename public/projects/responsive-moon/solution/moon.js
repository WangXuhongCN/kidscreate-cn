const story = {
  echoBefore: "心愿单收到：",
  replyBefore: "月亮指挥轻轻一挥，让“",
  replyAfter: "”变成今晚最温柔的一段旋律。",
};

const wishForm = document.querySelector("#wish-form");
const wishInput = document.querySelector("#wish");
const wishEcho = document.querySelector("#wish-echo");
const moonReply = document.querySelector("#moon-reply");

wishForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const wish = wishInput.value;
  wishEcho.textContent = `${story.echoBefore}${wish}`;
  moonReply.textContent = `${story.replyBefore}${wish}${story.replyAfter}`;
});
