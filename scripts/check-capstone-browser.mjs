import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { access, mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const chromePath = process.env.CHROME_BIN || "/usr/bin/google-chrome";
const profile = await mkdtemp(path.join(os.tmpdir(), "capstone-browser-"));
const chrome = spawn(chromePath, [
  "--headless=new",
  "--no-sandbox",
  "--disable-gpu",
  "--disable-dev-shm-usage",
  "--remote-debugging-port=0",
  "--remote-allow-origins=*",
  `--user-data-dir=${profile}`,
  "about:blank"
], { stdio: ["ignore", "ignore", "pipe"] });

let socket;
const browserErrors = [];

function delay(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

async function devtoolsPort() {
  const portFile = path.join(profile, "DevToolsActivePort");
  for (let attempt = 0; attempt < 100; attempt += 1) {
    try {
      await access(portFile);
      return Number((await readFile(portFile, "utf8")).split("\n")[0]);
    } catch {
      await delay(50);
    }
  }
  throw new Error("Chrome 调试端口未能启动");
}

try {
  const port = await devtoolsPort();
  const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const page = targets.find((target) => target.type === "page");
  assert.ok(page?.webSocketDebuggerUrl, "找不到 Chrome 页面");
  socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve, { once: true });
    socket.addEventListener("error", reject, { once: true });
  });

  let commandId = 0;
  const pending = new Map();
  socket.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    if (message.id) {
      const handler = pending.get(message.id);
      if (!handler) return;
      pending.delete(message.id);
      if (message.error) handler.reject(new Error(message.error.message));
      else handler.resolve(message.result);
      return;
    }
    if (message.method === "Runtime.exceptionThrown") {
      browserErrors.push(message.params.exceptionDetails.text);
    }
    if (message.method === "Runtime.consoleAPICalled" && message.params.type === "error") {
      browserErrors.push(message.params.args.map((argument) => argument.value || argument.description).join(" "));
    }
  });

  function send(method, params = {}) {
    commandId += 1;
    return new Promise((resolve, reject) => {
      pending.set(commandId, { resolve, reject });
      socket.send(JSON.stringify({ id: commandId, method, params }));
    });
  }

  async function evaluate(expression) {
    const result = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    return result.result.value;
  }

  async function openProject(slug, variant, width = 1280) {
    await send("Emulation.setDeviceMetricsOverride", { width, height: 900, deviceScaleFactor: 1, mobile: false });
    const url = pathToFileURL(path.resolve("public/projects", slug, variant, "index.html")).href;
    await send("Page.navigate", { url });
    for (let attempt = 0; attempt < 100; attempt += 1) {
      if (await evaluate("document.readyState === 'complete' && !!document.querySelector('main')")) return;
      await delay(30);
    }
    throw new Error(`${slug}/${variant} 页面未能加载`);
  }

  async function assertMobileLayout(slug) {
    await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: false });
    await delay(60);
    const layout = await evaluate(`(() => ({
      viewport: innerWidth,
      pageWidth: document.documentElement.scrollWidth,
      columns: getComputedStyle(document.querySelector(${slug === "little-city-dispatcher" ? "'#city-map'" : "'.experiment-facts'"})).gridTemplateColumns
    }))()`);
    assert.ok(layout.pageWidth <= layout.viewport, `${slug} 窄屏出现横向溢出：${layout.pageWidth}/${layout.viewport}`);
    if (slug === "little-city-dispatcher") assert.doesNotMatch(layout.columns, / /, "城市地图窄屏应为单列");
  }

  await send("Page.enable");
  await send("Runtime.enable");

  await openProject("school-science-fair", "starter");
  let result = await evaluate(`(() => {
    document.querySelector('[data-exhibit="bridge"]').click();
    document.getElementById('best-choice').value = '平铺';
    document.getElementById('check-explanation').click();
    return {
      title: document.getElementById('exhibit-title').textContent,
      bars: document.querySelectorAll('.bar-row').length,
      feedback: document.getElementById('explanation-feedback').textContent
    };
  })()`);
  assert.equal(result.title, "纸桥形状与承重表现");
  assert.equal(result.bars, 3);
  assert.match(result.feedback, /再核对平均值/);
  result = await evaluate(`(() => {
    ScienceFair.exhibits[0].categories.forEach((category) => { category.trials = []; });
    document.querySelector('[data-exhibit="light"]').click();
    document.getElementById('best-choice').value = '窗边';
    document.getElementById('check-explanation').click();
    return {
      best: ScienceFair.bestCategory(ScienceFair.exhibits[0]),
      values: [...document.querySelectorAll('.bar-value')].map((element) => element.textContent),
      widths: [...document.querySelectorAll('.bar-fill')].map((element) => element.getBoundingClientRect().width),
      feedback: document.getElementById('explanation-feedback').textContent
    };
  })()`);
  assert.equal(result.best, null);
  assert.deepEqual(result.values, ["暂无数据", "暂无数据", "暂无数据"]);
  assert.deepEqual(result.widths, [0, 0, 0]);
  assert.match(result.feedback, /无法判断最佳组/);
  await assertMobileLayout("school-science-fair");
  console.log("✓ 科学博览会起始版：展位切换、错误反馈、空数据无法判断和零宽图，窄屏通过");

  await openProject("school-science-fair", "solution");
  result = await evaluate(`(() => {
    document.querySelector('[data-exhibit="sugar"]').click();
    document.querySelector('[data-mode="trials"]').click();
    document.getElementById('best-choice').value = '50 ℃';
    document.getElementById('claim-choice').value = 'careful';
    document.getElementById('check-explanation').click();
    return {
      title: document.getElementById('exhibit-title').textContent,
      bars: document.querySelectorAll('.bar-row').length,
      feedback: document.getElementById('explanation-feedback').textContent,
      tableRows: document.querySelectorAll('#table-body tr').length
    };
  })()`);
  assert.equal(result.title, "水温与方糖溶解时间");
  assert.equal(result.bars, 9);
  assert.equal(result.tableRows, 3);
  assert.match(result.feedback, /讲解完整/);
  result = await evaluate(`(() => {
    document.getElementById('claim-choice').value = '';
    document.getElementById('check-explanation').click();
    const blankFeedback = document.getElementById('explanation-feedback').textContent;
    ScienceFair.exhibits[0].categories.forEach((category) => { category.trials = []; });
    document.querySelector('[data-exhibit="light"]').click();
    document.querySelector('[data-mode="average"]').click();
    document.getElementById('best-choice').value = '窗边';
    document.getElementById('claim-choice').value = 'careful';
    document.getElementById('check-explanation').click();
    const emptyFeedback = document.getElementById('explanation-feedback').textContent;
    const emptyValues = [...document.querySelectorAll('.bar-value')].map((element) => element.textContent);
    document.querySelector('[data-mode="trials"]').click();
    const emptyTrials = document.querySelector('.empty-chart')?.textContent;
    ScienceFair.exhibits[0].categories.forEach((category) => { category.trials = [0, 0, 0]; });
    document.querySelector('[data-exhibit="sugar"]').click();
    document.querySelector('[data-exhibit="light"]').click();
    document.querySelector('[data-mode="average"]').click();
    return {
      blankFeedback,
      emptyFeedback,
      emptyValues,
      emptyTrials,
      zeroWidths: [...document.querySelectorAll('.bar-fill')].map((element) => element.getBoundingClientRect().width),
      zeroValues: [...document.querySelectorAll('.bar-value')].map((element) => element.textContent)
    };
  })()`);
  assert.match(result.blankFeedback, /请先选择结论范围/);
  assert.doesNotMatch(result.blankFeedback, /一定如此/);
  assert.match(result.emptyFeedback, /无法判断最佳组/);
  assert.deepEqual(result.emptyValues, ["暂无数据", "暂无数据", "暂无数据"]);
  assert.match(result.emptyTrials, /暂无逐轮记录/);
  assert.deepEqual(result.zeroWidths, [0, 0, 0]);
  assert.deepEqual(result.zeroValues, ["0 厘米", "0 厘米", "0 厘米"]);
  await assertMobileLayout("school-science-fair");
  console.log("✓ 科学博览会参考版：空白结论、空数据、逐轮空图和真实零值，窄屏通过");

  await openProject("little-city-dispatcher", "starter");
  result = await evaluate(`(() => {
    const disabledAtStart = [document.querySelector('[data-destination="home"]').disabled, document.querySelector('[data-destination="museum"]').disabled];
    for (let round = 0; round < 6; round += 1) document.getElementById('run-round').click();
    const firstLog = document.querySelector('#journey-log li').textContent;
    const finished = document.getElementById('run-round').disabled;
    const summary = document.getElementById('final-summary').textContent;
    document.getElementById('reset-city').click();
    return { disabledAtStart, finished, summary, firstLog, round: document.getElementById('round-status').textContent };
  })()`);
  assert.deepEqual(result.disabledAtStart, [true, true]);
  assert.equal(result.finished, true);
  assert.match(result.summary, /六轮结束/);
  assert.match(result.firstLog, /阿禾、小满在云朵小区上车/);
  assert.match(result.firstLog, /阿禾在绘本图书馆下车/);
  assert.match(result.firstLog, /晶晶、阳阳在绘本图书馆开始等候/);
  assert.match(result.round, /第 1 \/ 6 轮/);
  await assertMobileLayout("little-city-dispatcher");
  console.log("✓ 城市调度起始版：路线边界、六轮结束和重置，窄屏通过");

  await openProject("little-city-dispatcher", "solution");
  result = await evaluate(`(() => {
    document.getElementById('boarding-rule').value = 'nearest';
    document.getElementById('run-round').click();
    const firstLog = document.querySelector('#journey-log li').textContent;
    const servedAfterFirst = document.getElementById('served-count').textContent;
    for (let round = 1; round < 6; round += 1) {
      document.getElementById('suggest-route').click();
      document.getElementById('run-round').click();
    }
    const summary = document.getElementById('final-summary').textContent;
    const finished = document.getElementById('run-round').disabled;
    document.getElementById('reset-city').click();
    return { firstLog, servedAfterFirst, summary, finished, round: document.getElementById('round-status').textContent };
  })()`);
  assert.match(result.firstLog, /阿禾、小满在云朵小区上车（2人）/);
  assert.match(result.firstLog, /阿禾在绘本图书馆下车（1人）/);
  assert.match(result.firstLog, /晶晶、阳阳在绘本图书馆开始等候（新增2人）/);
  assert.equal(result.servedAfterFirst, "1 人");
  assert.match(result.summary, /六轮结束/);
  assert.equal(result.finished, true);
  assert.match(result.round, /第 1 \/ 6 轮/);
  await assertMobileLayout("little-city-dispatcher");
  console.log("✓ 城市调度参考版：优先规则、路线建议、六轮结束和重置，窄屏通过");

  assert.deepEqual(browserErrors, [], `浏览器控制台错误：${browserErrors.join("；")}`);
  console.log("浏览器交互检查全部通过，控制台无错误。");
} finally {
  if (socket) socket.close();
  if (chrome.exitCode === null && chrome.signalCode === null) {
    const exited = new Promise((resolve) => chrome.once("exit", resolve));
    chrome.kill("SIGTERM");
    await exited;
  }
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
}
