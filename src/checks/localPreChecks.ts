import type { PunctuationIssue } from '@/types';

const WORD_REGEX = /\S+/g;

const charOffsetToWordIndex = (text: string, charOffset: number): number => {
  const prefix = text.slice(0, Math.max(0, charOffset));
  const matches = prefix.match(WORD_REGEX);
  return matches ? matches.length : 0;
};

/**
 * Zero-cost deterministic Bangla punctuation & spacing pre-checks.
 * Catches mechanical spacing errors without spending Gemini tokens.
 */
export const runLocalPunctuationPreChecks = (text: string): PunctuationIssue[] => {
  if (!text || !text.trim()) return [];

  const issues: PunctuationIssue[] = [];
  const seen = new Set<string>();
  const lines = text.split('\n');
  let offset = 0;

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.length >= 6 && trimmed.length <= 220) {
      let fixed = line;
      const reasons: string[] = [];

      // 1. Space before Bangla dari / comma / semicolon / question / exclamation
      if (/[^\s]\s+[।,;:?!]/.test(fixed)) {
        fixed = fixed.replace(/([^\s])\s+([।,;:?!])/g, '$1$2');
        reasons.push('বিরামচিহ্নের আগে অপ্রয়োজনীয় স্পেস');
      }

      // 2. Missing space after dari when followed immediately by a Bengali/Latin letter
      if (/।[\u0980-\u09FFA-Za-z]/.test(fixed)) {
        fixed = fixed.replace(/।([\u0980-\u09FFA-Za-z])/g, '। $1');
        reasons.push('দাঁড়ির (।) পরে স্পেস নেই');
      }

      // 3. Multiple consecutive spaces inside a line
      if (/[^\s] {2,}[^\s]/.test(fixed)) {
        fixed = fixed.replace(/([^\s]) {2,}([^\s])/g, '$1 $2');
        reasons.push('শব্দের মাঝে অতিরিক্ত স্পেস');
      }

      if (fixed !== line && reasons.length > 0) {
        const key = line.trim();
        if (!seen.has(key)) {
          seen.add(key);
          issues.push({
            issue: `${reasons[0]} (দ্রুত চেক)`,
            currentSentence: line.trim(),
            correctedSentence: fixed.trim(),
            explanation: reasons.join(' এবং ') + '।',
            position: charOffsetToWordIndex(text, offset),
          });
        }
      }
    }

    offset += line.length + 1;
    if (issues.length >= 30) break;
  }

  return issues;
};
