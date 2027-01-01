import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { setTimeout as delay } from "node:timers/promises";

const chromeCandidates = [process.env.CHROME_BIN, "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"].filter(Boolean);
const chromePath = chromeCandidates.find((candidate) => existsSync(candidate));
assert.ok(chromePath, "找不到 Chrome；可通过 CHROME_BIN 指定浏览器");

const profile = await mkdtemp(path.join(os.tmpdir(), "kidscreate-algorithms-chrome-"));
const chrome = spawn(chromePath, [
  "--headless=new",
  "--no-sandbox",
  "--disable-gpu",
  "--disable-dev-shm-usage",
  "--remote-debugging-port=0",
  `--user-data-dir=${profile}`,
  "about:blank",
], { stdio: ["ignore", "ignore", "pipe"] });

let chromeDiagnostics = "";
const browserSocket = await new Promise((resolve, reject) => {
  const timeout = setTimeout(() => reject(new Error(`Chrome 启动超时：${chromeDiagnostics}`)), 10000);
  chrome.stderr.on("data", (chunk) => {
    chromeDiagnostics += chunk.toString();
    const match = chromeDiagnostics.match(/DevTools listening on (ws:\/\/[^\s]+)/);
    if (match) {
      clearTimeout(timeout);
      resolve(match[1]);
    }
  });
  chrome.once("error", (error) => {
    clearTimeout(timeout);
    reject(error);
  });
  chrome.once("exit", (code) => {
    clearTimeout(timeout);
    reject(new Error(`Chrome 提前退出（${code}）：${chromeDiagnostics}`));
  });
});

class Cdp {
  constructor(socketUrl) {
    this.nextId = 1;
    this.pending = new Map();
    this.socket = new WebSocket(socketUrl);
    this.socket.addEventListener("message", (event) => {
      const message = JSON.parse(event.data);
      if (!message.id) return;
      const pending = this.pending.get(message.id);
      if (!pending) return;
      this.pending.delete(message.id);
      if (message.error) pending.reject(new Error(JSON.stringify(message.error)));
      else pending.resolve(message.result);
    });
  }

  async open() {
    if (this.socket.readyState === WebSocket.OPEN) return;
    await new Promise((resolve, reject) => {
      this.socket.addEventListener("open", resolve, { once: true });
      this.socket.addEventListener("error", reject, { once: true });
    });
  }

  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.socket.send(JSON.stringify({ id, method, params }));
    });
  }

  close() {
    this.socket.close();
  }
}

