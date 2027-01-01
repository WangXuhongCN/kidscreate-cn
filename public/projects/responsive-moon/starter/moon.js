const story = {
  echoBefore: "你告诉月亮：",
  replyBefore: "月亮眨眨眼，把“",
  replyAfter: "”挂到了云朵旁，替你好好守着。",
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
