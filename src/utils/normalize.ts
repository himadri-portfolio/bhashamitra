/* -------------------------------------------------------------------------- */
/*                        TEXT NORMALIZATION (Bhasha Mitra)                   */
/* -------------------------------------------------------------------------- */

/**
 * [Bhasha Mitra] Strip invisible / confusing characters.
 * Removes: NBSP, ZWSP, BOM, and ZWNJ.
 * PRESERVES: ZWJ (handled by bmNormalizeZeroWidth).
 */
export const bmStripInvisibles = (str: string): string => {
  if (!str) return '';
  return str
    .replace(/\u00A0/g, ' ')               // NBSP -> space
    .replace(/[\u200B\u200C\uFEFF]/g, ''); // ZWSP, ZWNJ, BOM (Removes ZWNJ, preserves ZWJ)
};

/**
 * [Bhasha Mitra] Normalize Zero-Width Joiner (ZWJ).
 * Strategy: Mark-Remove-Restore to keep only র\u200D(?=\u09CD\u09AF).
 */
export const bmNormalizeZeroWidth = (str: string): string => {
  if (!str) return '';
  const marker = '___BM_ZWJ_MARKER___';
  // 1. Mark র\u200D\u09CD\u09AF
  let s = str.replace(/\u09B0\u200D\u09CD\u09AF/g, marker);
  // 2. Remove all other ZWJs
  s = s.replace(/\u200D/g, '');
  // 3. Restore র\u200D\u09CD\u09AF
  return s.replace(new RegExp(marker, 'g'), '\u09B0\u200D\u09CD\u09AF');
};

/**
 * [Bhasha Mitra] Unify Bangla Unicode variants (composed -> decomposed).
 * - য় -> য+়
 * - ড় -> ড+়
 * - ঢ় -> ঢ+়
 */
export const bmUnifyBanglaVariants = (str: string): string => {
  if (!str) return '';
  return str
    .replace(/\u09DF/g, '\u09AF\u09BC') // য়
    .replace(/\u09DC/g, '\u09A1\u09BC') // ড়
    .replace(/\u09DD/g, '\u09A2\u09BC'); // ঢ়
};

/**
 * [Bhasha Mitra] Decompose to Composed variants (for search query expansion).
 */
export const bmToComposedBanglaVariants = (str: string): string => {
  if (!str) return '';
  return str
    .replace(/\u09AF\u09BC/g, '\u09DF') // য+় -> য়
    .replace(/\u09A1\u09BC/g, '\u09DC') // ড+় -> ড়
    .replace(/\u09A2\u09BC/g, '\u09DD'); // ঢ+় -> ঢ়
};

/**
 * [Bhasha Mitra] Normalize text for comparison / matching.
 * Used for "punctuation-only" gate and internal search.
 * - trims & collapses spaces
 * - lowercase
 * - NFC normalize
 * - removes punctuation
 * - unifies Bangla variants (decomposed)
 */
export const bmNormalizeForMatch = (str: string): string => {
  if (!str) return '';
  const s = bmStripInvisibles(str)
    .trim()
    .replace(/[\r\n]+/g, ' ')
    .replace(/\s+/g, ' ')
    .toLocaleLowerCase()
    .normalize('NFC')
    .replace(/[,\.;:!?।॥()\[\]{}<>…"|-]/g, ''); // Remove punctuation

  return bmUnifyBanglaVariants(s);
};

/**
 * [Bhasha Mitra] Generate search query variants for Word.search.
 */
export const bmMakeSearchVariants = (raw: string): string[] => {
  if (!raw) return [];
  const base = raw.trim().normalize('NFC');
  
  const initial = [
    base,                                // Original
    bmStripInvisibles(base),            // Strip invisibles (preserves ZWJ)
    bmNormalizeZeroWidth(base),         // Normalize ZWJ (keep only for র্য)
  ];

  // ZWJ-insert variant: র(?=\u09CD\u09AF) -> র\u200D
  if (base.includes('\u09B0\u09CD\u09AF')) {
    initial.push(base.replace(/\u09B0\u09CD\u09AF/g, '\u09B0\u200D\u09CD\u09AF'));
  }

  const punctuationToSpace = (s: string) => 
    s.replace(/[,\.;:!?।॥"“”'’‘()\[\]{}<>]/g, ' ').replace(/\s+/g, ' ').trim();

  const lineBreakToR = (s: string) => s.replace(/[\r\n]+/g, '\r');
  const lineBreakToN = (s: string) => s.replace(/[\r\n]+/g, '\n');

  const variants: string[] = [];
  for (const candidate of initial) {
    if (!candidate) continue;
    
    const set = [
      candidate,
      bmUnifyBanglaVariants(candidate),
      bmToComposedBanglaVariants(candidate),
      punctuationToSpace(candidate),
      lineBreakToR(candidate),
      lineBreakToN(candidate)
    ];

    for (const s of set) {
      const final = s.trim();
      if (final) variants.push(final);
    }
  }

  return Array.from(new Set(variants));
};

/* -------------------------------------------------------------------------- */
/*                        LEGACY / WRAPPERS (For Minimal Impact)             */
/* -------------------------------------------------------------------------- */

/** @deprecated Use bmStripInvisibles */
export const stripInvisibles = (str: string): string => {
  // Original logic was more aggressive with ZWJ. 
  // We'll wrap our new logic but keep it compatible if needed.
  return bmStripInvisibles(str).replace(/\u200D/g, ''); 
};

/** @deprecated Use bmUnifyBanglaVariants */
export const unifyBanglaVariants = bmUnifyBanglaVariants;

/** @deprecated Use bmNormalizeForMatch */
export const normalize = (str: string): string => {
  if (!str) return '';
  // Keeping the old one slightly different if it was used for non-matching purposes
  const s = bmStripInvisibles(str)
    .trim()
    .replace(/[\r\n]+/g, ' ')
    .replace(/\s+/g, ' ')
    .toLocaleLowerCase()
    .normalize('NFC');
  return bmUnifyBanglaVariants(s);
};

export const cleanWordText = (text: string): string => {
  return bmStripInvisibles(text || '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n');
};

export const delay = (ms: number): Promise<void> => new Promise(resolve => setTimeout(resolve, ms));