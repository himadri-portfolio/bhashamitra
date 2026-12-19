import { DOC_TYPE_CONFIG, DocType } from '@/prompts/core';
import { bmNormalizeForMatch, normalize } from '@/utils/normalize';
import { BANGLA_SPELLING_RULES, BANGLA_CONTEXT_RULE, buildDictionaryNote } from './banglaRules';
import {
  SPELLING_SCHEMA,
  PUNCTUATION_SCHEMA,
  MIXING_SCHEMA,
  EUPHONY_SCHEMA,
} from './schemas';
import type { CheckId } from './types';

export const getSchemaForModule = (id: CheckId): Record<string, any> | undefined => {
  switch (id) {
    case 'spelling': return SPELLING_SCHEMA;
    case 'punctuation': return PUNCTUATION_SCHEMA;
    case 'mixing': return MIXING_SCHEMA;
    case 'euphony': return EUPHONY_SCHEMA;
    default: return undefined;
  }
};

export const buildBundledCheckPrompt = (
  text: string,
  moduleIds: CheckId[],
  docType: DocType
): string => {
  const docCfg = DOC_TYPE_CONFIG[docType] || DOC_TYPE_CONFIG['generic'];
  const selected = new Set(moduleIds);
  const tasks: string[] = [];
  const schemaLines: string[] = [];

  if (selected.has('spelling')) {
    tasks.push(`- **spellingErrors**: Identify definite typos, wrong conjuncts, or Bangla Academy spelling mistakes. Include 1-line Bengali "reason".${buildDictionaryNote()}`);
    schemaLines.push(`  "spellingErrors": [{ "wrong": "...", "suggestions": ["..."], "reason": "সংক্ষিপ্ত কারণ", "context": "৩-৬ শব্দের অংশ", "position": 0 }]`);
  }

  if (selected.has('punctuation')) {
    tasks.push(`- **punctuationIssues**: Detect missing/wrong sentence endings (। ? !), wrong commas, or punctuation spacing errors. Keep "currentSentence" verbatim from INPUT TEXT (<= 200 chars).`);
    schemaLines.push(`  "punctuationIssues": [{ "issue": "ভুলের ধরণ", "currentSentence": "...", "correctedSentence": "...", "explanation": "বাংলায় কারণ", "position": 0 }]`);
  }

  if (selected.has('mixing')) {
    tasks.push(`- **languageStyleMixing**: Detect Sadhu vs Cholito verb/pronoun mixing (গুরুচণ্ডালী দোষ). Flag only words inconsistent with the dominant style.`);
    schemaLines.push(`  "languageStyleMixing": { "detected": boolean, "recommendedStyle": "চলিত বা সাধু", "reason": "ব্যাখ্যা", "corrections": [{ "current": "...", "suggestion": "...", "type": "সাধু → চলিত", "context": "৩-৬ শব্দের অংশ", "position": 0 }] }`);
  }

  if (selected.has('euphony')) {
    tasks.push(`- **euphonyImprovements**: Suggest concise (1-5 words) replacements for harsh, repetitive, or unnatural phrasing while keeping meaning intact.`);
    schemaLines.push(`  "euphonyImprovements": [{ "current": "...", "suggestions": ["..."], "reason": "কেন শ্রুতিমধুর", "context": "৩-৬ শব্দের অংশ", "position": 0 }]`);
  }

  return `
${docCfg.roleInstruction}
${docCfg.checkFocus}

Analyze the provided Bengali INPUT TEXT across the requested categories below.

INPUT TEXT:
"""${text}"""

REQUESTED ANALYSES (AT MOST 50 items per category):
${tasks.join('\n')}

${selected.has('spelling') ? BANGLA_SPELLING_RULES : ''}

${BANGLA_CONTEXT_RULE}

OUTPUT RULES:
- Return RAW JSON only (no markdown code blocks).
- All explanations, reasons, and suggestions must be in Bengali.
- NEVER return a suggestion identical to the original text.

OUTPUT JSON STRUCTURE:
{
${schemaLines.join(',\n')}
}
`;
};

