// src/checks/types.ts

export type CheckId = 'spelling' | 'punctuation' | 'mixing' | 'euphony' | 'tone' | 'style' | 'content';

export interface ApplyPayload {
    oldText: string;
    newText?: string;
    position?: number;
}

export interface SuggestionItem {
    id: string;
    moduleId: CheckId;
    targetText: string;
    replacementTexts: string[];
    position?: number;
    reasonBn: string;
    severity: 'high' | 'medium' | 'low' | 'info';
    color: string;
    apply: ApplyPayload;

    meta?: any;
}

export interface ModuleContext {
    docType: string;
    tone?: string;
    style?: string;
}

export interface CheckModule {
    id: CheckId;
    labelBn: string;
    promptVersion: string;

    selectionOnly?: boolean;
    defaultEnabledForLargeDoc?: boolean;
    estimateCost: (docWords: number) => 'low' | 'med' | 'high';
    proOnly?: boolean;

    buildPrompt: (text: string, ctx: ModuleContext) => string;
    parseResult: (rawJson: any) => SuggestionItem[];
}
