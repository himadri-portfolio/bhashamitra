// src/checks/modules/mixing.ts
import type { CheckModule, SuggestionItem, ModuleContext } from '../types';
import { DOC_TYPE_CONFIG, DocType } from '@/prompts/core';
import { MAIN_PROMPT_VERSION } from '../constants';

export const mixingModule: CheckModule = {
  id: 'mixing',
  labelBn: 'সাধু-চলিত মিশ্রণ',
  promptVersion: MAIN_PROMPT_VERSION,
  defaultEnabledForLargeDoc: true,

  estimateCost: (_docWords: number) => 'low',

  buildPrompt: (text: string, ctx: ModuleContext) => {
    const docCfg = DOC_TYPE_CONFIG[ctx.docType as DocType] || DOC_TYPE_CONFIG['generic'];
    return `
${docCfg.roleInstruction}
${docCfg.checkFocus}

Your task is to analyze the provided Bengali text and identify language style mixing.

INPUT TEXT:
"""${text}"""

⚠️ **STRICT RULES:**
1. **Word Indexing (Crucial):** 
   - You must calculate the "position" based on a 0-based word index.
   - Split the text by whitespace/newlines to count words.

2. **languageStyleMixing**: Detect if "Sadhu" (Old style) and "Cholito" (Modern style) verbs/pronouns are mixed.

⚠️ **LIMITS:** Return AT MOST 50 suggestions.

3. **Output Format:**
   - Return raw JSON only. NO Markdown code blocks.
   - Values inside JSON must be in **Bengali**.

OUTPUT JSON STRUCTURE:
{
  "languageStyleMixing": {
    "detected": boolean,
    "recommendedStyle": "Sadhu or Cholito (in Bangla)",
    "reason": "Short explanation in Bangla",
    "corrections": [
      {
        "current": "mixed_word",
        "suggestion": "consistent_word",
        "type": "Sadhu->Cholito or Cholito->Sadhu",
        "position": 0
      }
    ]
  }
}
`;
  },

  parseResult: (rawJson: any): SuggestionItem[] => {
    const items: SuggestionItem[] = [];
    const mixing = rawJson?.languageStyleMixing;

    if (mixing?.detected && mixing.corrections) {
      mixing.corrections.forEach((c: any, idx: number) => {
        items.push({
          id: `mixing-${idx}`,
          moduleId: 'mixing',
          targetText: c.current,
          replacementTexts: [c.suggestion],
          position: c.position || 0,
          reasonBn: c.type || 'সাধু-চলিত মিশ্রণ',
          severity: 'medium',
          color: '#ddd6fe',
          apply: { oldText: c.current, newText: c.suggestion, position: c.position || 0 },
          meta: {
            original: c,
            globalDetected: mixing.detected,
            globalRecommendedStyle: mixing.recommendedStyle,
            globalReason: mixing.reason
          }
        });
      });
    }

    return items;
  }
};
