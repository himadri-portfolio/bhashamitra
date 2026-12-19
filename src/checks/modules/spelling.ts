// src/checks/modules/spelling.ts
import type { CheckModule, SuggestionItem, ModuleContext } from '../types';
import { DOC_TYPE_CONFIG, DocType } from '@/prompts/core';
import { MAIN_PROMPT_VERSION } from '../constants';

export const spellingModule: CheckModule = {
    id: 'spelling',
    labelBn: 'বানান পরীক্ষা',
    promptVersion: MAIN_PROMPT_VERSION,
    defaultEnabledForLargeDoc: true,

    estimateCost: (_docWords: number) => 'low',

    buildPrompt: (text: string, ctx: ModuleContext) => {
        const docCfg = DOC_TYPE_CONFIG[ctx.docType as DocType] || DOC_TYPE_CONFIG['generic'];
        return `
${docCfg.roleInstruction}
${docCfg.checkFocus}

Your task is to analyze the provided Bengali text and identify spelling errors.

INPUT TEXT:
"""${text}"""

⚠️ **STRICT RULES:**
1. **Word Indexing (Crucial):** 
   - You must calculate the "position" based on a 0-based word index.
   - Split the text by whitespace/newlines to count words.
   - Example: "আমি ভাত খাই" -> "আমি"(0), "ভাত"(1), "খাই"(2).

2. **spellingErrors**: Detect ONLY definite typos, wrong "juktakkhor", or grammatical spelling errors. DO NOT change proper names or English terms.

⚠️ **LIMITS:** Return AT MOST 50 suggestions.

3. **Output Format:**
   - Return raw JSON only. NO Markdown code blocks.
   - Values inside JSON must be in **Bengali**.

OUTPUT JSON STRUCTURE:
{
  "spellingErrors": [
    {
       "wrong": "wrong_word_from_text",
       "suggestions": ["correct_bangla_word_1", "correct_bangla_word_2"],
       "position": 0 
    }
  ]
}
`;
    },

    parseResult: (rawJson: any): SuggestionItem[] => {
        const items: SuggestionItem[] = [];
        const errors = rawJson?.spellingErrors || [];

        errors.forEach((err: any, idx: number) => {
            items.push({
                id: `spelling-${idx}`,
                moduleId: 'spelling',
                targetText: err.wrong,
                replacementTexts: err.suggestions || [],
                position: err.position || 0,
                reasonBn: 'বানান ভুল',
                severity: 'high',
                color: '#fee2e2',
                apply: { oldText: err.wrong, newText: err.suggestions?.[0] || '', position: err.position || 0 },
                meta: { original: err }
            });
        });

        return items;
    }
};
