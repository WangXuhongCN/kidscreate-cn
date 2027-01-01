import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";

const pages = ["dist/index.html", "dist/projects/greeting-card/index.html"];
const missingTargets = [];

for (const page of pages) {
  if (!existsSync(page)) {
    missingTargets.push(`${page}（页面未生成）`);
    continue;
  }

  const html = await readFile(page, "utf8");
  for (const match of html.matchAll(/href="([^"]+)"/g)) {
    const href = match[1].split("#")[0];
    if (!href.startsWith("/kidscreate-cn")) continue;

    const relativePath = href.replace(/^\/kidscreate-cn\/?/, "");
    const target = relativePath
      ? path.join("dist", relativePath, "index.html")
      : "dist/index.html";
    if (!existsSync(target)) missingTargets.push(`${page} -> ${href}`);
  }
}

if (missingTargets.length > 0) {
  console.error(`发现失效的内部链接：\n${missingTargets.join("\n")}`);
  process.exit(1);
}

console.log("构建页面与内部链接检查通过。");
