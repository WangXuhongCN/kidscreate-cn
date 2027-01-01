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
  if (page === "dist/projects/greeting-card/index.html") {
    if (!/<iframe[^>]+sandbox="allow-scripts"/.test(html) || /allow-same-origin/.test(html)) {
      missingTargets.push(`${page}（预览 iframe 沙箱配置不符合预期）`);
    }
    if (!html.includes("不会上传") || !html.includes("localStorage")) {
      missingTargets.push(`${page}（缺少本地隐私说明）`);
    }
  }

  for (const match of html.matchAll(/href="([^"]+)"/g)) {
    const href = match[1].split("#")[0];
    if (!href.startsWith("/kidscreate-cn")) continue;

    const relativePath = href.replace(/^\/kidscreate-cn\/?/, "");
    if (relativePath.startsWith("_astro/")) continue;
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
