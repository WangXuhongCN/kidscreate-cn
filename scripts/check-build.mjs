import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";

const pages = [
  "dist/index.html",
  "dist/projects/greeting-card/index.html",
  "dist/projects/forest-letter/index.html",
  "dist/projects/forest-letter/starter/index.html",
  "dist/projects/forest-letter/solution/index.html",
  "dist/projects/campus-event-home/index.html",
  "dist/projects/campus-event-home/starter/index.html",
  "dist/projects/campus-event-home/solution/index.html",
  "dist/projects/accessible-color-lab/index.html",
  "dist/projects/accessible-color-lab/starter/index.html",
  "dist/projects/accessible-color-lab/solution/index.html",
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

if (missingTargets.length > 0) {
  console.error(`发现失效的内部链接：\n${missingTargets.join("\n")}`);
  process.exit(1);
}

console.log("构建页面与内部链接检查通过。");
