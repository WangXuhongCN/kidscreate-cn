import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";

const port = process.env.CHROME_DEBUG_PORT ?? "9333";
const sleep = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

let pages;
for (let attempt = 0; attempt < 50; attempt += 1) {
  try {
    pages = await fetch(`http://127.0.0.1:${port}/json/list`).then((response) => response.json());
    if (pages.length) break;
  } catch {}
  await sleep(100);
}
assert.ok(pages?.length, "Chrome DevTools 端点不可用");

const socket = new WebSocket(pages.find((page) => page.type === "page").webSocketDebuggerUrl);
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
  if (message.method === "Runtime.exceptionThrown") exceptions.push(message.params.exceptionDetails.text);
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

function text(selector) {
  return evaluate(`document.querySelector(${JSON.stringify(selector)}).textContent`);
}

async function navigate(path) {
  await send("Page.navigate", { url: `file://${process.cwd()}/${path}` });
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const loaded = await evaluate("document.readyState === 'complete' && Boolean(document.querySelector('main'))");
    if (loaded) return;
    await sleep(100);
  }
  throw new Error(`页面未加载：${path}`);
}

async function click(selector) {
  const point = await evaluate(`(() => {
    const rect = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();
    return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
  })()`);
  await send("Input.dispatchMouseEvent", { type: "mousePressed", ...point, button: "left", clickCount: 1 });
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", ...point, button: "left", clickCount: 1 });
  await sleep(30);
}

async function key(keyValue, code, virtualKey) {
  const event = { key: keyValue, code, windowsVirtualKeyCode: virtualKey, nativeVirtualKeyCode: virtualKey };
  await send("Input.dispatchKeyEvent", { type: "keyDown", ...event });
  await send("Input.dispatchKeyEvent", { type: "keyUp", ...event });
  await sleep(30);
}

async function alignBucket(far = false) {
  await evaluate(`(() => {
    const dropX = Number.parseFloat(document.querySelector("#drop").style.getPropertyValue("--drop-x"));
    const control = document.querySelector("#bucket-control");
    control.value = ${far ? "(dropX <= 50 ? 90 : 10)" : "dropX"};
    control.dispatchEvent(new Event("input", { bubbles: true }));
  })()`);
}

async function waitFor(expression, timeout = 5000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await evaluate(expression)) return;
    await sleep(50);
  }
  throw new Error(`等待超时：${expression}；消息：${await text("#message")}`);
}

async function screenshot(name) {
  const result = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true });
  await writeFile(`/tmp/${name}.png`, Buffer.from(result.data, "base64"));
}

await send("Page.enable");
await send("Runtime.enable");
await send("Network.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 900, height: 900, deviceScaleFactor: 1, mobile: false });

const evidence = [];
for (const variant of ["starter", "solution"]) {
  requests.length = 0;
  await navigate(`public/projects/star-rescue/${variant}/index.html`);
  const goal = Number(await text("#goal"));
  assert.equal(await text("#score"), "0");
  await click("#move-right");
  assert.equal(await evaluate("document.querySelector('#ship').style.getPropertyValue('--lane')"), "3");
  assert.equal(await text("#score"), "0");
  await click("#move-right");
  assert.equal(await text("#score"), "1");
  await key("ArrowLeft", "ArrowLeft", 37);
  assert.equal(await evaluate("document.querySelector('#ship').style.getPropertyValue('--lane')"), "3");
  if (variant === "solution") {
    await key("d", "KeyD", 68);
    assert.equal(await evaluate("document.querySelector('#ship').style.getPropertyValue('--lane')"), "4");
    await key("a", "KeyA", 65);
    assert.equal(await evaluate("document.querySelector('#ship').style.getPropertyValue('--lane')"), "3");
  }

  while (Number(await text("#score")) < goal) {
    const difference = await evaluate("Number(document.querySelector('#friend').style.getPropertyValue('--lane')) - Number(document.querySelector('#ship').style.getPropertyValue('--lane'))");
    const selector = difference > 0 ? "#move-right" : "#move-left";
    for (let count = 0; count < Math.abs(difference); count += 1) await click(selector);
  }

  assert.match(await text("#message"), /救援完成/);
  const finalLane = await evaluate("document.querySelector('#ship').style.getPropertyValue('--lane')");
  await click("#move-left");
  assert.equal(await evaluate("document.querySelector('#ship').style.getPropertyValue('--lane')"), finalLane);
  await screenshot(`star-rescue-${variant}-final`);
  evidence.push({
    project: "star-rescue",
    variant,
    initialScore: 0,
    missedLaneScore: 0,
    matchedLaneScore: 1,
    keyboard: variant === "solution" ? "ArrowLeft, A, D" : "ArrowLeft",
    finalScore: goal,
    stoppedAfterGoal: true,
    externalRequests: requests.filter((url) => /^https?:/.test(url)),
  });
}

for (const variant of ["starter", "solution"]) {
  requests.length = 0;
  await navigate(`public/projects/rainbow-rain/${variant}/index.html`);
  const goal = Number(await text("#goal"));
  await click("#start-rain");
  assert.equal(await evaluate("document.querySelector('#start-rain').disabled"), true);
  await alignBucket();
  await waitFor("document.querySelector('#caught').textContent === '1'");
  await alignBucket(true);
  await waitFor("document.querySelector('#message').textContent.includes('落空')");
  assert.equal(await text("#caught"), "1");

  while (Number(await text("#caught")) < goal) {
    await alignBucket();
    const before = Number(await text("#caught"));
    await waitFor(`Number(document.querySelector('#caught').textContent) > ${before} || !document.querySelector('#start-rain').disabled`);
  }

  assert.equal(await text("#caught"), String(goal));
  assert.equal(await evaluate("document.querySelector('#drop').hidden"), true);
  assert.equal(await evaluate("document.querySelector('#start-rain').disabled"), false);
  assert.equal(await text("#start-rain"), "再玩一次");
  await screenshot(`rainbow-rain-${variant}-final`);
  await click("#start-rain");
  assert.equal(await text("#caught"), "0");
  assert.equal(await evaluate("document.querySelector('#start-rain').disabled"), true);
  evidence.push({
    project: "rainbow-rain",
    variant,
    caughtWhenAligned: 1,
    scoreAfterMiss: 1,
    finalScore: goal,
    stoppedAfterGoal: true,
    restartResetScore: 0,
    externalRequests: requests.filter((url) => /^https?:/.test(url)),
  });
}

assert.deepEqual(exceptions, []);
console.log(JSON.stringify({ browser: "Google Chrome headless", exceptions, evidence }, null, 2));
socket.close();
