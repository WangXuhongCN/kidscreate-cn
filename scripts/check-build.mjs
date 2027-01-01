import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";

const pages = [
  "dist/index.html",
  "dist/projects/greeting-card/index.html",
  "dist/projects/forest-letter/index.html",
  "dist/projects/forest-letter/starter/index.html",
  "dist/projects/forest-letter/solution/index.html",
  "dist/projects/magic-name-generator/index.html",
  "dist/projects/number-explorer/index.html",
];
const downloads = [
  "magic-name-generator/magic-name-generator-starter.zip",
  "magic-name-generator/magic-name-generator-solution.zip",
  "number-explorer/number-explorer-starter.zip",
  "number-explorer/number-explorer-solution.zip",
];
const missingTargets = [];
const baseUrl = "https://kidscreate.local/kidscreate-cn/";

for (const page of pages) {
  if (!existsSync(page)) {
    missingTargets.push(`${page}（页面未生成）`);
    continue;
  }

  const html = await readFile(page, "utf8");
  const pagePath = page === "dist/index.html"
    ? baseUrl
    : new URL(page.slice("dist/".length, -"index.html".length), baseUrl).href;

  for (const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const reference = match[1];
    if (reference.startsWith("#")) continue;

    const targetUrl = new URL(reference, pagePath);
    if (targetUrl.origin !== new URL(baseUrl).origin) continue;

    const relativePath = targetUrl.pathname.replace(/^\/kidscreate-cn\/?/, "");
    let target = path.join("dist", relativePath);
    if (!relativePath || targetUrl.pathname.endsWith("/")) {
      target = path.join(target, "index.html");
    } else if (!path.extname(target)) {
      target = path.join(target, "index.html");
    }

    if (!existsSync(target)) missingTargets.push(`${page} -> ${reference}`);
  }
}

for (const download of downloads) {
  const target = path.join("dist/projects", download);
  if (!existsSync(target)) {
    missingTargets.push(`${target}（Python 下载包未生成）`);
    continue;
  }
  const source = await readFile(path.join("public/projects", download));
  const built = await readFile(target);
  if (!source.equals(built)) missingTargets.push(`${target}（构建产物与源 zip 不一致）`);
}

if (missingTargets.length > 0) {
  console.error(`发现失效的内部链接：\n${missingTargets.join("\n")}`);
  process.exit(1);
}

console.log("构建页面、内部链接与 Python 下载包检查通过。");
