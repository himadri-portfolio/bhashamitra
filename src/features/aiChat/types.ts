export type WordInsertAction = 'none' | 'insert_cursor' | 'insert_below' | 'replace_selection';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  draftTitle?: string;
  draftMarkdown?: string;
  wordAction?: WordInsertAction;
  insertedMode?: 'replace' | 'after' | null;
  attachedSelectionCount?: number;
  isError?: boolean;
  createdAt: number;
}

export interface PinnedContext {
  initialGoal: string;
  selectedDocText: string;
}

export interface ChatTurnResult {
  reply: string;
  hasDraft: boolean;
  draftTitle?: string;
  draftMarkdown?: string;
  wordAction: WordInsertAction;
}
