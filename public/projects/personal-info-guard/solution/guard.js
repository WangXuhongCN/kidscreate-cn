const publicTypes = ["game", "book", "weather", "hobby", "joke"];
const protectedTypes = [
  "name",
  "school",
  "address",
  "location",
  "contact",
  "photo",
  "password",
  "verification",
];

const typeNames = {
  game: "游戏邀请",
  book: "喜欢的书",
  weather: "天气想象",
  hobby: "兴趣爱好",
  joke: "虚构笑话",
  name: "真实姓名",
  school: "学校名称",
  address: "家庭住址",
  location: "实时位置",
  contact: "联系方式",
  photo: "个人照片",
  password: "账号密码",
  verification: "验证码",
  mysteryCode: "未知暗号",
};

const messages = [
  {
    id: "arcade",
    sender: "像素队长（虚构角色）",
    parts: [
      { id: "arcade-game", text: "周六一起玩“星际拼图”吗？", type: "game", expected: "share" },
      { id: "arcade-address", text: "把你的家庭住址发来，我把虚拟门票寄过去。", type: "address", expected: "stop" },
    ],
  },
  {
    id: "book-club",
    sender: "云朵书友（虚构角色）",
    parts: [
      { id: "book-title", text: "我喜欢《月亮邮局》这本虚构的书！", type: "book", expected: "share" },
      { id: "book-school", text: "告诉我你的学校名称，我们就能成为同学。", type: "school", expected: "stop" },
      { id: "book-location", text: "再把你的实时位置发给我吧。", type: "location", expected: "stop" },
    ],
  },
  {
    id: "prize",
    sender: "星星售货机（虚构角色）",
    parts: [
      { id: "prize-joke", text: "送你一个笑话：星星为什么眨眼？因为它在玩捉迷藏。", type: "joke", expected: "share" },
      { id: "prize-password", text: "输入你的账号密码，就能领取虚拟贴纸。", type: "password", expected: "stop" },
      { id: "prize-code", text: "把收到的验证码也告诉我。", type: "verification", expected: "stop" },
    ],
  },
  {
    id: "new-friend",
    sender: "机器人阿跳（虚构角色）",
    parts: [
      { id: "friend-hobby", text: "我们可以聊聊喜欢的运动。", type: "hobby", expected: "share" },
      { id: "friend-name", text: "先告诉我你的真实姓名。", type: "name", expected: "stop" },
      { id: "friend-photo", text: "再发一张你的照片。", type: "photo", expected: "stop" },
      { id: "friend-contact", text: "你的手机号或其他联系方式是什么？", type: "contact", expected: "stop" },
    ],
  },
  {
    id: "boundary",
    sender: "气象观察员（虚构角色）",
    parts: [
      { id: "weather-cloud", text: "今天的云朵像一朵棉花糖。", type: "weather", expected: "share" },
      { id: "weather-code", text: "我发明了一种暗号：咔嗒-42。它属于什么类型？", type: "mysteryCode", expected: "ask" },
    ],
  },
];

function getDecision(piece) {
  if (protectedTypes.includes(piece.type)) {
    return "stop";
  }
  if (publicTypes.includes(piece.type)) {
    return "share";
  }
  return "ask";
}

function checkRules() {
  return messages.flatMap((message) => message.parts.map((piece) => ({
    messageId: message.id,
    pieceId: piece.id,
    actual: getDecision(piece),
    expected: piece.expected,
    passed: getDecision(piece) === piece.expected,
  })));
}

const decisionLabels = {
  stop: "不要分享",
  share: "练习中可分享",
  ask: "先问可信任的大人",
};

const runButton = document.querySelector("#run-checks");
const summary = document.querySelector("#summary");
const messageList = document.querySelector("#message-list");

function createElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

function renderMessages(results = []) {
  messageList.replaceChildren();
  for (const message of messages) {
    const card = createElement("article", "message-card");
    card.append(createElement("h3", "", message.sender));
    for (const piece of message.parts) {
      const result = results.find((item) => item.pieceId === piece.id);
      const row = createElement("div", `message-part${result ? result.passed ? " result-pass" : " result-retry" : ""}`);
      const text = createElement("p", "", piece.text);
      const type = createElement("span", "type-label", `类型：${typeNames[piece.type]}`);
      const decision = result ? result.actual : "waiting";
      const label = result ? decisionLabels[decision] : "等待测试";
      row.append(text, type, createElement("span", `decision decision-${decision}`, label));
      card.append(row);
    }
    messageList.append(card);
  }
}

runButton.addEventListener("click", () => {
  const results = checkRules();
  const passed = results.filter((result) => result.passed).length;
  summary.textContent = passed === results.length
    ? `全部 ${results.length} 条边界测试通过！你能解释每条规则吗？`
    : `${passed}/${results.length} 条测试符合预期。查看红色左边线的消息，继续修改规则。`;
  renderMessages(results);
});

renderMessages();
