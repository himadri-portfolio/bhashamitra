import { getDictionaryWords } from '@/utils/dictionary';

export const BANGLA_SPELLING_RULES = `
BANGLA ACADEMY STANDARD SPELLING GUIDELINES:
- Non-Tatsama (অতৎসম / দেশি / বিদেশি / তদ্ভব) words take 'ি' (হ্রস্ব ই-কার), e.g. সরকারি, জরুরি, তৈরি, বাড়ি, গাড়ি, পাখি, বেশি, নানি, দাদি (unless a valid traditional variant is consistently used as a proper noun).
- Distinguish homophones/context errors: 'কি' (yes/no question) vs 'কী' (open/exclamatory question); 'দ্বারা' vs 'দারা'; 'লক্ষ' vs 'লক্ষ্য'; 'পড়া' vs 'পরা'; 'তারা' vs 'তাঁরা'; 'করি' vs 'করী'.
- Check conjuncts (যুক্তাক্ষর), 'ণ-ত্ব / ষ-ত্ব', 'ঙ vs ং' (বাংলা, রং, সঙ্গী), and 'র‍্য' (র + ZWJ + ্য, e.g. র‍্যাব, র‍্যাপিড) vs রেফ ('র্য').
- NEVER alter proper nouns (person/place/organization names), intentional dialect quotes, or English/technical terms.
- NEVER return a suggestion identical to the original word.
`.trim();

export const BANGLA_CONTEXT_RULE = `
GROUNDING & CONTEXT RULES (CRUCIAL):
- The target text ("wrong" / "current" / "currentSentence") MUST be copied character-for-character from INPUT TEXT.
- Include "context": an exact 3 to 6 word verbatim snippet from INPUT TEXT containing the target word/phrase so the app can locate the exact occurrence even if the word repeats.
- "position": 0-based word index (splitting INPUT TEXT by whitespace).
`.trim();

export const buildDictionaryNote = (): string => {
  const words = getDictionaryWords(50);
  if (words.length === 0) return '';
  return `\nUSER APPROVED DICTIONARY (DO NOT flag these words as spelling errors): ${words.join(', ')}`;
};