const charIndexToWordIndex = (text: string, charIndex: number): number => {
  if (!text || charIndex <= 0) return 0;
  const prefix = text.slice(0, Math.min(charIndex, text.length));
  const m = prefix.match(/\S+/g);
  return m ? Math.max(0, m.length - 1) : 0;
};

const findNormalizedCharIndex = (
  haystackRaw: string,
  needleRaw: string,
  preferredCharIndex?: number
): number => {
  if (!haystackRaw || !needleRaw) return -1;

  // Fast direct/NFC check
  const directIdx = haystackRaw.indexOf(needleRaw);
  if (directIdx !== -1) {
    if (preferredCharIndex === undefined) return directIdx;
    // Find closest direct occurrence
    let bestIdx = directIdx;
    let bestDist = Math.abs(directIdx - preferredCharIndex);
    let pos = directIdx + 1;
    while (true) {
      const next = haystackRaw.indexOf(needleRaw, pos);
      if (next === -1) break;
      const dist = Math.abs(next - preferredCharIndex);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = next;
      }
      pos = next + 1;
    }
    return bestIdx;
  }

  // Normalized substring check (handles decomposed/composed variants & whitespace diffs)
  const normHay = bmNormalizeForMatch(haystackRaw);
  const normNeedle = bmNormalizeForMatch(needleRaw);
  if (!normNeedle) return -1;

  const normIdx = normHay.indexOf(normNeedle);
  if (normIdx === -1) return -1;

  const ratio = haystackRaw.length / Math.max(1, normHay.length);
  return Math.max(0, Math.min(haystackRaw.length - 1, Math.floor(normIdx * ratio)));
};

/**
 * Verify targetText truly exists in chunkText (anti-hallucination gate)
 * and resolve accurate 0-based word position using contextSnippet when available.
 */
export const groundTargetInChunk = (
  chunkText: string,
  targetText: string,
  contextSnippet?: string,
  fallbackWordPos?: number,
  chunkWordOffset = 0
): { valid: boolean; position: number } => {
  const cleanTarget = (targetText || '').trim();
  if (!cleanTarget || !chunkText) return { valid: false, position: 0 };

  let anchorCharPos = -1;
  if (contextSnippet && contextSnippet.trim().length >= cleanTarget.length) {
    const snippetChar = findNormalizedCharIndex(chunkText, contextSnippet.trim());
    if (snippetChar !== -1) {
      const withinSnippet = findNormalizedCharIndex(
        chunkText.slice(snippetChar, snippetChar + contextSnippet.trim().length + 25),
        cleanTarget
      );
      anchorCharPos = withinSnippet !== -1 ? snippetChar + withinSnippet : snippetChar;
    }
  }

  // Convert fallbackWordPos to rough char index for tie-breaking
  let approxChar: number | undefined;
  if (typeof fallbackWordPos === 'number' && Number.isFinite(fallbackWordPos) && fallbackWordPos >= 0) {
    const matches = chunkText.match(/\S+/g);
    if (matches && matches.length > 0) {
      const clampedWord = Math.min(fallbackWordPos, matches.length - 1);
      approxChar = Math.floor((clampedWord / matches.length) * chunkText.length);
    }
  }

  const targetChar = anchorCharPos !== -1
    ? anchorCharPos
    : findNormalizedCharIndex(chunkText, cleanTarget, approxChar);

  if (targetChar === -1) {
    return { valid: false, position: 0 };
  }

  const wordPosInChunk = charIndexToWordIndex(chunkText, targetChar);
  return { valid: true, position: wordPosInChunk + chunkWordOffset };
};

export const isNoOpReplacement = (
  oldText: string,
  newText: string,
  strictPunctuationCompare = false
): boolean => {
  const a = (oldText || '').trim();
  const b = (newText || '').trim();
  if (!a || !b) return true;
  if (strictPunctuationCompare) return a === b;
  return normalize(a) === normalize(b);
};
