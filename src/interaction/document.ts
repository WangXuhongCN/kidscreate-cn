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
  <style>${closeTagSafe(documents.css, "style")}</style>
</head>
<body>
${documents.html}
${channel === undefined ? "" : errorReporter(channel)}
<script>${closeTagSafe(documents.js, "script")}</script>
</body>
</html>`;
}

export function buildPreviewDocument(
  documents: EditorDocuments,
  channel: string,
): string {
  return buildDocument(documents, "作品预览", channel);
}

export function buildDownloadDocument(
  documents: EditorDocuments,
  title: string,
): string {
  return buildDocument(documents, title);
}
