/**
 * Word ডকুমেন্ট থেকে টেক্সট পড়া, হাইলাইট, রিপ্লেস, হাইলাইট ক্লিয়ার—সবকিছু।
 * Modern Office/WebView2 টার্গেট ধরে লেখা।
 *
 * Robustness upgrades (Bhasha Mitra branded normalization + bkit inspired rules):
 * - Centralized normalization in normalize.ts (bmStripInvisibles, bmNormalizeZeroWidth, bmMakeSearchVariants)
 * - Multi-pass search: strict → tolerant → anchor fallback
 * - Safety: Anchor-based replace ONLY for punctuation-only edits.
 */

import {
  bmStripInvisibles,
  bmNormalizeZeroWidth,
  bmUnifyBanglaVariants,
  bmNormalizeForMatch,
  bmMakeSearchVariants
} from './normalize';

export type WordTextSource = 'selection' | 'body';

/* -------------------------------------------------------------------------- */
/*                                  READ TEXT                                 */
/* -------------------------------------------------------------------------- */

/**
 * Word ডকুমেন্ট থেকে টেক্সট পড়ার ফাংশন (meta সহ)
 * - selection থাকলে সেটার টেক্সট
 * - না হলে পুরো body
 */
export const getTextFromWordWithSource = async (): Promise<{ text: string; source: WordTextSource }> => {
  try {
    return await Word.run(async (context) => {
      const selection = context.document.getSelection();
      selection.load('text');
      await context.sync();

      if (selection.text && selection.text.trim().length > 0) {
        // Normalize to \n for AI/internal processing
        const text = selection.text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
        return { text, source: 'selection' as const };
      }

      const body = context.document.body;
      body.load('text');
      await context.sync();

      const text = body.text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
      return { text, source: 'body' as const };
    });
  } catch (error) {
    console.error('Error reading Word:', error);
    return { text: '', source: 'body' };
  }
};

/**
 * Backward compatible helper: শুধু text রিটার্ন
 */
export const getTextFromWord = async (): Promise<string> => {
  const res = await getTextFromWordWithSource();
  return res.text;
};

/* -------------------------------------------------------------------------- */
/*                               NORMALIZATION HELPERS                         */
/* -------------------------------------------------------------------------- */

/**
 * Word documentation often works better with Word-style paragraph breaks (\r).
 * Our UI/AI often uses \n. So we create query variants with both.
 */
