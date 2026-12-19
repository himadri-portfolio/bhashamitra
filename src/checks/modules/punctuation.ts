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

⚠️ STRICT RULES:
1. Word Indexing: Calculate "position" as a 0-based word index (splitting INPUT TEXT by whitespace).
2. Punctuation Detection:
   - Detect missing or incorrect sentence endings (। ? !), wrong commas, or incorrect spacing around punctuation.
   - DO NOT report errors if punctuation is already present and correct.
   - Ignore headings, titles, or bullet labels that intentionally omit punctuation.
   - "currentSentence" MUST be an exact verbatim copy from INPUT TEXT (keep it <= 200 characters if possible, targeting only the affected clause/sentence).
   - NEVER return a "correctedSentence" identical to "currentSentence".

⚠️ LIMITS: Return AT MOST 50 suggestions.
- Return raw JSON only. All explanations must be in Bengali.

OUTPUT JSON STRUCTURE:
{
  "punctuationIssues": [
    {
      "issue": "ভুলের ধরণ (যেমন: দাড়ি নেই, অতিরিক্ত স্পেস)",
      "currentSentence": "সংশ্লিষ্ট বাক্যটি (ইনপুট থেকে হুবহু)",
      "correctedSentence": "সঠিক বিরামচিহ্নসহ বাক্যটি",
      "explanation": "কেন এটি ভুল (সংক্ষেপে বাংলায়)",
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
      if (!err?.currentSentence || !err?.correctedSentence) return;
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
