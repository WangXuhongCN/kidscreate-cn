import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";
import { unzipSync } from "fflate";

const projects = ["campus-event-home", "accessible-color-lab"];
const variants = ["starter", "solution"];

function projectDirectory(project) {
  return path.join("public/projects", project);
}

async function readVariant(project, variant, file) {
  return readFile(path.join(projectDirectory(project), variant, file), "utf8");
}

function attributes(source) {
  return Object.fromEntries([...source.matchAll(/([a-zA-Z_:][\w:.-]*)(?:="([^"]*)")?/g)]
    .map((match) => [match[1], match[2] ?? ""]));
}

class FakeElement {
  constructor(source, textContent = "") {
    this.attributes = attributes(source);
    this.id = this.attributes.id ?? "";
    this.dataset = {};
    for (const [name, value] of Object.entries(this.attributes)) {
      if (name.startsWith("data-")) {
        const key = name.slice(5).replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
        this.dataset[key] = value;
      }
    }
    this.textContent = textContent;
    this.value = this.attributes.value ?? "";
    this.hidden = Object.hasOwn(this.attributes, "hidden");
    this.checked = Object.hasOwn(this.attributes, "checked");
    this.disabled = false;
    this.listeners = new Map();
    const styleValues = new Map();
    this.style = {
      setProperty(name, value) {
        styleValues.set(name, value);
      },
      getPropertyValue(name) {
        return styleValues.get(name) ?? "";
      },
    };
  }

  addEventListener(event, listener) {
    this.listeners.set(event, listener);
  }

  setAttribute(name, value) {
    this.attributes[name] = String(value);
  }

  getAttribute(name) {
    return Object.hasOwn(this.attributes, name) ? this.attributes[name] : null;
  }

  dispatch(event) {
    const listener = this.listeners.get(event);
    assert.equal(typeof listener, "function", `${this.id || this.textContent} 缺少 ${event} 事件`);
    listener({ target: this });
  }

  click() {
    if (this.disabled) return;
    if (this.attributes.type === "checkbox") {
      this.checked = !this.checked;
      this.dispatch("change");
    } else {
      this.dispatch("click");
    }
  }
}

function createDocument(html) {
  const byId = new Map();
  const buttons = [];

  for (const match of html.matchAll(/<[a-z][\w-]*\b([^>]*\bid="[^"]+"[^>]*)>/g)) {
    const element = new FakeElement(match[1]);
    byId.set(element.id, element);
  }
  for (const match of html.matchAll(/<button\b([^>]*)>([^<]*)<\/button>/g)) {
    const button = new FakeElement(match[1], match[2].trim());
    buttons.push(button);
    if (button.id) byId.set(button.id, button);
  }

  const cards = [...html.matchAll(/<article\b([^>]*\bdata-category="[^"]+"[^>]*)>/g)]
    .map((match) => new FakeElement(match[1]));
  const selectorLists = new Map([
    ["[data-filter]", buttons.filter((button) => button.dataset.filter)],
    ["[data-category]", cards],
    [".details-toggle", buttons.filter((button) => button.getAttribute("class")?.split(" ").includes("details-toggle"))],
    ["[data-foreground][data-background]", buttons.filter((button) => button.dataset.foreground && button.dataset.background)],
  ]);

  return {
    getElementById(id) {
      return byId.get(id) ?? null;
    },
    querySelector(selector) {
      return selector.startsWith("#") ? byId.get(selector.slice(1)) ?? null : null;
    },
    querySelectorAll(selector) {
      return selectorLists.get(selector) ?? [];
    },
  };
}

function runProject(html, script) {
  const document = createDocument(html);
  vm.runInNewContext(script, { document });
  return document;
}

function luminance(hexColor) {
  const channels = [1, 3, 5].map((start) => {
    const value = Number.parseInt(hexColor.slice(start, start + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

function contrast(firstColor, secondColor) {
  const first = luminance(firstColor);
  const second = luminance(secondColor);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

function cssVariable(css, name) {
  const match = css.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`));
  assert.ok(match, `缺少 CSS 变量 --${name}`);
  return match[1];
}

test("校园课程要求同步可见时间与 datetime，并验收品牌色文字对比度", async () => {
  const content = await readFile("src/content/projects/campus-event-home.mdx", "utf8");
  assert.ok(content.includes('<time datetime="2027-04-16T10:00">4 月 16 日 10:00</time>'));
  assert.match(content, /可见文字和 `datetime` 必须一起改/);
  assert.match(content, /`datetime` 属性一致/);
  assert.match(content, /品牌文字对邻近浅色背景至少达到正文 4\.5:1/);
  assert.match(content, /白色按钮文字对品牌底色也至少达到 4\.5:1/);
  assert.match(content, /大字号至少达到 3:1/);
  assert.ok(contrast("#174d78", "#ffffff") >= 4.5, "课程给出的品牌色示例必须能搭配白字");
});

test("校园活动可见时间与机器可读值同步", async () => {
  for (const variant of variants) {
    const html = await readVariant("campus-event-home", variant, "index.html");
    const times = [...html.matchAll(/<time\b([^>]*)>([^<]+)<\/time>/g)];
    assert.ok(times.length >= 3, `${variant} 应包含活动开始时间`);

    for (const match of times) {
      const attrs = attributes(match[1]);
      const machine = attrs.datetime.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/);
      const visible = match[2].match(/(\d{1,2})\s*月\s*(\d{1,2})\s*日\s*(\d{1,2}):(\d{2})/);
      assert.ok(machine && visible, `${variant} 的时间格式不完整：${match[0]}`);
      assert.equal(machine[2], visible[1].padStart(2, "0"));
      assert.equal(machine[3], visible[2].padStart(2, "0"));
      assert.equal(machine[4], visible[3].padStart(2, "0"));
      assert.equal(machine[5], visible[4]);
      const date = new Date(Date.UTC(Number(machine[1]), Number(machine[2]) - 1, Number(machine[3]), Number(machine[4]), Number(machine[5])));
      assert.equal(date.getUTCMonth(), Number(machine[2]) - 1, "机器可读日期必须真实存在");
      assert.equal(date.getUTCDate(), Number(machine[3]));
    }
  }
});

test("两个校园版本的默认品牌、正文和提示色满足文字对比度", async () => {
  for (const variant of variants) {
    const css = await readVariant("campus-event-home", variant, "style.css");
    const brand = cssVariable(css, "brand");
    const paper = cssVariable(css, "paper");
    const surface = cssVariable(css, "surface");
    const muted = cssVariable(css, "muted");
    const accent = cssVariable(css, "accent");
    const accentInk = cssVariable(css, "accent-ink");

    for (const [foreground, background, label] of [
      [brand, paper, "品牌文字/页面"],
      [brand, surface, "品牌文字/卡片"],
      ["#ffffff", brand, "白字/品牌按钮"],
      [muted, paper, "次要文字/页面"],
      [muted, surface, "次要文字/卡片"],
      [accentInk, accent, "提示文字/提示底色"],
    ]) {
      assert.ok(contrast(foreground, background) >= 4.5, `${variant} ${label} 低于 4.5:1`);
    }
  }
});

for (const variant of variants) {
  test(`校园 ${variant} 的筛选、恢复与准备清单可持续回归`, async () => {
    const html = await readVariant("campus-event-home", variant, "index.html");
    const script = await readVariant("campus-event-home", variant, "script.js");
    const document = runProject(html, script);
    const filters = document.querySelectorAll("[data-filter]");
    const cards = document.querySelectorAll("[data-category]");

    for (const button of filters) {
      button.click();
      const selected = button.dataset.filter;
      const visible = cards.filter((card) => !card.hidden);
      assert.equal(visible.length, cards.filter((card) => selected === "all" || card.dataset.category === selected).length);
      assert.ok(visible.every((card) => selected === "all" || card.dataset.category === selected));
      assert.equal(button.getAttribute("aria-pressed"), "true");
      assert.ok(filters.filter((other) => other !== button).every((other) => other.getAttribute("aria-pressed") === "false"));
      assert.match(document.querySelector("#filter-status").textContent, new RegExp(`${visible.length} 项活动`));
    }

    for (const button of document.querySelectorAll(".details-toggle")) {
      const details = document.getElementById(button.getAttribute("aria-controls"));
      assert.equal(details.hidden, true);
      button.click();
      assert.equal(details.hidden, false);
      assert.equal(button.getAttribute("aria-expanded"), "true");
      assert.equal(button.textContent, "收起准备清单");
      button.click();
      assert.equal(details.hidden, true);
      assert.equal(button.getAttribute("aria-expanded"), "false");
      assert.equal(button.textContent, "看看要准备什么");
    }
  });

  test(`配色 ${variant} 的预设、交换、4.48/21/1 边界与禁用状态可持续回归`, async () => {
    const html = await readVariant("accessible-color-lab", variant, "index.html");
    const script = await readVariant("accessible-color-lab", variant, "script.js");
    const document = runProject(html, script);
    const foreground = document.querySelector("#foreground");
    const background = document.querySelector("#background");
    const ratio = document.querySelector("#contrast-ratio");

    assert.equal(document.querySelector("#normal-result").dataset.state, "pass");
    assert.equal(document.querySelector("#large-result").dataset.state, "pass");
    assert.equal(document.querySelector("#control-result").dataset.state, "pass");

    const presets = document.querySelectorAll("[data-foreground][data-background]");
    const gray = presets.find((button) => button.dataset.foreground === "#777777");
    gray.click();
    assert.equal(ratio.textContent, "4.48");
    assert.equal(document.querySelector("#normal-result").dataset.state, "fail", "4.48:1 不得误标为正文合格");
    assert.equal(document.querySelector("#large-result").dataset.state, "pass");
    assert.equal(document.querySelector("#control-result").dataset.state, "pass");
    assert.equal(document.querySelector("#preview").style.getPropertyValue("--preview-text"), "#777777");
    assert.equal(document.querySelector("#preview").style.getPropertyValue("--preview-bg"), "#ffffff");

    document.querySelector("#swap-colors").click();
    assert.equal(ratio.textContent, "4.48");
    assert.equal(foreground.value, "#ffffff");
    assert.equal(background.value, "#777777");
    assert.equal(document.querySelector("#foreground-value").textContent, "#FFFFFF");

    function setColors(first, second) {
      foreground.value = first;
      background.value = second;
      foreground.dispatch("input");
    }

    setColors("#000000", "#ffffff");
    assert.equal(ratio.textContent, "21.00");
    assert.equal(document.querySelector("#normal-result").dataset.state, "pass");
    setColors("#000000", "#000000");
    assert.equal(ratio.textContent, "1.00");
    assert.equal(document.querySelector("#normal-result").dataset.state, "fail");
    assert.equal(document.querySelector("#large-result").dataset.state, "fail");

    for (const preset of presets) {
      preset.click();
      assert.equal(foreground.value, preset.dataset.foreground);
      assert.equal(background.value, preset.dataset.background);
      assert.match(document.querySelector("#preset-status").textContent, /已/);
    }

    const checkbox = document.querySelector("#disabled-preview");
    const demo = document.querySelector("#demo-action");
    const message = document.querySelector("#action-message");
    checkbox.click();
    assert.equal(demo.disabled, true);
    assert.match(demo.textContent, /禁用|任务已满/);
    const disabledMessage = message.textContent;
    demo.click();
    assert.equal(message.textContent, disabledMessage, "禁用按钮不应触发动作");
    checkbox.click();
    assert.equal(demo.disabled, false);
    demo.click();
    assert.match(message.textContent, /演示状态/);
  });
}

test("两个项目的本地资源、起始 ZIP 与参考差异保持完整", async () => {
  for (const project of projects) {
    for (const variant of variants) {
      const html = await readVariant(project, variant, "index.html");
      const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
      assert.equal(new Set(ids).size, ids.length, `${project}/${variant} 有重复 ID`);
      assert.match(html, /<html lang="zh-CN">/);
      assert.match(html, /<meta name="viewport"/);

      for (const file of ["index.html", "style.css", "script.js"]) {
        const source = await readVariant(project, variant, file);
        assert.doesNotMatch(source, /(?:https?:)?\/\//, `${project}/${variant}/${file} 不应依赖外部资源`);
      }
    }

    assert.notEqual(
      await readVariant(project, "starter", "index.html"),
      await readVariant(project, "solution", "index.html"),
    );
    assert.notEqual(
      await readVariant(project, "starter", "style.css"),
      await readVariant(project, "solution", "style.css"),
    );

    const archive = unzipSync(await readFile(path.join(projectDirectory(project), "downloads", `${project}-starter.zip`)));
    assert.deepEqual(Object.keys(archive).sort(), ["starter/index.html", "starter/script.js", "starter/style.css"]);
    for (const file of ["index.html", "style.css", "script.js"]) {
      assert.deepEqual(
        Buffer.from(archive[`starter/${file}`]),
        await readFile(path.join(projectDirectory(project), "starter", file)),
        `${project} ZIP 中的 ${file} 与源文件不一致`,
      );
    }
  }
});
