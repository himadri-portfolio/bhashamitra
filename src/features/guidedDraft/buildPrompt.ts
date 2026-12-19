// src/features/guidedDraft/buildPrompt.ts
import type { DraftTemplate } from './templates';
import type { DocType } from '@/prompts/core';
import { getToneName } from '@/prompts/tone';

export type GuidedDraftOptions = {
  docType: DocType; // generic/academic/official/marketing/social
  tone?: string; // e.g. formal, informal, academic, persuasive
  style?: 'none' | 'sadhu' | 'cholito';
  intensity?: 'low' | 'medium' | 'high'; // optional (how much elaboration)
};

type AnswerMap = Record<string, any>;

const bnToneLabel = (tone?: string) => {
  if (!tone) return 'পেশাদার ও আনুষ্ঠানিক';
  return getToneName(tone);
};

const bnStyleLabel = (style?: 'none' | 'sadhu' | 'cholito') => {
  if (!style || style === 'none') return 'স্বয়ংক্রিয়';
  return style === 'sadhu' ? 'সাধু' : 'চলিত';
};

const formatAnswersAsBulletsBn = (answers: AnswerMap, template: DraftTemplate) => {
  const keys = Object.keys(answers || {});
  if (keys.length === 0) return '—';

  return keys
    .map(k => {
      const question = template.questions.find(q => q.key === k);
      const label = question ? question.labelBn : k;
      const v = answers[k];
      const val =
        v === null || v === undefined || String(v).trim() === ''
          ? '[উল্লেখ নেই]'
          : String(v).trim();
      return `- ${label}: ${val}`;
    })
    .join('\n');
};

/**
 * Neutral "Guided Draft" master prompt.
 * - English instructions for clarity/reliability
 * - Bangla output required
 * - JSON only, no markdown fences
 */
export const buildGuidedDraftPrompt = (
  template: DraftTemplate,
  answers: AnswerMap,
  opts: GuidedDraftOptions
): string => {
  const outputFormat = template.outputFormat || 'letter';
  const tone = bnToneLabel(opts.tone || template.defaultTone);
  const style = bnStyleLabel(opts.style || template.defaultStyle);
  const intensity = opts.intensity || 'medium';

  // Required question keys from template schema (for placeholders list)
  const requiredKeys = (template.questions || [])
    .filter(q => q.required)
    .map(q => q.key);

  const missingRequired = requiredKeys.filter(k => {
    const v = answers?.[k];
    return v === undefined || v === null || String(v).trim() === '';
  });

  return `
You are an expert Bengali editor and professional writer.

Goal:
Generate a high-quality Bengali draft based on a guided questionnaire (template + answers).
This draft must be NEUTRAL and usable in any region (Bangladesh/India/global Bengali).

TEMPLATE:
- Title: ${template.titleBn}
- Category: ${template.categoryBn}
- Output format: ${outputFormat}

TARGET WRITING SETTINGS:
- DocType: ${opts.docType}
- Tone: ${tone}
- Language style: ${style}
- Intensity: ${intensity}
  - low: minimal changes, short & direct
  - medium: balanced professional detail
  - high: more elaboration but still concise and formal/appropriate

NEUTRAL OUTPUT RULES (critical):
1) Do NOT assume regional formats. Keep neutral.
2) Do NOT invent names, dates, phone numbers, addresses, designations, institutions.
3) If any key info is missing, use placeholders EXACTLY like:
   [তারিখ দিন], [প্রাপকের নাম/পদবি], [প্রতিষ্ঠানের নাম], [আপনার নাম], [আপনার পদবি], [বিষয় দিন]
4) If required info is missing, still produce a usable draft with placeholders.
5) Output must be in Bengali (বাংলা). Use polite and professional language.

FORMAT RULES by outputFormat:
A) letter/application:
- If "recipient" is provided: include a "meta" block with key "প্রাপক".
- Always include "meta" block for "বিষয়" (use placeholder [বিষয় দিন] if missing).
- Use greeting in a "paragraph" or "closing" block: "জনাব/জনাবা," (neutral).
- End with: "closing" block "বিনীত," and a "signature" block.
B) email:
- Start with a "meta" block key "বিষয়".
- Greeting, body paragraphs, and "closing" block ("ধন্যবাদান্তে,").
C) notice:
- Include a "title", "meta" for date, main body paragraphs, and "signature" for issuer.
D) post (social):
- Short, friendly, clear. Use "paragraph" and "bulletList" if needed.
E) proposal:
- Use "title", "heading" for sections, "paragraph", and "bulletList".
F) report:
- Use "title", "heading", "paragraph", and "bulletList" to structure the report cleanly.
G) policy:
- Use "title", "heading", "paragraph", and explicit rules or guidelines. Maintain a formal tone.

INPUT ANSWERS (key/value):
${formatAnswersAsBulletsBn(answers, template)}

MISSING REQUIRED KEYS (for your reference only):
${missingRequired.length ? missingRequired.join(', ') : 'None'}

OUTPUT REQUIREMENTS:
- Return RAW JSON only. No markdown, no code fences.
- JSON schema:
{
  "blocks": [
    { "type": "title", "text": "..." },
    { "type": "heading", "text": "...", "level": 2|3|4 },
    { "type": "meta", "key": "...", "value": "..." },
    { "type": "paragraph", "text": "..." },
    { "type": "bulletList", "items": ["...", "..."] },
    { "type": "closing", "text": "..." },
    { "type": "signature", "lines": ["...", "..."] }
  ],
  "placeholdersBn": ["List of placeholders you had to use (max 8)"],
  "shortSummaryBn": "1-2 lines describing what was generated (Bangla)"
}

Important:
- PROHIBITED: Do not return raw HTML tags. Do not return markdown.
- Structure the content logically using the "blocks" array.
- placeholdersBn should list only the placeholders you used (do not invent extra).
- Keep the response concise; do not add extra keys.
`;
};