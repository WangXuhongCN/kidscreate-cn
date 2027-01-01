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

  async function openProject(relativePath) {
    const url = pathToFileURL(path.resolve(relativePath)).href;
    await send("Page.navigate", { url }, sessionId);
    await waitFor(`location.href === ${JSON.stringify(url)} && document.readyState === "complete"`);
  }

  async function waitFor(expression, timeout = 5000) {
    const deadline = Date.now() + timeout;
    while (Date.now() < deadline) {
      if (await evaluate(`Boolean(${expression})`)) return;
      await pause(50);
    }
    throw new Error(`等待条件超时：${expression}`);
  }

  for (const variant of ["starter", "solution"]) {
    await openProject(`public/projects/led-morse/${variant}/index.html`);
    const expectedMessage = variant === "starter" ? "SOS" : "HI";
    assert.equal(await evaluate('document.querySelector("#message").value'), expectedMessage);

    if (variant === "starter") {
      await evaluate('document.querySelector("#start-button").click()');
      await pause(100);
      assert.equal(await evaluate('document.querySelector("#signal-preview").textContent'), "... / --- / ...");
      assert.equal(await evaluate('document.querySelector("#start-button").disabled'), true);
      assert.equal(await evaluate('document.querySelector("#stop-button").disabled'), false);
      assert.equal(await evaluate('document.querySelector("#led").classList.contains("is-on")'), true);
      await evaluate('document.querySelector("#stop-button").click()');
      assert.equal(await evaluate('document.querySelector("#led").classList.contains("is-on")'), false);
      assert.match(await evaluate('document.querySelector("#status").textContent'), /已停止/);

      await evaluate('document.querySelector("#message").value = "I"');
      await evaluate('document.querySelector("#start-button").click()');
      await waitFor('document.querySelector("#status").textContent.includes("发送完成")');
      assert.equal(await evaluate('document.querySelector("#led").classList.contains("is-on")'), false);
      assert.equal(await evaluate('document.querySelector("#start-button").disabled'), false);

      await evaluate('document.querySelector("#message").value = "你"');
      await evaluate('document.querySelector("#start-button").click()');
      assert.match(await evaluate('document.querySelector("#status").textContent'), /暂时没有/);
    } else {
      await evaluate('document.querySelector("#start-button").click()');
      await waitFor('document.querySelector("#status").textContent.includes("HI 发送完成")', 6000);
      assert.equal(await evaluate('document.querySelector("#signal-preview").textContent'), ".... / ..");
      assert.equal(await evaluate('document.querySelector("#led").classList.contains("is-on")'), false);
    }
  }

  for (const variant of ["starter", "solution"]) {
    await openProject(`public/projects/button-vote/${variant}/index.html`);
    const expectedQuestion = variant === "starter" ? "周末想去哪里？" : "课间想先读故事，还是先做运动？";
    assert.equal(await evaluate('document.querySelector("#question").textContent'), expectedQuestion);

    await evaluate('document.querySelector("#choice-a-button").click()');
    await evaluate('document.querySelector("#choice-a-button").click()');
    await evaluate('document.querySelector("#choice-b-button").click()');
    assert.deepEqual(await evaluate(`({
      a: document.querySelector("#choice-a-count").textContent,
      b: document.querySelector("#choice-b-count").textContent,
      total: document.querySelector("#total-count").textContent,
    })`), { a: "2", b: "1", total: "3" });

    await evaluate('document.querySelector("#reset-button").click()');
    assert.deepEqual(await evaluate(`({
      a: document.querySelector("#choice-a-count").textContent,
      b: document.querySelector("#choice-b-count").textContent,
      total: document.querySelector("#total-count").textContent,
    })`), { a: "0", b: "0", total: "0" });
    assert.match(await evaluate('document.querySelector("#status").textContent'), /已清零/);
  }

  console.log("Chrome 功能检查通过：两个项目的起始版与参考版均可运行；LED 完成/停止/错误提示和投票/清零行为正确。");
} finally {
  if (socket) socket.close();
  if (chrome && chrome.exitCode === null && chrome.signalCode === null) chrome.kill("SIGTERM");
  await rm(profile, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
}
