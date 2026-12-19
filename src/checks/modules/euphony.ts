// src/checks/modules/euphony.ts
import type { CheckModule, SuggestionItem, ModuleContext } from '../types';
import { DOC_TYPE_CONFIG, DocType } from '@/prompts/core';
import { MAIN_PROMPT_VERSION } from '../constants';

export const euphonyModule: CheckModule = {
  id: 'euphony',
  labelBn: 'শ্রুতিমধুরতা',
  promptVersion: MAIN_PROMPT_VERSION,
  defaultEnabledForLargeDoc: true,

  estimateCost: (_docWords: number) => 'low',

  buildPrompt: (text: string, ctx: ModuleContext) => {
    const docCfg = DOC_TYPE_CONFIG[ctx.docType as DocType] || DOC_TYPE_CONFIG['generic'];
    return `
${docCfg.roleInstruction}
${docCfg.checkFocus}

Your task is to analyze the provided Bengali text and identify phrasing that sounds harsh or unnatural.

INPUT TEXT:
"""${text}"""

⚠️ **STRICT RULES:**
1. **Word Indexing (Crucial):** 
   - You must calculate the "position" based on a 0-based word index.
   - Split the text by whitespace/newlines to count words.

2. **euphonyImprovements**: Suggest changes if a phrase sounds harsh, repetitive, or unnatural.
   - **Target Phrase (Crucial):** Make the "current" phrase as short and concise as possible (1-5 words). Avoid including the entire sentence; only include the specific words that need to be improved.

⚠️ **LIMITS:** Return AT MOST 50 suggestions.

3. **Output Format:**
   - Return raw JSON only. NO Markdown code blocks.
   - Values inside JSON must be in **Bengali**.

OUTPUT JSON STRUCTURE:
{
  "euphonyImprovements": [
    {
      "current": "Target phrase/word",
      "suggestions": ["Better sounding alternative"],
      "reason": "Why it is better (in Bangla)",
      "position": 0
    }
  ]
}
`;
  },

  parseResult: (rawJson: any): SuggestionItem[] => {
    const items: SuggestionItem[] = [];
    const euph = rawJson?.euphonyImprovements || [];

    euph.forEach((err: any, idx: number) => {
      items.push({
        id: `euphony-${idx}`,
        moduleId: 'euphony',
        targetText: err.current,
        replacementTexts: err.suggestions || [],
        position: err.position || 0,
        reasonBn: err.reason || 'শ্রুতিমধুর নয়',
        severity: 'low',
        color: '#fce7f3',
        apply: { oldText: err.current, newText: err.suggestions?.[0] || '', position: err.position || 0 },
        meta: { original: err }
      });
    });

    return items;
  }
};
