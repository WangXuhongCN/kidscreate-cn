import { readFile } from "node:fs/promises";

const css = await readFile(new URL("../src/styles/global.css", import.meta.url), "utf8");
const rules = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].map(([, selector, body]) => ({
  selector: selector.trim(),
  body,
}));

function getRule(selector) {
  const rule = rules.find((candidate) => candidate.selector === selector);
  if (!rule) throw new Error(`找不到样式规则：${selector}`);
  return rule.body;
}

function getColor(body, property) {
  const color = body.match(new RegExp(`${property}:\\s*(#[\\da-f]{6})`, "i"))?.[1];
  if (!color) throw new Error(`找不到六位颜色声明：${property}`);
  return color;
}

function luminance(hex) {
  const channels = [1, 3, 5].map((start) => {
    const value = Number.parseInt(hex.slice(start, start + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrastRatio(first, second) {
  const [lighter, darker] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}

const focusBody = getRule("a:focus-visible");
const focusColor = focusBody.match(/outline:\s*3px\s+solid\s+(#[\da-f]{6})/i)?.[1];
if (!focusColor) throw new Error("焦点规则必须使用六位颜色的 3px 实线轮廓");

const cardRule = rules.find((rule) =>
  rule.selector.split(",").map((selector) => selector.trim()).includes(".project-card"),
);
if (!cardRule) throw new Error("找不到项目卡片样式规则");

const backgrounds = {
  页面底色: getColor(getRule(":root"), "background"),
  卡片背景: getColor(cardRule.body, "background"),
};

const failures = [];
for (const [name, background] of Object.entries(backgrounds)) {
  const ratio = contrastRatio(focusColor, background);
  console.log(`焦点轮廓 ${focusColor} 与${name} ${background}：${ratio.toFixed(2)}:1`);
  if (ratio < 3) failures.push(`${name}仅 ${ratio.toFixed(2)}:1`);
}

if (failures.length > 0) {
  console.error(`焦点轮廓对比度不足：${failures.join("；")}`);
  process.exit(1);
}

console.log("焦点轮廓对比度检查通过。");
