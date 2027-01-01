import { buildDownloadDocument, buildPreviewDocument } from "../interaction/document.js";
import { greetingCardDemo as demo } from "../interaction/demo.js";
import {
  clearSavedWorkspace,
  loadWorkspace,
  resetWorkspace,
  saveWorkspace,
  type StorageLike,
} from "../interaction/workspace.js";
import type { EditorDocuments, EditorLanguage, WorkspaceState } from "../interaction/types.js";

const emptyPreview = `<!doctype html><html lang="zh-CN"><head><meta charset="UTF-8"><style>body{font-family:sans-serif;color:#59636b;display:grid;place-items:center;min-height:90vh}</style></head><body><p>点击“运行作品”，你的卡片会出现在这里。</p></body></html>`;

function required<T extends Element>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`互动组件缺少元素：${selector}`);
  return element;
}

function browserStorage(): StorageLike | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function initializeWorkbench(root: HTMLElement): void {
  const storage = browserStorage();
  const loaded = loadWorkspace(storage, demo);
  let state: WorkspaceState = loaded.state;
  let runNumber = 0;
  let activeChannel: string | null = null;
  let runtimeFailed = false;

  const editors: Record<EditorLanguage, HTMLTextAreaElement> = {
    html: required(root, '[data-editor="html"]'),
    css: required(root, '[data-editor="css"]'),
    js: required(root, '[data-editor="js"]'),
  };
  const stepButtons = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-step-id]"));
  const stepTitle = required<HTMLElement>(root, "[data-step-title]");
  const stepInstruction = required<HTMLElement>(root, "[data-step-instruction]");
  const saveStatus = required<HTMLElement>(root, "[data-save-status]");
  const runStatus = required<HTMLElement>(root, "[data-run-status]");
  const preview = required<HTMLIFrameElement>(root, "[data-preview]");
  const tabs = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-editor-tab]"));
  const panels = Array.from(root.querySelectorAll<HTMLElement>("[data-editor-panel]"));

  function showSaveStatus(message: string, ok = true): void {
    saveStatus.textContent = message;
    saveStatus.dataset.state = ok ? "saved" : "warning";
  }

  function persist(): void {
    const result = saveWorkspace(storage, demo, state);
    showSaveStatus(result.message, result.ok);
  }

  function showStep(): void {
    const step = demo.steps.find((item) => item.id === state.activeStepId) ?? demo.steps[0];
    stepTitle.textContent = step.title;
    stepInstruction.textContent = step.instruction;
    stepButtons.forEach((button) => {
      if (button.dataset.stepId === step.id) button.setAttribute("aria-current", "step");
      else button.removeAttribute("aria-current");
    });
  }

  function showDocuments(): void {
    (Object.keys(editors) as EditorLanguage[]).forEach((language) => {
      editors[language].value = state.documents[language];
    });
  }

  function clearPreview(message: string): void {
    activeChannel = null;
    preview.srcdoc = emptyPreview;
    runStatus.textContent = message;
    runStatus.dataset.state = "idle";
  }

  function applyState(nextState: WorkspaceState): void {
    state = nextState;
    showDocuments();
    showStep();
  }

  function activateTab(language: EditorLanguage, moveFocus = false): void {
    tabs.forEach((tab) => {
      const selected = tab.dataset.editorTab === language;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
      if (selected && moveFocus) tab.focus();
    });
    panels.forEach((panel) => {
      panel.hidden = panel.dataset.editorPanel !== language;
    });
  }

  stepButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const stepId = button.dataset.stepId;
      if (!stepId || !demo.steps.some((step) => step.id === stepId)) return;
      state = { ...state, activeStepId: stepId, updatedAt: new Date().toISOString() };
      showStep();
      persist();
    });
  });

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => activateTab(tab.dataset.editorTab as EditorLanguage));
    tab.addEventListener("keydown", (event) => {
      let nextIndex: number | null = null;
      if (event.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
      if (event.key === "ArrowLeft") nextIndex = (index - 1 + tabs.length) % tabs.length;
      if (event.key === "Home") nextIndex = 0;
      if (event.key === "End") nextIndex = tabs.length - 1;
      if (nextIndex === null) return;
      event.preventDefault();
      activateTab(tabs[nextIndex].dataset.editorTab as EditorLanguage, true);
    });
  });

  (Object.keys(editors) as EditorLanguage[]).forEach((language) => {
    editors[language].addEventListener("input", () => {
      const documents: EditorDocuments = {
        ...state.documents,
        [language]: editors[language].value,
      };
      state = { ...state, documents, updatedAt: new Date().toISOString() };
      persist();
    });
  });

  required<HTMLButtonElement>(root, "[data-run]").addEventListener("click", () => {
    runNumber += 1;
    activeChannel = `${demo.id}-${Date.now()}-${runNumber}`;
    runtimeFailed = false;
    runStatus.textContent = "正在运行作品……";
    runStatus.dataset.state = "running";
    preview.srcdoc = buildPreviewDocument(state.documents, activeChannel);
  });

  preview.addEventListener("load", () => {
    if (!activeChannel || runtimeFailed) return;
    runStatus.textContent = "作品已运行。继续修改后，再点一次运行查看变化。";
    runStatus.dataset.state = "success";
  });

  window.addEventListener("message", (event) => {
    if (event.source !== preview.contentWindow || !activeChannel) return;
    const data = event.data as Record<string, unknown> | null;
    if (
      !data ||
      data.source !== "kidscreate-preview" ||
      data.channel !== activeChannel ||
      data.type !== "error"
    ) return;

    runtimeFailed = true;
    runStatus.textContent = "作品遇到了代码问题。请检查 HTML 或 JS 的括号和引号是否配对，再运行一次。";
    runStatus.dataset.state = "error";
  });

  required<HTMLButtonElement>(root, "[data-reset]").addEventListener("click", () => {
    if (!window.confirm("要放弃当前修改，恢复为起始版本吗？可以先下载作品留档。")) return;
    applyState(resetWorkspace(demo));
    persist();
    clearPreview("已恢复起始版本，点击“运行作品”查看。");
  });

  required<HTMLButtonElement>(root, "[data-clear]").addEventListener("click", () => {
    if (!window.confirm("要清除这个浏览器里保存的卡片进度吗？下载的作品文件不会受影响。")) return;
    const result = clearSavedWorkspace(storage, demo);
    applyState(resetWorkspace(demo));
    showSaveStatus(result.message, result.ok);
    clearPreview("本地进度已处理，点击“运行作品”重新开始。");
  });

  required<HTMLButtonElement>(root, "[data-download]").addEventListener("click", () => {
    const documentText = buildDownloadDocument(state.documents, demo.title);
    const blob = new Blob([documentText], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = demo.downloadFileName;
    root.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    runStatus.textContent = "已生成作品文件，下载后可以双击打开。";
    runStatus.dataset.state = "success";
  });

  showDocuments();
  showStep();
  showSaveStatus(loaded.message, loaded.storageAvailable);
}
