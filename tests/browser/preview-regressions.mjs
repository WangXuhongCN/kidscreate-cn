import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve } from "node:path";
import { chromium } from "playwright";

const dist = resolve("dist");
const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
};

const server = createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url ?? "/", "http://localhost").pathname);
    if (!pathname.startsWith("/kidscreate-cn/")) {
      response.writeHead(404).end();
      return;
    }
    const relative = pathname.slice("/kidscreate-cn/".length);
    const file = relative === "" || relative.endsWith("/") ? `${relative}index.html` : relative;
    const target = resolve(dist, file);
    if (!target.startsWith(`${dist}/`)) {
      response.writeHead(403).end();
      return;
    }
    const body = await readFile(target);
    response.writeHead(200, { "content-type": contentTypes[extname(target)] ?? "application/octet-stream" });
    response.end(body);
  } catch {
    response.writeHead(404).end();
  }
});

await new Promise((resolveListen) => server.listen(0, "127.0.0.1", resolveListen));
const address = server.address();
assert.ok(address && typeof address === "object");
const base = `http://127.0.0.1:${address.port}/kidscreate-cn`;
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN || undefined,
  headless: true,
  args: ["--no-sandbox"],
});

try {
  const context = await browser.newContext();
  const page = await context.newPage();
  const requests = [];
  const pageErrors = [];
  page.on("request", (request) => requests.push({ url: request.url(), type: request.resourceType() }));
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.goto(`${base}/projects/greeting-card/`);

  await page.locator("[data-run]").click();
  let frame = await findPreviewFrame(page, "#change-greeting");
  await frame.locator("#change-greeting").click();
  assert.equal(await frame.locator(".greeting").textContent(), "你好，小创作者！");
  assert.equal(await frame.evaluate(() => origin), "null");

  requests.length = 0;
  await setDocuments(page, {
    html: `<a id="probe" href="${base}/?from-preview=link">打开链接</a>`,
    js: "",
  });
  frame = await findPreviewFrame(page, "#probe");
  await frame.locator("#probe").click({ noWaitAfter: true });
  await page.waitForTimeout(250);
  assert.equal(frame.url().includes("from-preview=link"), false);
  assert.deepEqual(requests.filter((request) => request.url.includes("from-preview=link")), []);

  requests.length = 0;
  await setDocuments(page, {
    html: `<a id="parent-probe" target="_parent" href="${base}/?from-preview=parent">打开父页面</a>`,
    js: "",
  });
  frame = await findPreviewFrame(page, "#parent-probe");
  await frame.locator("#parent-probe").click({ noWaitAfter: true });
  await page.waitForTimeout(250);
  assert.equal(page.url(), `${base}/projects/greeting-card/`);
  assert.deepEqual(requests.filter((request) => request.url.includes("from-preview=parent")), []);

  requests.length = 0;
  await setDocuments(page, {
    html: '<p id="still-here">没有导航</p>',
    js: `location.href = ${JSON.stringify(`${base}/?from-preview=js`)};`,
  });
  await page.waitForTimeout(250);
  const innerFrames = page.frames().filter((candidate) => candidate.parentFrame()?.parentFrame() === page.mainFrame());
  assert.equal(innerFrames.length, 1);
  frame = innerFrames[0];
  assert.equal(frame.url().includes("from-preview=js"), false);
  assert.deepEqual(requests.filter((request) => request.url.includes("from-preview=js")), []);

  await setDocuments(page, {
    html: '<script>throw new Error("early html failure")</script><p>错误测试</p>',
    js: "",
  });
  await page.waitForFunction(() => document.querySelector("[data-run-status]")?.getAttribute("data-state") === "error");
  assert.match(await page.locator("[data-run-status]").textContent(), /HTML 或 JS/);
  assert.ok(pageErrors.some((message) => message.includes("early html failure")));

  console.log("Chromium/Chrome 回归通过：正常交互、链接/父页面/JS 自导航零请求、早期 HTML 异常错误提示。");
  await context.close();
} finally {
  await browser.close();
  await new Promise((resolveClose) => server.close(resolveClose));
}

async function setDocuments(page, documents) {
  await page.locator('[data-editor-tab="html"]').click();
  await page.locator('[data-editor="html"]').fill(documents.html);
  await page.locator('[data-editor-tab="js"]').click();
  await page.locator('[data-editor="js"]').fill(documents.js);
  await page.locator("[data-run]").click();
}

async function findPreviewFrame(page, selector) {
  const deadline = Date.now() + 3000;
  while (Date.now() < deadline) {
    for (const frame of page.frames()) {
      if (frame.parentFrame()?.parentFrame() !== page.mainFrame()) continue;
      try {
        if (await frame.locator(selector).count()) return frame;
      } catch {
        continue;
      }
    }
    await page.waitForTimeout(50);
  }
  throw new Error(`找不到包含 ${selector} 的内层预览`);
}
