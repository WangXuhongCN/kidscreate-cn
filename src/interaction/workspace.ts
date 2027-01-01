import { WORKSPACE_VERSION } from "./demo.js";
import type {
  EditorDocuments,
  EditorLanguage,
  InteractionDemo,
  WorkspaceState,
} from "./types.js";

export const MAX_DOCUMENT_LENGTH = 20_000;
export const MAX_SERIALIZED_LENGTH = 65_000;

const languages: EditorLanguage[] = ["html", "css", "js"];

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface LoadWorkspaceResult {
  state: WorkspaceState;
  storageAvailable: boolean;
  message: string;
}

export interface StorageResult {
  ok: boolean;
  message: string;
}

export function createInitialWorkspace(demo: InteractionDemo): WorkspaceState {
  return {
    version: WORKSPACE_VERSION,
    projectId: demo.id,
    activeStepId: demo.steps[0].id,
    documents: { ...demo.initialDocuments },
    updatedAt: new Date().toISOString(),
  };
}

export function resetWorkspace(demo: InteractionDemo): WorkspaceState {
  return createInitialWorkspace(demo);
}

export function serializeWorkspace(state: WorkspaceState): string {
  return JSON.stringify(state);
}

function isValidDocuments(value: unknown): value is EditorDocuments {
  if (!value || typeof value !== "object") return false;

  return languages.every((language) => {
    const document = (value as Record<string, unknown>)[language];
    return typeof document === "string" && document.length <= MAX_DOCUMENT_LENGTH;
  });
}

function parseWorkspace(raw: string, demo: InteractionDemo): WorkspaceState | null {
  if (raw.length > MAX_SERIALIZED_LENGTH) return null;

  try {
    const saved = JSON.parse(raw) as Record<string, unknown>;
    const validStep = demo.steps.some((step) => step.id === saved.activeStepId);

    if (
      saved.version !== WORKSPACE_VERSION ||
      saved.projectId !== demo.id ||
      !validStep ||
      !isValidDocuments(saved.documents) ||
      typeof saved.updatedAt !== "string"
    ) {
      return null;
    }

    return {
      version: WORKSPACE_VERSION,
      projectId: demo.id,
      activeStepId: saved.activeStepId as string,
      documents: { ...saved.documents },
      updatedAt: saved.updatedAt,
    };
  } catch {
    return null;
  }
}

export function loadWorkspace(
  storage: StorageLike | null,
  demo: InteractionDemo,
): LoadWorkspaceResult {
  if (!storage) {
    return {
      state: createInitialWorkspace(demo),
      storageAvailable: false,
      message: "浏览器没有开放本地保存。你仍能编辑、运行和下载，但刷新后不会保留修改。",
    };
  }

  try {
    const raw = storage.getItem(demo.storageKey);
    if (raw === null) {
      return {
        state: createInitialWorkspace(demo),
        storageAvailable: true,
        message: "修改会自动保存在当前浏览器，不会上传。",
      };
    }

    const state = parseWorkspace(raw, demo);
    if (state) {
      return {
        state,
        storageAvailable: true,
        message: "已恢复这个浏览器里保存的作品。",
      };
    }

    return {
      state: createInitialWorkspace(demo),
      storageAvailable: true,
      message: "旧进度无法读取或版本不兼容，已打开起始版本；下一次修改会重新保存。",
    };
  } catch {
    return {
      state: createInitialWorkspace(demo),
      storageAvailable: false,
      message: "本地保存暂时不可用。你仍能编辑、运行和下载，但刷新后不会保留修改。",
    };
  }
}

export function saveWorkspace(
  storage: StorageLike | null,
  demo: InteractionDemo,
  state: WorkspaceState,
): StorageResult {
  if (!storage) {
    return { ok: false, message: "本地保存不可用，请先下载作品留档。" };
  }

  const serialized = serializeWorkspace(state);
  if (serialized.length > MAX_SERIALIZED_LENGTH || !parseWorkspace(serialized, demo)) {
    return { ok: false, message: "作品太大，暂时无法本地保存，请先下载作品留档。" };
  }

  try {
    storage.setItem(demo.storageKey, serialized);
    return { ok: true, message: "已自动保存到当前浏览器。" };
  } catch {
    return { ok: false, message: "这次修改未能保存，请下载作品留档。" };
  }
}

export function clearSavedWorkspace(
  storage: StorageLike | null,
  demo: InteractionDemo,
): StorageResult {
  if (!storage) return { ok: false, message: "本地保存不可用，没有可清除的进度。" };

  try {
    storage.removeItem(demo.storageKey);
    return { ok: true, message: "本地进度已清除，并恢复为起始版本。" };
  } catch {
    return { ok: false, message: "浏览器不允许清除进度，请检查浏览器的存储设置。" };
  }
}
