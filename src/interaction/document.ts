import type { EditorDocuments } from "./types.js";

const contentSecurityPolicy = [
  "default-src 'none'",
  "script-src 'unsafe-inline'",
  "style-src 'unsafe-inline'",
  "img-src data: blob:",
  "media-src data: blob:",
  "font-src data:",
  "connect-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join("; ");

const previewGuardContentSecurityPolicy = [
  "default-src 'none'",
  "script-src 'unsafe-inline'",
  "style-src 'unsafe-inline'",
  "child-src 'none'",
  "frame-src 'none'",
  "connect-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join("; ");

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function closeTagSafe(value: string, tag: "script" | "style"): string {
  return value.replace(new RegExp(`</${tag}`, "gi"), `<\\/${tag}`);
}

function errorReporter(channel: string): string {
  const serializedChannel = JSON.stringify(channel).replaceAll("<", "\\u003c");
  return `<script>
(() => {
  const reportError = () => parent.postMessage({
    source: "kidscreate-preview",
    channel: ${serializedChannel},
    type: "error"
  }, "*");
  window.addEventListener("error", reportError);
  window.addEventListener("unhandledrejection", reportError);
})();
</script>`;
}

function previewGuardRelay(channel: string): string {
  const serializedChannel = JSON.stringify(channel).replaceAll("<", "\\u003c");
  return `<script>
(() => {
  window.addEventListener("message", (event) => {
    const preview = document.querySelector("iframe");
    const data = event.data;
    if (!preview || event.source !== preview.contentWindow || !data) return;
    if (data.source !== "kidscreate-preview" || data.channel !== ${serializedChannel}) return;
    if (data.type !== "error") return;
    parent.postMessage(data, "*");
  });
})();
</script>`;
}

function buildDocument(
  documents: EditorDocuments,
  title: string,
  channel?: string,
): string {
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="${contentSecurityPolicy}">
  <title>${escapeHtml(title)}</title>
  ${channel === undefined ? "" : errorReporter(channel)}
  <style>${closeTagSafe(documents.css, "style")}</style>
</head>
<body>
${documents.html}
<script>${closeTagSafe(documents.js, "script")}</script>
</body>
</html>`;
}

export function buildPreviewDocument(
  documents: EditorDocuments,
  channel: string,
): string {
  const previewDocument = buildDocument(documents, "作品预览", channel);
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="${previewGuardContentSecurityPolicy}">
  <title>作品隔离边界</title>
  <style>body{margin:0}iframe{display:block;width:100%;height:100vh;border:0}</style>
</head>
<body>
${previewGuardRelay(channel)}
<iframe title="代码运行区域" sandbox="allow-scripts" referrerpolicy="no-referrer" srcdoc="${escapeHtml(previewDocument)}"></iframe>
</body>
</html>`;
}

export function buildDownloadDocument(
  documents: EditorDocuments,
  title: string,
): string {
  return buildDocument(documents, title);
}
