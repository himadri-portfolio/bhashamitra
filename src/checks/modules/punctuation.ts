// src/checks/modules/punctuation.ts
import type { CheckModule, SuggestionItem, ModuleContext } from '../types';
import { DOC_TYPE_CONFIG, DocType } from '@/prompts/core';
import { MAIN_PROMPT_VERSION } from '../constants';

export const punctuationModule: CheckModule = {
  id: 'punctuation',
  labelBn: 'বিরামচিহ্ন পরীক্ষা',
  promptVersion: MAIN_PROMPT_VERSION,
  defaultEnabledForLargeDoc: true,

  estimateCost: (_docWords: number) => 'low',

  buildPrompt: (text: string, ctx: ModuleContext) => {
    const docCfg = DOC_TYPE_CONFIG[ctx.docType as DocType] || DOC_TYPE_CONFIG['generic'];
    return `
${docCfg.roleInstruction}
${docCfg.checkFocus}

Your task is to analyze the provided Bengali text and identify punctuation errors.

INPUT TEXT:
"""${text}"""

⚠️ **STRICT RULES:**
1. **Word Indexing (Crucial):** 
   - You must calculate the "position" based on a 0-based word index.
   - Split the text by whitespace/newlines to count words.

2. **Punctuation Detection:**
   - Detect missing or incorrect sentence endings (। ? !). 
   - Detect incorrect spacing (e.g., spaces before । or lack of space after ।).
   - **DO NOT** report errors if the punctuation is already present and correctly placed.
   - Ignore headers, bullet points, or titles that intentionally omit punctuation.
   - Ensure "currentSentence" exactly matches the text segment from the input.

⚠️ **LIMITS:** Return AT MOST 50 suggestions.

3. **Output Format:**
   - Return raw JSON only. NO Markdown code blocks.
   - Values inside JSON must be in **Bengali**.

OUTPUT JSON STRUCTURE:
{
  "punctuationIssues": [
    {
      "issue": "ভুলের ধরণ (যেমন: দাড়ি নেই, অতিরিক্ত স্পেস)",
      "currentSentence": "সংশ্লিষ্ট বাক্যটি (ইনপুট থেকে হুবহু, কোনো সংশোধন ছাড়াই)",
      "correctedSentence": "সঠিক বিরামচিহ্নসহ বাক্যটি",
      "explanation": "কেন এটি ভুল (সংক্ষেপে বাংলা)",
      "position": 0
    }
  ]
}
`;
  },

  parseResult: (rawJson: any): SuggestionItem[] => {
    const items: SuggestionItem[] = [];
    const issues = rawJson?.punctuationIssues || [];

    issues.forEach((err: any, idx: number) => {
      items.push({
        id: `punctuation-${idx}`,
        moduleId: 'punctuation',
        targetText: err.currentSentence,
        replacementTexts: [err.correctedSentence],
        position: err.position || 0,
        reasonBn: err.explanation || err.issue || 'বিরামচিহ্ন ভুল',
        severity: 'medium',
        color: '#fed7aa',
        apply: { oldText: err.currentSentence, newText: err.correctedSentence, position: err.position || 0 },
        meta: { original: err }
      });
    });

    return items;
  }
};