let cdp;
try {
  const debuggingPort = new URL(browserSocket).port;
  const targets = await (await fetch(`http://127.0.0.1:${debuggingPort}/json/list`)).json();
  const page = targets.find((target) => target.type === "page");
  assert.ok(page?.webSocketDebuggerUrl, "找不到 Chrome 页面调试入口");
  cdp = new Cdp(page.webSocketDebuggerUrl);
  await cdp.open();
  await cdp.send("Runtime.enable");
  await cdp.send("Page.enable");

  async function evaluate(expression) {
    const response = await cdp.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (response.exceptionDetails) {
      throw new Error(response.exceptionDetails.exception?.description ?? response.exceptionDetails.text);
    }
    return response.result.value;
  }

  async function waitFor(expression, timeout = 10000) {
    const startedAt = Date.now();
    while (Date.now() - startedAt < timeout) {
      const value = await evaluate(expression);
      if (value) return value;
      await delay(25);
    }
    throw new Error(`等待浏览器状态超时：${expression}`);
  }

  async function openVariant(slug, variant, readyExpression) {
    const file = path.resolve(`public/projects/${slug}/${variant}/index.html`);
    await cdp.send("Page.navigate", { url: pathToFileURL(file).href });
    await waitFor(`document.readyState === "complete" && (${readyExpression})`);
  }

  async function checkPauseResumeAndAuto(expectedStepsExpression) {
    await evaluate(`const speedControl = document.querySelector("#speed"); speedControl.value = speedControl.options[speedControl.options.length - 1].value; document.querySelector("#auto").click()`);
    assert.equal(await evaluate("timer !== null"), true);
    assert.match(await evaluate(`document.querySelector("#status").textContent`), /自动运行中/);
    assert.equal(await evaluate(`document.querySelector("#auto").disabled`), true);
    assert.equal(await evaluate(`document.querySelector("#pause").disabled`), false);
    await waitFor(expectedStepsExpression);
    await evaluate(`document.querySelector("#pause").click()`);
    assert.equal(await evaluate("timer === null"), true);
    assert.match(await evaluate(`document.querySelector("#status").textContent`), /已暂停/);
    assert.equal(await evaluate(`document.querySelector("#pause").disabled`), true);
    const paused = await evaluate(`document.querySelector("#counters").textContent`);
    await delay(180);
    assert.equal(await evaluate(`document.querySelector("#counters").textContent`), paused, "暂停后状态不能继续推进");
    assert.match(await evaluate(`document.querySelector("#status").textContent`), /已暂停/, "render 不能覆盖暂停提示");
    await evaluate(`document.querySelector("#auto").click()`);
    assert.equal(await evaluate("timer !== null"), true);
    assert.match(await evaluate(`document.querySelector("#status").textContent`), /自动运行中/, "继续后应恢复自动运行提示");
    assert.doesNotMatch(await evaluate(`document.querySelector("#status").textContent`), /已暂停/);
    await waitFor(`document.querySelector("#counters").textContent !== ${JSON.stringify(paused)}`);
  }

  for (const variant of ["starter", "solution"]) {
    await openVariant("sorting-animator", variant, "globalThis.SortingLab && document.querySelectorAll('.bar').length === 6");
    const original = await evaluate(`Array.from(document.querySelectorAll(".bar"), (bar) => Number(bar.textContent))`);
    assert.equal(await evaluate(`state.comparisons`), 0);
    for (let attempt = 0; attempt < 4 && await evaluate(`state.phase`) !== "swap"; attempt += 1) {
      await evaluate(`document.querySelector("#step").click()`);
    }
    assert.equal(await evaluate(`state.phase`), "swap");
    assert.equal(await evaluate(`state.swaps`), 0);
    assert.deepEqual(await evaluate(`Array.from(document.querySelectorAll(".bar"), (bar) => Number(bar.textContent))`), original, "比较阶段只能判断，不能提前交换");
    await evaluate(`document.querySelector("#step").click()`);
    assert.equal(await evaluate(`state.swaps`), 1);
    assert.notDeepEqual(await evaluate(`Array.from(document.querySelectorAll(".bar"), (bar) => Number(bar.textContent))`), original, "第二次点击必须交换");
    await evaluate(`document.querySelector("#reset").click()`);
    assert.deepEqual(await evaluate(`Array.from(document.querySelectorAll(".bar"), (bar) => Number(bar.textContent))`), original);
    if (variant === "solution") {
      for (let guard = 0; guard < 100 && await evaluate("state.end") === 5; guard += 1) {
        await evaluate(`document.querySelector("#step").click()`);
      }
      assert.equal(await evaluate("state.end"), 4);
      assert.equal(await evaluate("state.values.at(-1)"), 1);
      assert.equal(await evaluate(`document.querySelector("#status").textContent`), "这一趟结束，一个数字已经到达右边的最终位置");
      assert.doesNotMatch(await evaluate(`document.querySelector("#status").textContent`), /最大的数字/);
      await evaluate(`document.querySelector("#reset").click()`);
    }
    await checkPauseResumeAndAuto("state.comparisons >= 2");
    await waitFor(`state.phase === "done"`);
    assert.match(await evaluate(`document.querySelector("#status").textContent`), /排序完成/);
    assert.equal(await evaluate(`document.querySelector("#step").disabled`), true);
    assert.equal(await evaluate(`document.querySelector("#auto").disabled`), true);
    const sorted = await evaluate(`Array.from(document.querySelectorAll(".bar"), (bar) => Number(bar.textContent))`);
    const expected = variant === "starter" ? [1, 2, 3, 5, 8, 8] : [8, 8, 5, 3, 2, 1];
    assert.deepEqual(sorted, expected);
    await evaluate(`document.querySelector("#reset").click(); document.querySelector("#auto").click()`);
    await waitFor("state.comparisons >= 1");
    await evaluate(`document.querySelector("#reset").click()`);
    await delay(200);
    assert.equal(await evaluate(`state.comparisons`), 0, "自动播放中重置必须取消旧计时器");
    assert.equal(await evaluate(`state.swaps`), 0);
    console.log(`✓ Chrome：排序动画师 ${variant} 单步、自动、暂停、完成与重置`);

    await openVariant("maze-pathfinder", variant, "globalThis.MazeLab && document.querySelectorAll('.cell').length === 49");
    await evaluate(`document.querySelector("#step").click()`);
    assert.equal(await evaluate("state.steps"), 1);
    const queuedCount = await evaluate("state.queue.length");
    assert.equal(queuedCount, 2);
    assert.equal(await evaluate(`document.querySelectorAll(".cell.queued").length`), queuedCount);
    assert.ok((await evaluate(`document.querySelector("#status").textContent`)).includes(`队伍里有 ${queuedCount} 个格子`));
    await evaluate(`document.querySelector("#reset").click()`);
    assert.equal(await evaluate("state.steps"), 0);
    await checkPauseResumeAndAuto("state.steps >= 2");
    await waitFor(`state.status === "found"`);
    const pathLength = await evaluate("state.path.length");
    assert.ok(pathLength > 1);
    assert.equal(await evaluate(`document.querySelectorAll(".cell.path").length`), pathLength);
    assert.match(await evaluate(`document.querySelector("#status").textContent`), /找到终点/);
    assert.equal(await evaluate(`document.querySelector("#step").disabled`), true);
    await evaluate(`state = MazeLab.createMazeState(["...", "###", "..."], { row: 0, column: 0 }, { row: 2, column: 2 }); render(); document.querySelector("#auto").click()`);
    await waitFor(`state.status === "no-path"`);
    assert.equal(await evaluate("state.steps"), 3);
    assert.match(await evaluate(`document.querySelector("#status").textContent`), /队伍空了/);
    await evaluate(`document.querySelector("#reset").click(); document.querySelector("#auto").click()`);
    await waitFor("state.steps >= 1");
    await evaluate(`document.querySelector("#reset").click()`);
    await delay(200);
    assert.equal(await evaluate("state.steps"), 0, "自动搜索中重置必须取消旧计时器");
    assert.equal(await evaluate("state.queue.length"), 1);
    console.log(`✓ Chrome：迷宫寻路器 ${variant} 单步、自动、暂停、找到/无路与重置`);
  }
} finally {
  if (cdp) cdp.close();
  chrome.kill("SIGTERM");
  await Promise.race([
    new Promise((resolve) => chrome.once("exit", resolve)),
    delay(2000),
  ]);
  await rm(profile, { recursive: true, force: true });
}
