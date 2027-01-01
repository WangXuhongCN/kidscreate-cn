import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const profile = await mkdtemp(path.join(tmpdir(), "kidscreate-language-chrome-"));
const chrome = spawn(process.env.CHROME_BIN ?? "google-chrome", [
  "--headless=new",
  "--disable-gpu",
  "--no-first-run",
  "--no-default-browser-check",
  "--remote-debugging-port=0",
  "--remote-allow-origins=*",
  `--user-data-dir=${profile}`,
  "about:blank",
], { stdio: "ignore" });

const sleep = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
let socket;

try {
  let pages;
  for (let attempt = 0; attempt < 100; attempt += 1) {
    assert.equal(chrome.exitCode, null, "Chrome 在 DevTools 端点就绪前退出");
    try {
      const portFile = await readFile(path.join(profile, "DevToolsActivePort"), "utf8");
      const port = portFile.split("\n")[0];
      pages = await fetch(`http://127.0.0.1:${port}/json/list`).then((response) => response.json());
      if (pages.some((page) => page.type === "page")) break;
    } catch {}
    await sleep(100);
  }
  const page = pages?.find((candidate) => candidate.type === "page");
  assert.ok(page, "Chrome DevTools 页面端点不可用");

  socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve, { once: true });
    socket.addEventListener("error", reject, { once: true });
  });

  let nextId = 1;
  const pending = new Map();
  const exceptions = [];
  const requests = [];

  socket.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    if (message.id) {
      const handler = pending.get(message.id);
      if (!handler) return;
      pending.delete(message.id);
      if (message.error) handler.reject(new Error(JSON.stringify(message.error)));
      else handler.resolve(message.result);
    }
    if (message.method === "Runtime.exceptionThrown") {
      const details = message.params.exceptionDetails;
      exceptions.push(details.exception?.description ?? details.text);
    }
    if (message.method === "Network.requestWillBeSent") requests.push(message.params.request.url);
  });

  function send(method, params = {}) {
    const id = nextId;
    nextId += 1;
    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject });
      socket.send(JSON.stringify({ id, method, params }));
    });
  }

  async function evaluate(expression) {
    const response = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (response.exceptionDetails) throw new Error(JSON.stringify(response.exceptionDetails));
    return response.result.value;
  }

  async function navigate(relativePath) {
    await send("Page.navigate", { url: pathToFileURL(path.resolve(relativePath)).href });
    for (let attempt = 0; attempt < 50; attempt += 1) {
      if (await evaluate("document.readyState === 'complete' && Boolean(document.querySelector('main'))")) return;
      await sleep(100);
    }
    throw new Error(`页面未加载：${relativePath}`);
  }

  async function submitWord(word) {
    return evaluate(`(() => {
      const input = document.querySelector("#word-input");
      input.value = ${JSON.stringify(word)};
      document.querySelector("#word-form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
      return {
        currentWord: document.querySelector("#current-word").textContent,
        scores: [document.querySelector("#score-0").textContent, document.querySelector("#score-1").textContent],
        message: document.querySelector("#message").textContent,
        inputDisabled: input.disabled,
        finished,
      };
    })()`);
  }

  async function inspectLine(line) {
    return evaluate(`(() => {
      const input = document.querySelector("#line-input");
      input.value = ${JSON.stringify(line)};
      document.querySelector("#check-line").click();
      return document.querySelector("#check-result").textContent;
    })()`);
  }

  async function screenshot(name) {
    const result = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true });
    const filePath = path.join(tmpdir(), `${name}.png`);
    await writeFile(filePath, Buffer.from(result.data, "base64"));
    return filePath;
  }

  async function assertMobileLayout() {
    assert.equal(await evaluate("document.documentElement.scrollWidth <= window.innerWidth"), true, "390px 视口不应横向溢出");
  }

  await send("Page.enable");
  await send("Runtime.enable");
  await send("Network.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  const browser = await evaluate("navigator.userAgent");
  const evidence = [];

  for (const variant of ["starter", "solution"]) {
    requests.length = 0;
    await navigate(`public/projects/rhyme-lab/${variant}/index.html`);
    assert.equal(await evaluate("document.querySelector('#rhyme-select').options.length"), variant === "solution" ? 3 : 2);
    await evaluate(`(() => {
      const select = document.querySelector("#rhyme-select");
      select.value = "ao";
      select.dispatchEvent(new Event("change", { bubbles: true }));
      document.querySelector("#make-line").click();
    })()`);
    assert.equal(await evaluate("document.querySelector('#made-line').textContent"), "晨风绕过树梢。");
    assert.match(await inspectLine("   "), /先写一句/);
    assert.match(await inspectLine("小窗。"), /至少写 5 个/);
    assert.match(await inspectLine(`${"星".repeat(20)}梢`), /20 个以内/);
    assert.match(await inspectLine("晨风亲吻小窗。"), /还没有对上 ao 韵/);
    assert.match(await inspectLine("  晨风绕过树梢。！ "), /检查通过/);

    if (variant === "solution") {
      await evaluate(`(() => {
        const select = document.querySelector("#rhyme-select");
        select.value = "ou";
        select.dispatchEvent(new Event("change", { bubbles: true }));
        document.querySelector("#make-line").click();
      })()`);
      assert.equal(await evaluate("document.querySelector('#made-line').textContent"), "晚霞守护小舟。");
    }

    await assertMobileLayout();
    const screenshotPath = await screenshot(`rhyme-lab-${variant}-chrome`);
    evidence.push({
      project: "rhyme-lab",
      variant,
      rules: ["组装", "空输入", "短句", "长句", "错误韵脚", "连续标点"],
      externalRequests: requests.filter((url) => /^https?:/.test(url)),
      mobileOverflow: false,
      screenshotPath,
    });
  }

  for (const variant of ["starter", "solution"]) {
    requests.length = 0;
    await navigate(`public/projects/word-chain/${variant}/index.html`);
    assert.equal(await evaluate("document.querySelector('#goal').textContent"), variant === "solution" ? "4" : "3");

    for (const word of ["空气", "气球", "球拍", "拍打", "打开"]) await submitWord(word);
    assert.equal(await evaluate("document.querySelector('#current-word').textContent"), "打开");
    assert.deepEqual(await evaluate("[document.querySelector('#score-0').textContent, document.querySelector('#score-1').textContent]"), ["3", "2"]);

    let defaultEarlyStop = false;
    if (variant === "starter") {
      assert.equal(await evaluate("finished"), true);
      assert.equal(await evaluate("document.querySelector('#word-input').disabled"), true);
      for (const word of ["开门", "门铃"]) {
        const rejected = await submitWord(word);
        assert.equal(rejected.currentWord, "打开");
        assert.match(rejected.message, /已经结束/);
      }
      defaultEarlyStop = true;
      await evaluate(`(() => {
        game.goal = 4;
        game.words.push("门铃", "铃声", "声音", "音乐");
        restartGame();
      })()`);
      for (const word of ["空气", "气球", "球拍", "拍打", "打开"]) await submitWord(word);
      assert.equal(await evaluate("finished"), false);
    } else {
      assert.equal(await evaluate("finished"), false);
    }

    const afterDoor = await submitWord("开门");
    assert.equal(afterDoor.currentWord, "开门");
    assert.deepEqual(afterDoor.scores, ["3", "3"]);
    assert.equal(afterDoor.finished, false);
    const afterBell = await submitWord("门铃");
    assert.equal(afterBell.currentWord, "门铃");
    assert.deepEqual(afterBell.scores, ["4", "3"]);
    assert.equal(afterBell.finished, true);
    assert.equal(afterBell.inputDisabled, true);

    await assertMobileLayout();
    const screenshotPath = await screenshot(`word-chain-${variant}-chrome`);
    await evaluate("restartGame()");
    assert.deepEqual(await evaluate("[document.querySelector('#score-0').textContent, document.querySelector('#score-1').textContent]"), ["0", "0"]);
    assert.equal(await evaluate("document.querySelector('#current-word').textContent"), "天空");
    await submitWord("空气");
    const repeated = await submitWord("空气");
    assert.match(repeated.message, /已经用过/);
    assert.deepEqual(repeated.scores, ["1", "0"]);

    await evaluate("game.goal = 99; restartGame()");
    for (const word of ["空气", "气球", "球拍", "拍打", "打开", "开门", "门口", "口头", "头发", "发卡", "卡片"]) {
      assert.equal((await submitWord(word)).finished, false);
    }
    await evaluate("document.querySelector('#check-stuck').click()");
    assert.equal(await evaluate("finished"), true);
    assert.equal(await evaluate("winner === null"), true);

    evidence.push({
      project: "word-chain",
      variant,
      defaultEarlyStop,
      courseRoute: "打开→开门→门铃",
      scoresAfterDoor: ["3", "3"],
      scoresAfterBell: ["4", "3"],
      stoppedAfterBell: true,
      repeatedWordRejected: true,
      deadEndHandled: true,
      restartReset: true,
      externalRequests: requests.filter((url) => /^https?:/.test(url)),
      mobileOverflow: false,
      screenshotPath,
    });
  }

  assert.deepEqual(exceptions, []);
  console.log(JSON.stringify({ browser, exceptions, evidence }, null, 2));
} finally {
  if (socket) socket.close();
  if (chrome.exitCode === null && chrome.signalCode === null) {
    const exited = once(chrome, "exit");
    chrome.kill("SIGTERM");
    await Promise.race([exited, sleep(2000)]);
  }
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
}
