import assert from "node:assert/strict";
import test from "node:test";
import { buildDownloadDocument, buildPreviewDocument } from "../src/interaction/document.js";

const documents = {
  html: "<main><p>你好</p></main>",
  css: "p { color: green; }",
  js: "document.querySelector('p').textContent = '你好';",
};

test("预览包含禁止网络连接的 CSP 和错误回报器", () => {
  const output = buildPreviewDocument(documents, "run-1");
  assert.match(output, /default-src 'none'/);
  assert.match(output, /connect-src 'none'/);
  assert.match(output, /form-action 'none'/);
  assert.match(output, /kidscreate-preview/);
  assert.match(output, /run-1/);
});

test("脚本和样式中的结束标签不会提前截断作品文档", () => {
  const output = buildPreviewDocument(
    { html: "", css: "/* </style> */", js: "const text = '</script>';" },
    "run-2",
  );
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
