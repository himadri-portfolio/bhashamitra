// src/features/rewrite/rewritePrompt.ts
import { DOC_TYPE_CONFIG, DocType } from '@/prompts/core';

export interface RewriteOptions {
    docType: DocType;
    tone: string;
    style: 'none' | 'sadhu' | 'cholito';
    intensity: 'low' | 'medium' | 'high';
    preserveMeaning: boolean;
    preserveEntities: boolean;
}

export const buildRewritePrompt = (text: string, options: RewriteOptions): string => {
    const docCfg = DOC_TYPE_CONFIG[options.docType];

    const intensityMap = {
        low: 'Make subtle improvements while keeping most of the original phrasing.',
        medium: 'Paraphrase significantly for better flow and impact.',
        high: 'Completely rewrite the passage for maximum clarity and professional quality.'
    };

    const preserveMeaningStr = options.preserveMeaning
        ? "Maintain the exact original meaning. Do not add or remove key information."
        : "Improve the message even if the meaning shifts slightly for clarity.";

    const preserveEntitiesStr = options.preserveEntities
        ? "Do not change proper names, places, technical terms, or English words."
        : "Optimize all words including terminology if better alternatives exist.";

    const styleStr = options.style === 'sadhu'
        ? "Use 'Sadhu' (Traditional) Bengali verbs and pronouns exclusively."
        : options.style === 'cholito'
            ? "Use 'Cholito' (Modern/Standard) Bengali verbs and pronouns exclusively."
            : "Maintain a consistent style suitable for the document type.";

    const toneStr = options.tone ? `Use a ${options.tone} tone.` : "Use a neutral tone.";

    return `
Act as a professional Bengali editor and rewriter.
Target Document Type: ${docCfg.label}
${docCfg.roleInstruction}

TASK: Rewrite the following Bengali text based on the requirements below.

INPUT TEXT:
"""${text}"""

REQUIREMENTS:
1. **Intensity:** ${intensityMap[options.intensity]}
2. **Meaning:** ${preserveMeaningStr}
3. **Entities:** ${preserveEntitiesStr}
4. **Style:** ${styleStr}
5. **Tone:** ${toneStr}

OUTPUT RULES:
- Return raw JSON only. 
- No Markdown code blocks.
- Values inside JSON must be in Bengali.
- Provide a summary of changes in 'notesBn'.
- Provide any critical alerts in 'warningsBn' (e.g. if the text was too ambiguous).

OUTPUT JSON STRUCTURE:
{
  "rewrittenText": "The final polished Bengali text",
  "notesBn": ["Change 1", "Change 2"],
  "warningsBn": ["Note if any part was unclear"]
}
`;
};
