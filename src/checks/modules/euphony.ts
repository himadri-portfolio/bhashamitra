// src/checks/modules/euphony.ts
import type { CheckModule, SuggestionItem, ModuleContext } from '../types';
import { DOC_TYPE_CONFIG, DocType } from '@/prompts/core';
import { MAIN_PROMPT_VERSION } from '../constants';
import { BANGLA_CONTEXT_RULE } from '../banglaRules';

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

Your task is to analyze the provided Bengali text and identify phrasing that sounds harsh, repetitive, awkward, or unnatural.

INPUT TEXT:
"""${text}"""

${BANGLA_CONTEXT_RULE}

⚠️ RULES:
- Make the "current" phrase concise (1-5 words). Avoid copying the entire sentence.
- Keep the original meaning intact while improving rhythm, clarity, and natural Bengali flow.
- NEVER return a suggestion identical to "current".
- Return AT MOST 50 suggestions. Return raw JSON only with Bengali explanations.

OUTPUT JSON STRUCTURE:
{
  "euphonyImprovements": [
    {
      "current": "Target phrase/word",
      "suggestions": ["Better sounding alternative"],
      "reason": "কেন এটি আরও শ্রুতিমধুর (বাংলায়)",
      "context": "আগের ও পরের শব্দসহ ৩-৬ শব্দের অংশ",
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
      if (!err?.current || !Array.isArray(err?.suggestions) || err.suggestions.length === 0) return;
      items.push({
        id: `euphony-${idx}`,
        moduleId: 'euphony',
        targetText: err.current,
        replacementTexts: err.suggestions,
        position: err.position || 0,
        reasonBn: err.reason || 'শ্রুতিমধুর নয়',
        severity: 'low',
        color: '#fce7f3',
        apply: { oldText: err.current, newText: err.suggestions[0] || '', position: err.position || 0 },
        meta: { original: err, context: err.context }
      });
    });

    return items;
  }
};
