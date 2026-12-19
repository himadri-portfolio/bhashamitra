// src/checks/modules/spelling.ts
import type { CheckModule, SuggestionItem, ModuleContext } from '../types';
import { DOC_TYPE_CONFIG, DocType } from '@/prompts/core';
import { MAIN_PROMPT_VERSION } from '../constants';
import { BANGLA_SPELLING_RULES, BANGLA_CONTEXT_RULE, buildDictionaryNote } from '../banglaRules';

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

Your task is to analyze the provided Bengali text and identify definite spelling errors.

INPUT TEXT:
"""${text}"""

${BANGLA_SPELLING_RULES}
${buildDictionaryNote()}

${BANGLA_CONTEXT_RULE}

⚠️ LIMITS: Return AT MOST 50 suggestions.
- Provide a short 1-line "reason" in Bengali explaining why it is wrong (e.g., "অতৎসম শব্দে হ্রস্ব ই-কার হবে" or "যুক্তাক্ষর ভুল").
- Return raw JSON only. All text values ("reason") must be in Bengali.

OUTPUT JSON STRUCTURE:
{
  "spellingErrors": [
    {
      "wrong": "wrong_word_from_text",
      "suggestions": ["correct_bangla_word_1", "correct_bangla_word_2"],
      "reason": "সংক্ষিপ্ত কারণ (বাংলায়)",
      "context": "আগের ও পরের শব্দসহ ৩-৬ শব্দের অংশ",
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
      if (!err?.wrong || !Array.isArray(err?.suggestions) || err.suggestions.length === 0) return;
      items.push({
        id: `spelling-${idx}`,
        moduleId: 'spelling',
        targetText: err.wrong,
        replacementTexts: err.suggestions,
        position: err.position || 0,
        reasonBn: err.reason || 'বানান ভুল',
        severity: 'high',
        color: '#fee2e2',
        apply: { oldText: err.wrong, newText: err.suggestions[0] || '', position: err.position || 0 },
        meta: { original: err, context: err.context }
      });
    });

    return items;
  }
};