const withLfLineBreaks = (t: string) => (t || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');

const normalizeDocText = (t: string) =>
  bmNormalizeZeroWidth(bmStripInvisibles(t || ''))
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .normalize('NFC');

const toLowerSafe = (t: string) => (t || '').toLocaleLowerCase();

const stripEdgePunct = (t: string) =>
  (t || '')
    .trim()
    .replace(/^[\s"“”'’‘(\[{<]+/, '')
    .replace(/[\s,.;:!?।॥"“”'’‘)\]}>]+$/, '');

/**
 * JS side scan (heuristic) used for "closest occurrence".
 * Keep it aligned with our normalization rules.
 */
const normalizeForOccurrenceScan = (t: string) =>
  bmUnifyBanglaVariants(
    toLowerSafe(withLfLineBreaks(bmNormalizeZeroWidth(bmStripInvisibles(t || '')))).normalize('NFC')
  );

/* -------------------------------------------------------------------------- */
/*                              WORD SEARCH OPTIONS                            */
/* -------------------------------------------------------------------------- */

/**
 * NOTE: ignorePunctuations/ignoreSpace সব টাইপ ডেফিনিশনে নাও থাকতে পারে—তাই any ব্যবহার।
 */
const SEARCH_OPTIONS: any = {
  matchCase: false,
  matchWholeWord: false,
  ignorePunctuations: true,
  ignoreSpace: true
};

const STRICT_SEARCH_OPTIONS: any = {
  matchCase: false,
  matchWholeWord: false,
  ignorePunctuations: false,
  ignoreSpace: false
};

/* -------------------------------------------------------------------------- */
/*                         POSITION-BASED OCCURRENCE HELPERS                    */
/* -------------------------------------------------------------------------- */

/**
 * আনুমানিকভাবে wordIndex -> characterIndex বের করে।
 * - whitespace দিয়ে word count করে
 */
const wordIndexToCharIndex = (text: string, wordIndex: number): number => {
  if (!text) return 0;
  if (!Number.isFinite(wordIndex)) return 0;

  const len = text.length;

  if (wordIndex <= 0) {
    let i = 0;
    while (i < len && /\s/.test(text[i])) i++;
    return Math.max(0, Math.min(i, Math.max(0, len - 1)));
  }

  let idx = 0;
  let currentWord = -1;

  while (idx < len) {
    while (idx < len && /\s/.test(text[idx])) idx++;
    if (idx >= len) break;

    currentWord++;
    if (currentWord === wordIndex) return idx;

    while (idx < len && !/\s/.test(text[idx])) idx++;
  }

  return Math.max(0, len - 1);
};

/**
 * JS side scan (heuristic) used for "closest occurrence".
 * Keep it aligned with our normalization rules.
 */
const stripLeadingNoiseOnly = (t: string) => (t || '').trim().replace(/^[\s"“”'’‘(\[{<]+/, '');

/**
 * documentText এর মধ্যে needle (case-insensitive) এর সব occurrence position বের করে।
 * NOTE: heuristic; Word.search ordering/behavior may differ.
 */
const findAllOccurrences = (documentText: string, needle: string): number[] => {
  const hay = normalizeForOccurrenceScan(documentText);
  const ndl = normalizeForOccurrenceScan(needle);

  if (!ndl.trim()) return [];

  const positions: number[] = [];
  let start = 0;

  while (true) {
    const pos = hay.indexOf(ndl, start);
    if (pos === -1) break;
    positions.push(pos);
    start = pos + Math.max(1, ndl.length);
  }

  if (positions.length > 0) return positions;

  // Fallback fuzzy: bmNormalizeForMatch per line
  const normNdl = bmNormalizeForMatch(needle);
  if (normNdl.length < 3) return [];

  const fuzzy: number[] = [];
  const segments = withLfLineBreaks(bmNormalizeZeroWidth(bmStripInvisibles(documentText))).split(/\n/);
  let currentOffset = 0;

  for (const seg of segments) {
    const normSeg = bmNormalizeForMatch(seg);
    if (normSeg.includes(normNdl)) {
      const normIdx = normSeg.indexOf(normNdl);
      const ratio = seg.length / (normSeg.length || 1);
      const approxSegIdx = Math.floor(normIdx * ratio);
      fuzzy.push(currentOffset + approxSegIdx);
    }
    currentOffset += seg.length + 1;
  }

  return fuzzy;
};

/* -------------------------------------------------------------------------- */
/*                             SCOPE / QUERY BUILDERS                          */
/* -------------------------------------------------------------------------- */

type Scope = { scope: any; scopeText: string; name: 'selection' | 'body' };

const getScopes = async (context: Word.RequestContext): Promise<Scope[]> => {
  const selection = context.document.getSelection();
  const body = context.document.body;

  selection.load('text');
  body.load('text');
  await context.sync();

  const selText = normalizeDocText(selection.text || '');
  const bodyText = normalizeDocText(body.text || '');

  const scopes: Scope[] = [];
  if (selText.trim().length > 0) {
    scopes.push({ scope: selection, scopeText: selText, name: 'selection' });
  }
  scopes.push({ scope: body, scopeText: bodyText, name: 'body' });
  return scopes;
};

const countWords = (t: string) => {
  const m = (t || '').trim().match(/\S+/g);
  return m ? m.length : 0;
};

const sliceByLastNWords = (text: string, n: number): string => {
  const t = (text || '').normalize('NFC').trim();
  if (!t) return '';

  const matches: RegExpExecArray[] = [];
  const regex = /\S+/g;
  let m;
  while ((m = regex.exec(t)) !== null) matches.push(m);

  if (matches.length <= n) return t;

  const startMatch = matches[matches.length - n];
  const startIdx = typeof startMatch.index === 'number' ? startMatch.index : 0;
  return t.slice(startIdx).trim();
};

const sliceByFirstNWords = (text: string, n: number): string => {
  const t = (text || '').normalize('NFC').trim();
  if (!t) return '';

  const matches: RegExpExecArray[] = [];
  const regex = /\S+/g;
  let m;
  while ((m = regex.exec(t)) !== null) matches.push(m);

  if (matches.length <= n) return t;

  const endMatch = matches[n - 1];
  const endIdx = (typeof endMatch.index === 'number' ? endMatch.index : 0) + (endMatch[0]?.length || 0);
  return t.slice(0, endIdx).trim();
};

const sliceByMiddleNWords = (text: string, n: number): string => {
  const t = (text || '').normalize('NFC').trim();
  if (!t) return '';

  const matches: RegExpExecArray[] = [];
  const regex = /\S+/g;
  let m;
  while ((m = regex.exec(t)) !== null) matches.push(m);

  if (matches.length <= n) return t;

  const start = Math.floor((matches.length - n) / 2);
  const startIdx = typeof matches[start].index === 'number' ? matches[start].index : 0;
  const endMatch = matches[start + n - 1];
  const endIdx = (typeof endMatch.index === 'number' ? endMatch.index : 0) + (endMatch[0]?.length || 0);

  return t.slice(startIdx, endIdx).trim();
};

const WORD_SEARCH_MAX_CHARS = 250;

const buildQueryVariants = (raw: string): string[] =>
  bmMakeSearchVariants(raw).filter((q) => q.length > 0 && q.length <= WORD_SEARCH_MAX_CHARS);

const capTailQuery = (tail: string): string => {
  const t = (tail || '').trim();
  if (t.length <= WORD_SEARCH_MAX_CHARS) return t;
  const sliced = t.slice(-WORD_SEARCH_MAX_CHARS).trim();
  const firstSpace = sliced.indexOf(' ');
  return firstSpace > 0 && firstSpace < 40 ? sliced.slice(firstSpace + 1).trim() : sliced;
};

/* -------------------------------------------------------------------------- */
/*                       FIND RESULTS (STRICT / TOLERANT / ANCHOR)             */
/* -------------------------------------------------------------------------- */

type FindMode = 'strict' | 'tolerant' | 'anchor' | 'anchor-paragraph';

type FindOptions = {
  allowAnchorFallback?: boolean;
  allowParagraphScopedAnchorFallback?: boolean;
  position?: number;
};

type FindResult = {
  scope: Scope;
  results: Word.RangeCollection;
  usedQuery: string;
  usedMode: FindMode;
  preferredIndices?: number[];
};

const findFirstNonEmpty = async (
  context: Word.RequestContext,
  scopes: Scope[],
  queries: string[],
  options: any,
  mode: FindMode
): Promise<FindResult | null> => {
  for (const sc of scopes) {
    for (const q of queries) {
      const results = sc.scope.search(q, options);
      results.load('items');
      await context.sync();

      if (results.items && results.items.length > 0) {
        return { scope: sc, results, usedQuery: q, usedMode: mode };
      }
    }
  }
  return null;
};

/**
 * Anchor fallback:
 * - Tail anchor search (short query)
 * - Then validate by paragraph includes prefix (and middle for long text)
 */
const findByAnchors = async (
  context: Word.RequestContext,
  scopes: Scope[],
  rawText: string
): Promise<FindResult | null> => {
  const words = countWords(rawText);
  const use3Anchors = words >= 20;

  const prefixWords = words >= 18 ? 8 : 5;
  const midWords = words >= 18 ? 8 : 5;
  const tailWords = words >= 18 ? 8 : 5;

  const prefixRaw = stripEdgePunct(sliceByFirstNWords(rawText, prefixWords));
  const midRaw = use3Anchors ? stripEdgePunct(sliceByMiddleNWords(rawText, midWords)) : '';
  const tailRaw = capTailQuery(stripLeadingNoiseOnly(sliceByLastNWords(rawText, tailWords)));

  if (!tailRaw || tailRaw.length < 5) return null;

  const tailVariants = buildQueryVariants(tailRaw);

  const found =
    (await findFirstNonEmpty(context, scopes, tailVariants, STRICT_SEARCH_OPTIONS, 'anchor')) ??
    (await findFirstNonEmpty(context, scopes, tailVariants, SEARCH_OPTIONS, 'anchor'));

  if (!found || !found.results.items || found.results.items.length === 0) return null;

  const normPrefix = bmNormalizeForMatch(prefixRaw);
  const normMid = bmNormalizeForMatch(midRaw);

  const items = found.results.items.slice(0, Math.min(found.results.items.length, 30));
  const paraObjs: any[] = [];

  for (const r of items) {
    const p =
      (r.paragraphs as any).getFirstOrNullObject
        ? (r.paragraphs as any).getFirstOrNullObject()
        : r.paragraphs.getFirst();

    p.load('text');
    paraObjs.push(p);
  }

  await context.sync();

  const preferred: number[] = [];

  for (let i = 0; i < items.length; i++) {
    const pText = bmNormalizeForMatch(paraObjs[i]?.text || '');
    const hasPrefix = normPrefix.length >= 3 && pText.includes(normPrefix);
    const hasMid = normMid.length >= 3 && pText.includes(normMid);

    if (use3Anchors) {
      if (hasPrefix && hasMid) preferred.push(i);
    } else if (hasPrefix) {
      preferred.push(i);
    }
  }

  if (preferred.length > 0) {
    return { ...found, preferredIndices: preferred };
  }

  return found;
};

/**
 * Paragraph-scoped anchor fallback:
 * - Load candidate paragraphs and search within them
 * - Expensive: use only when needed
 */
const findByAnchorsParagraphScoped = async (
  context: Word.RequestContext,
  scopes: Scope[],
  rawText: string
): Promise<FindResult | null> => {
  const words = countWords(rawText);
  const tailWords = words >= 18 ? 10 : 6;
  const prefixWords = words >= 18 ? 10 : 6;

  const prefixRaw = stripEdgePunct(sliceByFirstNWords(rawText, prefixWords));
  const tailRaw = capTailQuery(stripLeadingNoiseOnly(sliceByLastNWords(rawText, tailWords)));

  if (!tailRaw || tailRaw.length < 6) return null;

  const normTail = bmNormalizeForMatch(tailRaw);
  const normPrefix = bmNormalizeForMatch(prefixRaw);

  for (const sc of scopes) {
    const paras = sc.scope.paragraphs;
    paras.load('items/text');
    await context.sync();

    const items: any[] = (paras.items || []).slice(0, 600);

    const candidateIdx: number[] = [];
    for (let i = 0; i < items.length; i++) {
      const pText = items[i]?.text || '';
      const normP = bmNormalizeForMatch(pText);
      if (normTail && normP.includes(normTail)) candidateIdx.push(i);
      else if (normPrefix && normPrefix.length >= 3 && normP.includes(normPrefix)) candidateIdx.push(i);
      if (candidateIdx.length >= 20) break;
    }

    if (candidateIdx.length === 0) continue;

    for (const idx of candidateIdx) {
      const p = items[idx];

      for (const q of buildQueryVariants(tailRaw)) {
        const r1 = p.search(q, STRICT_SEARCH_OPTIONS);
        r1.load('items');
        await context.sync();

        if (r1.items && r1.items.length > 0) {
          return { scope: sc, results: r1, usedQuery: q, usedMode: 'anchor-paragraph' };
        }

        const r2 = p.search(q, SEARCH_OPTIONS);
        r2.load('items');
        await context.sync();

        if (r2.items && r2.items.length > 0) {
          return { scope: sc, results: r2, usedQuery: q, usedMode: 'anchor-paragraph' };
        }
      }
    }
  }

  return null;
};

const findResultsInScopes = async (
  context: Word.RequestContext,
  scopes: Scope[],
  rawText: string,
  opts: FindOptions = {}
): Promise<FindResult | null> => {
  const variants = buildQueryVariants(rawText);

  const strict = await findFirstNonEmpty(context, scopes, variants, STRICT_SEARCH_OPTIONS, 'strict');
  if (strict) return strict;

  const tol = await findFirstNonEmpty(context, scopes, variants, SEARCH_OPTIONS, 'tolerant');
  if (tol) return tol;

  if (opts.allowAnchorFallback) {
    const anchor = await findByAnchors(context, scopes, rawText);
    if (anchor) return anchor;
  }

  if (opts.allowAnchorFallback && opts.allowParagraphScopedAnchorFallback) {
    const anchorP = await findByAnchorsParagraphScoped(context, scopes, rawText);
    if (anchorP) return anchorP;
  }

  return null;
};

/* -------------------------------------------------------------------------- */
/*                               RANGE PICKING HELPERS                         */
/* -------------------------------------------------------------------------- */

const getContextFingerprint = (text: string, charPosition: number): string => {
  if (!text) return '';
  const before = text.slice(Math.max(0, charPosition - 50), charPosition);
  const after = text.slice(charPosition, Math.min(text.length, charPosition + 100));

  const wordsBefore = before.trim().split(/\s+/).slice(-3).join(' ');
  const wordsAfter = after.trim().split(/\s+/).slice(0, 3).join(' ');

  return bmNormalizeForMatch(wordsBefore + ' ' + wordsAfter);
};

const pickBestIndex = (
  scopeText: string,
  query: string,
  total: number,
  position?: number,
  preferredIndices?: number[]
): number => {
  if (total <= 0) return 0;
  if (total === 1) return 0;

  const clamp = (i: number) => Math.min(Math.max(0, i), total - 1);

  if (position === undefined || position === null || !Number.isFinite(position)) {
    return preferredIndices && preferredIndices.length > 0 ? clamp(preferredIndices[0]) : 0;
  }

  const approxChar = wordIndexToCharIndex(scopeText, position);
  const occPositions = findAllOccurrences(scopeText, query);
  const targetFingerprint = getContextFingerprint(scopeText, approxChar);

  const candidates =
    preferredIndices && preferredIndices.length > 0 ? preferredIndices : Array.from({ length: total }, (_, i) => i);

  let best = candidates[0];
  let bestScore = -Infinity;

  for (const idx of candidates) {
    const pos = occPositions[idx] ?? -1;
    if (pos === -1) continue;

    const candFingerprint = getContextFingerprint(scopeText, pos);
    const dist = Math.abs(pos - approxChar);
    const similarityBoost = candFingerprint === targetFingerprint ? 10000 : 0;
    const score = similarityBoost - dist;

    if (score > bestScore) {
      bestScore = score;
      best = idx;
    }
  }

  return clamp(best);
};

/* -------------------------------------------------------------------------- */
/*                ANCHOR-BASED PARTIAL REPLACE (PUNCTUATION-ONLY)              */
/* -------------------------------------------------------------------------- */

type AnchorReplaceOptions = {
  position?: number;
  tailWords?: number;
  prefixWords?: number;
  maxCandidates?: number;
};

const tryReplaceSentenceTailWithAnchors = async (
  context: Word.RequestContext,
  scopes: Scope[],
  oldSentence: string,
  newSentence: string,
  opts: AnchorReplaceOptions = {}
): Promise<{ success: boolean; message?: string }> => {
  const words = countWords(oldSentence);
  const tailWords = Number.isFinite(opts.tailWords as number) ? (opts.tailWords as number) : words >= 18 ? 10 : 6;
  const prefixWords = Number.isFinite(opts.prefixWords as number) ? (opts.prefixWords as number) : words >= 18 ? 10 : 6;
  const maxCandidates = Number.isFinite(opts.maxCandidates as number) ? (opts.maxCandidates as number) : 30;

  const oldTailRaw = capTailQuery(stripLeadingNoiseOnly(sliceByLastNWords(oldSentence, tailWords)));
  const newTailRaw = capTailQuery(stripLeadingNoiseOnly(sliceByLastNWords(newSentence, tailWords)));
  const prefixRaw = stripEdgePunct(sliceByFirstNWords(oldSentence, prefixWords));

  if (!oldTailRaw || !newTailRaw) return { success: false, message: 'Anchor tail তৈরি করা যায়নি।' };

  const prefixNorm = bmNormalizeForMatch(prefixRaw);
  const prefixUsable = prefixNorm.length >= 3;

  const tailVariants = buildQueryVariants(oldTailRaw);

  for (const sc of scopes) {
    let results: Word.RangeCollection | null = null;
    let usedQuery = '';
    let usedMode: 'strict' | 'tolerant' = 'strict';

    for (const q of tailVariants) {
      const r = sc.scope.search(q, STRICT_SEARCH_OPTIONS);
      r.load('items');
      await context.sync();
      if (r.items && r.items.length > 0) {
        results = r;
        usedQuery = q;
        usedMode = 'strict';
        break;
      }
    }

    if (!results) {
      for (const q of tailVariants) {
        const r = sc.scope.search(q, SEARCH_OPTIONS);
        r.load('items');
        await context.sync();
        if (r.items && r.items.length > 0) {
          results = r;
          usedQuery = q;
          usedMode = 'tolerant';
          break;
        }
      }
    }

    if (!results || !results.items || results.items.length === 0) continue;

    const items = results.items.slice(0, Math.min(results.items.length, maxCandidates));
    const paraObjs: any[] = [];

    for (const r of items) {
      const p =
        (r.paragraphs as any).getFirstOrNullObject
          ? (r.paragraphs as any).getFirstOrNullObject()
          : r.paragraphs.getFirst();

      p.load('text');
      paraObjs.push(p);
    }

    await context.sync();

    const preferred: number[] = [];
    if (prefixUsable) {
      for (let i = 0; i < items.length; i++) {
        const pText = paraObjs[i]?.text || '';
        if (bmNormalizeForMatch(pText).includes(prefixNorm)) preferred.push(i);
      }
    }

    const idx = pickBestIndex(sc.scopeText, usedQuery, items.length, opts.position, preferred.length ? preferred : undefined);
    const target = items[idx];

    target.load('text');
    await context.sync();

    const targetText = target.text || '';
    const leading = targetText.match(/^\s*/)?.[0] || '';
    const trailing = targetText.match(/\s*$/)?.[0] || '';

    target.insertText(leading + newTailRaw.trim() + trailing, Word.InsertLocation.replace);
    await context.sync();

    return {
      success: true,
      message: usedMode === 'tolerant' ? 'Anchor tail replace applied (tolerant).' : 'Anchor tail replace applied.'
    };
  }

  return { success: false, message: 'Tail anchor ডকুমেন্টে খুঁজে পাওয়া যায়নি।' };
};

export const replacePunctuationByAnchorsInWord = async (
  oldSentence: string,
  newSentence: string,
  options: AnchorReplaceOptions = {}
): Promise<{ success: boolean; message?: string }> => {
  const cleanOld = (oldSentence || '').trim();
  const cleanNew = (newSentence || '').trim();
  if (!cleanOld || !cleanNew) return { success: false, message: 'Invalid input.' };

  try {
    return await Word.run(async (context) => {
      const scopes = await getScopes(context);

      if (bmNormalizeForMatch(cleanOld) !== bmNormalizeForMatch(cleanNew)) {
        return {
          success: false,
          message: 'Anchor replace is intended for punctuation-only changes. (Content mismatch)'
        };
      }

      return await tryReplaceSentenceTailWithAnchors(context, scopes, cleanOld, cleanNew, options);
    });
  } catch (e) {
    console.error('replacePunctuationByAnchorsInWord error:', e);
    return { success: false, message: 'ত্রুটি হয়েছে।' };
  }
};

/* -------------------------------------------------------------------------- */
/*                              HIGHLIGHT HELPERS                              */
/* -------------------------------------------------------------------------- */

const LONG_QUERY_CHAR_THRESHOLD = 100;
const LONG_QUERY_WORD_THRESHOLD = 10;

const shouldUseAnchorInBatch = (text: string) => {
  const t = (text || '').trim();
  return t.length >= LONG_QUERY_CHAR_THRESHOLD || countWords(t) >= LONG_QUERY_WORD_THRESHOLD;
};

export const highlightMultipleInWord = async (
  items: Array<{ text: string; color: string; position?: number }>
): Promise<void> => {
  if (!items || items.length === 0) return;

  if (import.meta.env.DEV) console.time('HIGHLIGHT_BATCH');

  try {
    await Word.run(async (context) => {
      const selection = context.document.getSelection();
      const body = context.document.body;
      selection.load('text');
      body.load('text');
      await context.sync();

      const selText = normalizeDocText(selection.text || '');
      const bodyText = normalizeDocText(body.text || '');

      const scopes: Array<{ scope: any; scopeText: string; name: 'selection' | 'body' }> = [];
      if (selText.trim().length > 0) scopes.push({ scope: selection, scopeText: selText, name: 'selection' });
      scopes.push({ scope: body, scopeText: bodyText, name: 'body' });

      type Task = {
        item: { text: string; color: string; position?: number };
        results: Word.RangeCollection;
        scopeText: string;
        query: string;
        kind: 'full-strict' | 'full-tolerant' | 'anchor-strict' | 'anchor-tolerant';
      };

      const tasks: Task[] = [];

      for (const item of items) {
        const cleanText = (item.text || '').trim();
        if (!cleanText) continue;

        const variants = buildQueryVariants(cleanText);

        // Full strict & tolerant only when variants fit Word's 255-char search limit
        for (const q of variants) {
          for (const sc of scopes) {
            const r = sc.scope.search(q, STRICT_SEARCH_OPTIONS);
            r.load('items');
            tasks.push({ item, results: r, scopeText: sc.scopeText, query: q, kind: 'full-strict' });
          }
        }

        for (const q of variants) {
          for (const sc of scopes) {
            const r = sc.scope.search(q, SEARCH_OPTIONS);
            r.load('items');
            tasks.push({ item, results: r, scopeText: sc.scopeText, query: q, kind: 'full-tolerant' });
          }
        }

        // Anchor fallback when full variants are absent (>250 chars) or string is long
        if (variants.length === 0 || shouldUseAnchorInBatch(cleanText)) {
          const tail = capTailQuery(stripLeadingNoiseOnly(sliceByLastNWords(cleanText, countWords(cleanText) >= 18 ? 10 : 6)));
          if (tail && tail.length >= 6) {
            const tailVariants = buildQueryVariants(tail);

            for (const q of tailVariants) {
              for (const sc of scopes) {
                const r = sc.scope.search(q, STRICT_SEARCH_OPTIONS);
                r.load('items');
                tasks.push({ item, results: r, scopeText: sc.scopeText, query: q, kind: 'anchor-strict' });
              }
            }

            for (const q of tailVariants) {
              for (const sc of scopes) {
                const r = sc.scope.search(q, SEARCH_OPTIONS);
                r.load('items');
                tasks.push({ item, results: r, scopeText: sc.scopeText, query: q, kind: 'anchor-tolerant' });
              }
            }
          }
        }
      }

      await context.sync();

      const done = new Set<string>();

      for (const task of tasks) {
        const key = `${task.item.text}__${task.item.position ?? ''}__${task.item.color}`;
        if (done.has(key)) continue;

        const arr = task.results.items;
        if (!arr || arr.length === 0) continue;

        const idx = pickBestIndex(task.scopeText, task.query, arr.length, task.item.position);

        if (task.item.position !== undefined && task.item.position !== null) {
          arr[idx].font.highlightColor = task.item.color;
        } else {
          if (task.kind.startsWith('anchor')) {
            arr[idx].font.highlightColor = task.item.color;
          } else {
            for (const it of arr) it.font.highlightColor = task.item.color;
          }
        }

        done.add(key);
      }

      await context.sync();
    });
  } catch (error) {
    console.error('Batch highlight error:', error);
  } finally {
    if (import.meta.env.DEV) console.timeEnd('HIGHLIGHT_BATCH');
  }
};

export const highlightInWord = async (text: string, color: string, position?: number): Promise<void> => {
  const cleanText = (text || '').trim();
  if (!cleanText) return;

  try {
    await Word.run(async (context) => {
      const scopes = await getScopes(context);

      const found = await findResultsInScopes(context, scopes, cleanText, {
        allowAnchorFallback: true,
        allowParagraphScopedAnchorFallback: true,
        position
      });

      if (!found || !found.results.items || found.results.items.length === 0) return;

      const arr = found.results.items;
      const idx = pickBestIndex(found.scope.scopeText, found.usedQuery, arr.length, position, found.preferredIndices);

      if ((found.usedMode === 'anchor' || found.usedMode === 'anchor-paragraph') && (position === undefined || position === null)) {
        arr[idx].font.highlightColor = color;
      } else if (position !== undefined && position !== null) {
        arr[idx].font.highlightColor = color;
      } else {
        for (const it of arr) it.font.highlightColor = color;
      }

      await context.sync();
    });
  } catch (error) {
    console.error('Highlight error:', error);
  }
};

/* -------------------------------------------------------------------------- */
/*                              FOCUS (UX) HELPERS                             */
/* -------------------------------------------------------------------------- */

let focusTimer: any = null;
let lastFocus: { text: string; baseColor: string; position?: number } | null = null;

export const focusInWord = async (
  text: string,
  baseColor: string,
  position?: number,
  focusColor: string = '#fde047',
  durationMs: number = 1200
): Promise<void> => {
  const cleanText = (text || '').trim();
  if (!cleanText) return;

  if (focusTimer) {
    clearTimeout(focusTimer);
    focusTimer = null;
  }

  if (lastFocus && (lastFocus.text !== cleanText || lastFocus.position !== position)) {
    highlightInWord(lastFocus.text, lastFocus.baseColor, lastFocus.position).catch(() => {});
  }

  try {
    await Word.run(async (context) => {
      const scopes = await getScopes(context);

      const found = await findResultsInScopes(context, scopes, cleanText, {
        allowAnchorFallback: true,
        allowParagraphScopedAnchorFallback: true,
        position
      });

      if (!found || !found.results.items || found.results.items.length === 0) return;

      const arr = found.results.items;
      const idx = pickBestIndex(found.scope.scopeText, found.usedQuery, arr.length, position, found.preferredIndices);

      if (import.meta.env.DEV) {
        console.debug(`[BM] focusInWord mode=${found.usedMode} query="${found.usedQuery}" idx=${idx}`);
      }

      const range = arr[idx];
      range.select();
      range.font.highlightColor = focusColor;

      await context.sync();
    });

    lastFocus = { text: cleanText, baseColor, position };

    focusTimer = setTimeout(() => {
      highlightInWord(cleanText, baseColor, position).catch(() => {});
      focusTimer = null;
    }, durationMs);
  } catch (e) {
    console.error('Focus error:', e);
  }
};

/* -------------------------------------------------------------------------- */
/*                                REPLACE HELPERS                              */
/* -------------------------------------------------------------------------- */

export const replaceInWord = async (
  oldText: string,
  newText: string,
  position?: number
): Promise<{ success: boolean; message?: string }> => {
  const cleanOldText = (oldText || '').trim();
  const cleanNewText = (newText || '').trim();
  if (!cleanOldText) return { success: false };

  try {
    return await Word.run(async (context) => {
      const scopes = await getScopes(context);

      // Safety: for replace, do NOT use anchor fallback except punctuation-only gated below
      const found = await findResultsInScopes(context, scopes, cleanOldText, {
        allowAnchorFallback: false,
        allowParagraphScopedAnchorFallback: false,
        position
      });

      // Full match not found => allow anchor replace ONLY if punctuation-only change
      if (!found || !found.results.items || found.results.items.length === 0) {
        const normOld = bmNormalizeForMatch(cleanOldText);
        const normNew = bmNormalizeForMatch(cleanNewText);

        if (cleanNewText && normOld && normOld === normNew) {
          const fallback = await tryReplaceSentenceTailWithAnchors(context, scopes, cleanOldText, cleanNewText, {
            position,
            maxCandidates: 30
          });

          if (fallback.success) {
            return { success: true, message: fallback.message };
          }
        }

        return { success: false, message: 'শব্দটি ডকুমেন্টে খুঁজে পাওয়া যায়নি।' };
      }

      const arr = found.results.items;
      if (!arr || arr.length === 0) return { success: false, message: 'শব্দটি ডকুমেন্টে খুঁজে পাওয়া যায়নি।' };

      const idx = pickBestIndex(found.scope.scopeText, found.usedQuery, arr.length, position, found.preferredIndices);
      const target = arr[idx];

      if (import.meta.env.DEV) {
        console.debug(`[BM] replaceInWord mode=${found.usedMode} query="${found.usedQuery}" idx=${idx}`);
      }

      target.load('text');
      await context.sync();

      const targetText = (target.text || '').trim();
      const normTarget = bmNormalizeForMatch(targetText);
      const normOld = bmNormalizeForMatch(cleanOldText);

      // Drift protection: ensure the normalized old text is included in target
      if (!normTarget.includes(normOld)) {
        const overlap =
          normOld.length > 15
            ? normTarget.includes(normOld.slice(0, 12)) || normTarget.includes(normOld.slice(-12))
            : normTarget.includes(normOld);

        const lengthDiff = Math.abs(normTarget.length - normOld.length);
        const isHighlySimilar = (lengthDiff < 8 || lengthDiff / Math.max(1, normOld.length) < 0.1) && overlap;

        if (!isHighlySimilar && (!normOld.includes(normTarget) || normTarget.length < 3)) {
          return {
            success: false,
            message: 'ডকুমেন্ট পরিবর্তন হওয়ায় সাজেশনটি আর প্রযোজ্য নয়। দয়া করে বাক্যটি সিলেক্ট করে অ্যাপ্লাই করুন।'
          };
        }
      }

      // Preserve punctuation/extra when possible (strict substring replace)
      const lowerTarget = toLowerSafe(targetText);
      const lowerOld = toLowerSafe(cleanOldText);
      const posInTarget = lowerTarget.indexOf(lowerOld);

      if (posInTarget < 0) {
        const leading = targetText.match(/^\s*/)?.[0] || '';
        const trailing = targetText.match(/\s*$/)?.[0] || '';
        target.insertText(leading + cleanNewText + trailing, Word.InsertLocation.replace);
      } else {
        const replaced =
          targetText.slice(0, posInTarget) + cleanNewText + targetText.slice(posInTarget + cleanOldText.length);
        target.insertText(replaced, Word.InsertLocation.replace);
      }

      target.font.highlightColor = 'None';
      await context.sync();

      return { success: true };
    });
  } catch (error) {
    console.error('Replace error:', error);
    return { success: false, message: 'ত্রুটি হয়েছে।' };
  }
};

/* -------------------------------------------------------------------------- */
/*                              CLEAR HIGHLIGHTS                               */
/* -------------------------------------------------------------------------- */

export const clearHighlights = async (): Promise<void> => {
  try {
    await Word.run(async (context) => {
      context.document.body.font.highlightColor = 'None';
      await context.sync();
    });
  } catch (error) {
    console.error('Clear highlights error:', error);
  }
};

/* -------------------------------------------------------------------------- */
/*                         REWRITE STUDIO SPECIFIC UTILS                        */
/* -------------------------------------------------------------------------- */

export const getSelectionText = async (): Promise<string> => {
  try {
    return await Word.run(async (context) => {
      const selection = context.document.getSelection();
      selection.load('text');
      await context.sync();
      return (selection.text || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    });
  } catch (error) {
    console.error('getSelectionText error:', error);
    return '';
  }
};

export const replaceSelectionText = async (
  newText: string,
  fontName?: string
): Promise<{ success: boolean; message?: string }> => {
  try {
    await Word.run(async (context) => {
      const selection = context.document.getSelection();
      const range = selection.insertText(newText, Word.InsertLocation.replace);
      if (fontName) {
        range.font.name = fontName;
      }
      await context.sync();
    });
    return { success: true };
  } catch (error) {
    console.error('replaceSelectionText error:', error);
    return { success: false, message: 'সিলেকশন রিপ্লেস করা সম্ভব হয়নি।' };
  }
};

export const getSelectionWithFont = async (): Promise<{ text: string; fontName: string }> => {
  try {
    return await Word.run(async (context) => {
      const selection = context.document.getSelection();
      selection.load('text,font/name');
      await context.sync();
      return {
        text: (selection.text || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n'),
        fontName: selection.font?.name || '',
      };
    });
  } catch (error) {
    console.error('getSelectionWithFont error:', error);
    return { text: '', fontName: '' };
  }
};

/**
 * সিলেকশনের ভেতর নির্দিষ্ট টেক্সট খুঁজে সেটাকে রিপ্লেস করা।
 * এটি ম্যানুয়াল ফলব্যাক হিসেবে কাজ করে।
 */
export const replaceInSelection = async (
  oldText: string,
  newText: string
): Promise<{ success: boolean; message?: string }> => {
  const cleanOld = (oldText || '').trim();
  if (!cleanOld) return { success: false, message: 'Invalid oldText.' };

  try {
    return await Word.run(async (context) => {
      const selection = context.document.getSelection();
      const variants = buildQueryVariants(cleanOld);

      // Try strict first, then tolerant inside selection
      for (const q of variants) {
        const ranges = selection.search(q, STRICT_SEARCH_OPTIONS);
        ranges.load('items');
        await context.sync();
        if (ranges.items.length > 0) {
          ranges.items[0].insertText(newText, Word.InsertLocation.replace);
          await context.sync();
          return { success: true };
        }
      }

      for (const q of variants) {
        const ranges = selection.search(q, SEARCH_OPTIONS);
        ranges.load('items');
        await context.sync();
        if (ranges.items.length > 0) {
          ranges.items[0].insertText(newText, Word.InsertLocation.replace);
          await context.sync();
          return { success: true };
        }
      }

      return { success: false, message: 'সিলেকশনের ভেতর শব্দটি খুঁজে পাওয়া যায়নি।' };
    });
  } catch (error) {
    console.error('replaceInSelection error:', error);
    return { success: false, message: 'সিলেকশনে রিপ্লেস করা যায়নি।' };
  }
};

export const insertAtCursor = async (text: string): Promise<{ success: boolean; message?: string }> => {
  try {
    await Word.run(async (context) => {
      const selection = context.document.getSelection();
      selection.insertText(text, Word.InsertLocation.replace);
      await context.sync();
    });
    return { success: true };
  } catch (error) {
    console.error('insertAtCursor error:', error);
    return { success: false, message: 'ইনসার্ট করা সম্ভব হয়নি।' };
  }
};

export const insertBelowSelection = async (newText: string): Promise<{ success: boolean; message?: string }> => {
  try {
    await Word.run(async (context) => {
      const selection = context.document.getSelection();
      const newPara = selection.insertParagraph(newText, Word.InsertLocation.after);
      newPara.select();
      await context.sync();
    });
    return { success: true };
  } catch (error) {
    console.error('insertBelowSelection error:', error);
    return { success: false, message: 'নিচে ইনসার্ট করা সম্ভব হয়নি।' };
  }
};

export const insertHtmlAtCursor = async (html: string): Promise<{ success: boolean; message?: string }> => {
  try {
    await Word.run(async (context) => {
      const selection = context.document.getSelection();
      selection.insertHtml(html, Word.InsertLocation.replace);
      await context.sync();
    });
    return { success: true };
  } catch (error) {
    console.error('insertHtmlAtCursor error:', error);
    return { success: false, message: 'ইনসার্ট করা সম্ভব হয়নি (HTML)।' };
  }
};

export const insertHtmlBelowSelection = async (html: string): Promise<{ success: boolean; message?: string }> => {
  try {
    await Word.run(async (context) => {
      const selection = context.document.getSelection();
      selection.insertHtml(html, Word.InsertLocation.after);
      await context.sync();
    });
    return { success: true };
  } catch (error) {
    console.error('insertHtmlBelowSelection error:', error);
    return { success: false, message: 'নিচে ইনসার্ট করা সম্ভব হয়নি (HTML)।' };
  }
};