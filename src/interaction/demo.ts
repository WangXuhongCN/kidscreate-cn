import type { InteractionDemo } from "./types.js";

export const WORKSPACE_VERSION = 1;

export const greetingCardDemo: InteractionDemo = {
  id: "greeting-card",
  title: "会打招呼的卡片",
  storageKey: "kidscreate-cn:workspace:v1:greeting-card",
  downloadFileName: "我的问候卡片.html",
  initialDocuments: {
    html: `<main class="card">
  <p class="greeting">你好！</p>
  <p>送给正在创造的你</p>
  <button id="change-greeting" type="button">换一个问候</button>
</main>`,
    css: `body {
  margin: 0;
  min-height: 100vh;
  display: grid;
  place-items: center;
  background: #fff7e8;
  font-family: sans-serif;
}

.card {
  padding: 2rem;
  border: 3px solid #ed8b3a;
  border-radius: 1rem;
  background: white;
  text-align: center;
}

.greeting {
  color: #176b62;
  font-size: 2rem;
  font-weight: bold;
}

button {
  padding: 0.6rem 1rem;
  font-size: 1rem;
}`,
    js: `const button = document.querySelector("#change-greeting");
const greeting = document.querySelector(".greeting");

button.addEventListener("click", () => {
  greeting.textContent = "你好，小创作者！";
});`,
  },
  steps: [
    {
      id: "run",
      title: "先运行",
      instruction: "点击“运行作品”，再点卡片里的按钮，看看问候语怎样变化。",
    },
    {
      id: "edit",
      title: "改一句",
      instruction: "打开 HTML，找到“你好！”，把它改成你想送出的问候，再运行一次。",
    },
    {
      id: "create",
      title: "再创作",
      instruction: "试试修改 CSS 里的颜色，或修改 JS 里的新问候语。完成后可以下载作品。",
    },
  ],
};
