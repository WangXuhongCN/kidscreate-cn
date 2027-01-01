import assert from "node:assert/strict";
import test from "node:test";
import { buildDownloadDocument, buildPreviewDocument } from "../src/interaction/document.js";

const documents = {
  html: "<main><p>你好</p></main>",
  css: "p { color: green; }",
  js: "document.querySelector('p').textContent = '你好';",
};

function innerPreviewDocument(output: string): string {
  const source = output.match(/<iframe[^>]+srcdoc="([^"]+)"[^>]*>/)?.[1];
  assert.ok(source, "外层守卫应包含内层 srcdoc");
  return source
    .replaceAll("&quot;", '"')
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&amp;", "&");
}

test("预览包含外层导航守卫、内层 CSP 和错误回报转发", () => {
  const output = buildPreviewDocument(documents, "run-1");
  const inner = innerPreviewDocument(output);
  assert.match(output, /child-src 'none'/);
  assert.match(output, /frame-src 'none'/);
  assert.match(output, /sandbox="allow-scripts"/);
  assert.ok(output.indexOf("kidscreate-preview") < output.indexOf("<iframe"));
  assert.match(output, /default-src 'none'/);
  assert.match(output, /connect-src 'none'/);
  assert.match(inner, /form-action 'none'/);
  assert.match(inner, /kidscreate-preview/);
  assert.match(inner, /run-1/);
});

test("错误回报器先于任何用户 HTML 脚本安装", () => {
  const earlyHtml = '<script>throw new Error("early")</script><p>错误测试</p>';
  const inner = innerPreviewDocument(buildPreviewDocument(
    { ...documents, html: earlyHtml, js: "" },
    "run-early",
  ));
  assert.ok(inner.indexOf("kidscreate-preview") < inner.indexOf(earlyHtml));
});

test("脚本和样式中的结束标签不会提前截断作品文档", () => {
  const output = innerPreviewDocument(buildPreviewDocument(
    { html: "", css: "/* </style> */", js: "const text = '</script>';" },
    "run-2",
  ));
  assert.doesNotMatch(output, /const text = '<\/script>'/);
  assert.match(output, /const text = '<\\\/script>'/);
  assert.match(output, /<\\\/style/);
});

test("下载文档不包含宿主错误回报器并转义标题", () => {
  const output = buildDownloadDocument(documents, "我的 <作品>");
  assert.doesNotMatch(output, /kidscreate-preview/);
  assert.match(output, /<title>我的 &lt;作品&gt;<\/title>/);
  assert.match(output, /document\.querySelector/);
});
