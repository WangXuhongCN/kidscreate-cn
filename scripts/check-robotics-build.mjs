import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";

const pages = [
  "dist/projects/robot-parcel/index.html",
  "dist/projects/robot-parcel/starter/index.html",
  "dist/projects/robot-parcel/solution/index.html",
  "dist/projects/obstacle-car/index.html",
  "dist/projects/obstacle-car/starter/index.html",
  "dist/projects/obstacle-car/solution/index.html",
];

for (const page of pages) {
  assert.ok(existsSync(page), `${page} 未生成`);
  const html = await readFile(page, "utf8");
  if (page.endsWith("/starter/index.html") || page.endsWith("/solution/index.html")) {
    assert.match(html, /href="style.css"/);
    assert.ok(existsSync(page.replace("index.html", "style.css")));
    const script = html.match(/src="(robot.js|car.js)"/);
    assert.ok(script, `${page} 缺少本地脚本`);
    assert.ok(existsSync(page.replace("index.html", script[1])));
  } else {
    assert.match(html, /href="starter\/"/);
    assert.match(html, /href="solution\/"/);
  }
}

console.log("机器人章节构建页面、课程链接与静态资源检查通过。");
