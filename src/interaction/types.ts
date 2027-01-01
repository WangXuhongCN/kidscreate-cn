export type EditorLanguage = "html" | "css" | "js";

export type EditorDocuments = Record<EditorLanguage, string>;

export interface LearningStep {
  id: string;
  title: string;
  instruction: string;
}

export interface InteractionDemo {
  id: string;
  title: string;
  storageKey: string;
  downloadFileName: string;
  initialDocuments: EditorDocuments;
  steps: readonly LearningStep[];
}

export interface WorkspaceState {
  version: 1;
  projectId: string;
  activeStepId: string;
  documents: EditorDocuments;
  updatedAt: string;
}
