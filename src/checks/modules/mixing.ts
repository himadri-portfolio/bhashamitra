// src/checks/modules/mixing.ts
import type { CheckModule, SuggestionItem, ModuleContext } from '../types';
import { DOC_TYPE_CONFIG, DocType } from '@/prompts/core';
import { MAIN_PROMPT_VERSION } from '../constants';
import { BANGLA_CONTEXT_RULE } from '../banglaRules';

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

Your task is to analyze the provided Bengali text and identify Sadhu vs Cholito language style mixing (গুরুচণ্ডালী দোষ).

INPUT TEXT:
"""${text}"""

${BANGLA_CONTEXT_RULE}

⚠️ RULES:
- Determine the dominant style of the passage (Sadhu or Cholito) and flag only inconsistent verbs, pronouns, or postpositions.
- Ignore direct quotations if they intentionally use a different style.
- NEVER suggest a word identical to "current".
- Return AT MOST 50 corrections. Return raw JSON only with Bengali explanations.

OUTPUT JSON STRUCTURE:
{
  "languageStyleMixing": {
    "detected": true,
    "recommendedStyle": "চলিত বা সাধু (বাংলায়)",
    "reason": "সংক্ষিপ্ত ব্যাখ্যা (বাংলায়)",
    "corrections": [
      {
        "current": "mixed_word",
        "suggestion": "consistent_word",
        "type": "সাধু → চলিত বা চলিত → সাধু",
        "context": "আগের ও পরের শব্দসহ ৩-৬ শব্দের অংশ",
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

    if (mixing?.detected && Array.isArray(mixing.corrections)) {
      mixing.corrections.forEach((c: any, idx: number) => {
        if (!c?.current || !c?.suggestion) return;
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
            context: c.context,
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
