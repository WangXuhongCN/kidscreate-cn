import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const chromeBinary = process.env.CHROME_BIN || "google-chrome";
const profile = await mkdtemp(path.join(tmpdir(), "kidscreate-hardware-"));
let chrome;
let socket;

function pause(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

try {
  const debuggerUrl = await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error("等待 Chrome 调试地址超时")), 10000);
    let stderr = "";

    chrome = spawn(chromeBinary, [
      "--headless=new",
      "--no-sandbox",
      "--disable-gpu",
      "--remote-debugging-port=0",
      `--user-data-dir=${profile}`,
      "about:blank",
    ], { stdio: ["ignore", "ignore", "pipe"] });

    chrome.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
      const match = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (match) {
        clearTimeout(timeout);
        resolve(match[1]);
      }
    });
    chrome.on("error", (error) => {
      clearTimeout(timeout);
      reject(new Error(`无法启动 ${chromeBinary}：${error.message}`));
    });
    chrome.on("exit", (code) => {
      clearTimeout(timeout);
      reject(new Error(`Chrome 提前退出，状态码 ${code}：${stderr}`));
    });
  });

  socket = new WebSocket(debuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve, { once: true });
    socket.addEventListener("error", reject, { once: true });
  });

  let commandId = 0;
  const pending = new Map();
  socket.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    if (!message.id || !pending.has(message.id)) return;
    const { resolve, reject } = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) reject(new Error(message.error.message));
    else resolve(message.result);
  });

  function send(method, params = {}, sessionId) {
    const id = ++commandId;
    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject });
      socket.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
    });
  }

  const { targetId } = await send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  await send("Emulation.setDeviceMetricsOverride", {
    width: 375,
    height: 812,
    deviceScaleFactor: 1,
    mobile: true,
  }, sessionId);

  async function evaluate(expression) {
    const response = await send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    }, sessionId);
    if (response.exceptionDetails) {
      throw new Error(response.exceptionDetails.exception?.description || response.exceptionDetails.text);
    }
    return response.result.value;
  }

  async function openProject(relativePath, query = "") {
    const url = new URL(pathToFileURL(path.resolve(relativePath)));
    url.search = query;
    await send("Page.navigate", { url: url.href }, sessionId);
    await waitFor(`location.href === ${JSON.stringify(url.href)} && document.readyState === "complete"`);
    assert.equal(
      await evaluate("document.documentElement.scrollWidth <= window.innerWidth"),
      true,
      `${relativePath} 在 375px 视口不应横向溢出`,
    );
  }

  async function waitFor(expression, timeout = 5000) {
    const deadline = Date.now() + timeout;
    while (Date.now() < deadline) {
      if (await evaluate(`Boolean(${expression})`)) return;
      await pause(50);
    }
    throw new Error(`等待条件超时：${expression}`);
  }

  async function pressKey(key, code, windowsVirtualKeyCode) {
    const text = key === "Enter" ? "\r" : key;
    await send("Input.dispatchKeyEvent", {
      type: "keyDown",
      key,
      code,
      windowsVirtualKeyCode,
      nativeVirtualKeyCode: windowsVirtualKeyCode,
      text,
      unmodifiedText: text,
    }, sessionId);
    await send("Input.dispatchKeyEvent", {
      type: "keyUp",
      key,
      code,
      windowsVirtualKeyCode,
      nativeVirtualKeyCode: windowsVirtualKeyCode,
    }, sessionId);
  }

  async function readVotes() {
    return evaluate(`({
      a: document.querySelector("#choice-a-count").textContent,
      b: document.querySelector("#choice-b-count").textContent,
      total: document.querySelector("#total-count").textContent,
    })`);
  }

  async function assertVotes(expected) {
    assert.deepEqual(await readVotes(), expected);
  }

  async function assertLedIdle() {
    assert.equal(await evaluate('document.querySelector("#led").classList.contains("is-on")'), false);
    assert.equal(await evaluate('document.querySelector("#start-button").disabled'), false);
    assert.equal(await evaluate('document.querySelector("#stop-button").disabled'), true);
    assert.equal(await evaluate('document.querySelector("#message").disabled'), false);
  }

  for (const variant of ["starter", "solution"]) {
    await openProject(`public/projects/led-morse/${variant}/index.html`);
    const expectedMessage = variant === "starter" ? "SOS" : "HI";
    const expectedPreview = variant === "starter" ? "... / --- / ..." : ".... / ..";
    const unitMilliseconds = variant === "starter" ? 240 : 180;
    assert.equal(await evaluate('document.querySelector("#message").value'), expectedMessage);

    for (const emptyValue of ["", "   "]) {
      await evaluate(`document.querySelector("#message").value = ${JSON.stringify(emptyValue)}`);
      await evaluate('document.querySelector("#start-button").click()');
      assert.match(await evaluate('document.querySelector("#status").textContent'), /请先输入/);
      await assertLedIdle();
    }

    for (const invalidValue of ["S OS", "你"]) {
      await evaluate(`document.querySelector("#message").value = ${JSON.stringify(invalidValue)}`);
      await evaluate('document.querySelector("#start-button").click()');
      assert.match(await evaluate('document.querySelector("#status").textContent'), /暂时没有/);
      await assertLedIdle();
    }

    await evaluate(`document.querySelector("#message").value = ${JSON.stringify(expectedMessage)}`);
    await evaluate('document.querySelector("#start-button").click()');
    assert.equal(await evaluate('document.querySelector("#signal-preview").textContent'), expectedPreview);
    assert.equal(await evaluate('document.querySelector("#start-button").disabled'), true);
    assert.equal(await evaluate('document.querySelector("#stop-button").disabled'), false);
    assert.equal(await evaluate('document.querySelector("#message").disabled'), true);
    await pause(unitMilliseconds * 0.5);
    assert.equal(await evaluate('document.querySelector("#led").classList.contains("is-on")'), true);

    await evaluate('document.querySelector("#stop-button").click()');
    assert.match(await evaluate('document.querySelector("#status").textContent'), /已停止/);
    await assertLedIdle();

    await evaluate('document.querySelector("#message").value = "I"');
    await evaluate('document.querySelector("#start-button").click()');
    await pause(unitMilliseconds * 0.65);
    assert.equal(
      await evaluate('document.querySelector("#led").classList.contains("is-on")'),
      true,
      "停止后立即重发时，旧任务不应熄灭新任务的 LED",
    );
    assert.match(await evaluate('document.querySelector("#status").textContent'), /正在发送 I/);
    await waitFor('document.querySelector("#status").textContent.includes("I 发送完成")');
    await assertLedIdle();

    await evaluate(`document.querySelector("#message").value = ${JSON.stringify(expectedMessage)}`);
    await evaluate('document.querySelector("#start-button").click()');
    await waitFor(`document.querySelector("#status").textContent.includes(${JSON.stringify(`${expectedMessage} 发送完成`)})`, 10000);
    assert.equal(await evaluate('document.querySelector("#signal-preview").textContent'), expectedPreview);
    await assertLedIdle();

    await evaluate('document.querySelector("#message").value = "i2"');
    await evaluate('document.querySelector("#start-button").click()');
    assert.equal(await evaluate('document.querySelector("#signal-preview").textContent'), ".. / ..---");
    assert.match(await evaluate('document.querySelector("#status").textContent'), /正在发送 I2/);
    await evaluate('document.querySelector("#stop-button").click()');
    await assertLedIdle();
  }

  for (const variant of ["starter", "solution"]) {
    const projectPath = `public/projects/button-vote/${variant}/index.html`;
    await openProject(projectPath);
    const expectedQuestion = variant === "starter" ? "周末想去哪里？" : "课间想先读故事，还是先做运动？";
    assert.equal(await evaluate('document.querySelector("#question").textContent'), expectedQuestion);
    await assertVotes({ a: "0", b: "0", total: "0" });

    await evaluate('document.querySelector("#choice-a-button").focus()');
    await pressKey("Enter", "Enter", 13);
    await assertVotes({ a: "1", b: "0", total: "1" });
    await evaluate('document.querySelector("#choice-b-button").focus()');
    await pressKey(" ", "Space", 32);
    await assertVotes({ a: "1", b: "1", total: "2" });

    for (let index = 0; index < 20; index += 1) {
      await evaluate('document.querySelector("#choice-a-button").click()');
    }
    await assertVotes({ a: "21", b: "1", total: "22" });

    await evaluate('document.querySelector("#reset-button").click()');
    await assertVotes({ a: "0", b: "0", total: "0" });
    assert.match(await evaluate('document.querySelector("#status").textContent'), /已清零/);

    await evaluate('document.querySelector("#choice-a-button").click()');
    await evaluate('document.querySelector("#choice-a-button").click()');
    await evaluate('document.querySelector("#choice-b-button").click()');
    await assertVotes({ a: "2", b: "1", total: "3" });
    await evaluate('document.querySelector("#reset-button").click()');
    await assertVotes({ a: "0", b: "0", total: "0" });

    await evaluate('document.querySelector("#choice-b-button").click()');
    await evaluate('document.querySelector("#choice-b-button").click()');
    await assertVotes({ a: "0", b: "2", total: "2" });
    await openProject(projectPath, "refresh=1");
    await assertVotes({ a: "0", b: "0", total: "0" });
    assert.equal(await evaluate('document.querySelector("#question").textContent'), expectedQuestion);
  }

  console.log("Chrome 功能检查通过：两版 LED 的空/空白/内部空格/中文拒绝、小写与数字、完成、停止后立即重发、旧任务隔离均正确；两版投票的 Enter/Space、连续计数、清零、刷新归零及四页 375px 无横向溢出均正确。");
} finally {
  if (socket) socket.close();
  if (chrome && chrome.exitCode === null && chrome.signalCode === null) chrome.kill("SIGTERM");
  await rm(profile, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
}
