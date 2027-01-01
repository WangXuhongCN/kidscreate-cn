import assert from "node:assert/strict";
import test from "node:test";
import { greetingCardDemo as demo } from "../src/interaction/demo.js";
import {
  MAX_DOCUMENT_LENGTH,
  MAX_SERIALIZED_LENGTH,
  clearSavedWorkspace,
  createInitialWorkspace,
  loadWorkspace,
  resetWorkspace,
  saveWorkspace,
  serializeWorkspace,
  type StorageLike,
} from "../src/interaction/workspace.js";

class MemoryStorage implements StorageLike {
  values = new Map<string, string>();

  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }

  removeItem(key: string): void {
    this.values.delete(key);
  }
}

test("保存后能恢复代码和当前步骤", () => {
  const storage = new MemoryStorage();
  const state = createInitialWorkspace(demo);
  state.activeStepId = "create";
  state.documents.html = "<p>我的新问候</p>";

  assert.equal(saveWorkspace(storage, demo, state).ok, true);
  const loaded = loadWorkspace(storage, demo);
  assert.equal(loaded.state.activeStepId, "create");
  assert.equal(loaded.state.documents.html, "<p>我的新问候</p>");
  assert.equal(loaded.storageAvailable, true);
});

test("读取 localStorage 抛错时降级为可编辑的起始版本", () => {
  const storage: StorageLike = {
    getItem() { throw new Error("blocked"); },
    setItem() {},
    removeItem() {},
  };

  const loaded = loadWorkspace(storage, demo);
  assert.equal(loaded.storageAvailable, false);
  assert.deepEqual(loaded.state.documents, demo.initialDocuments);
  assert.match(loaded.message, /仍能编辑、运行和下载/);
});

test("写入 localStorage 抛错时明确报告未保存", () => {
  const storage: StorageLike = {
    getItem() { return null; },
    setItem() { throw new Error("quota"); },
    removeItem() {},
  };

  const result = saveWorkspace(storage, demo, createInitialWorkspace(demo));
  assert.equal(result.ok, false);
  assert.match(result.message, /未能保存/);
  assert.match(result.message, /下载作品/);
});

test("版本不兼容时使用起始版本且不主动删除旧数据", () => {
  const storage = new MemoryStorage();
  const state = createInitialWorkspace(demo);
  const incompatible = JSON.stringify({ ...state, version: 2 });
  storage.setItem(demo.storageKey, incompatible);

  const loaded = loadWorkspace(storage, demo);
  assert.equal(loaded.state.version, 1);
  assert.deepEqual(loaded.state.documents, demo.initialDocuments);
  assert.match(loaded.message, /版本不兼容/);
  assert.equal(storage.getItem(demo.storageKey), incompatible);
});

test("损坏或超大的进度不会进入作品状态", () => {
  const storage = new MemoryStorage();
  storage.setItem(demo.storageKey, "not-json");
  assert.deepEqual(loadWorkspace(storage, demo).state.documents, demo.initialDocuments);

  storage.setItem(demo.storageKey, "x".repeat(MAX_SERIALIZED_LENGTH + 1));
  assert.deepEqual(loadWorkspace(storage, demo).state.documents, demo.initialDocuments);
});

test("超出单类代码上限的状态不会写入本地存储", () => {
  const storage = new MemoryStorage();
  const state = createInitialWorkspace(demo);
  state.documents.html = "x".repeat(MAX_DOCUMENT_LENGTH + 1);

  const result = saveWorkspace(storage, demo, state);
  assert.equal(result.ok, false);
  assert.equal(storage.getItem(demo.storageKey), null);
});

test("重置恢复全部起始代码和第一个步骤", () => {
  const state = createInitialWorkspace(demo);
  state.activeStepId = "create";
  state.documents.css = "body { display: none; }";

  const reset = resetWorkspace(demo);
  assert.equal(reset.activeStepId, demo.steps[0].id);
  assert.deepEqual(reset.documents, demo.initialDocuments);
  assert.notEqual(reset.updatedAt, "");
  assert.equal(state.documents.css, "body { display: none; }");
});

test("清除只移除当前示例的版本化 key", () => {
  const storage = new MemoryStorage();
  storage.setItem("unrelated", "keep");
  storage.setItem(demo.storageKey, serializeWorkspace(createInitialWorkspace(demo)));

  assert.equal(clearSavedWorkspace(storage, demo).ok, true);
  assert.equal(storage.getItem(demo.storageKey), null);
  assert.equal(storage.getItem("unrelated"), "keep");
});

test("清除失败时不会假称进度已删除", () => {
  const storage: StorageLike = {
    getItem() { return null; },
    setItem() {},
    removeItem() { throw new Error("blocked"); },
  };

  const result = clearSavedWorkspace(storage, demo);
  assert.equal(result.ok, false);
  assert.match(result.message, /不允许清除/);
});
