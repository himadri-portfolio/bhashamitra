import { useState, useCallback, useRef, useEffect } from 'react';
import { callGeminiJson } from '@/services/api';
import { getActiveModules } from '@/checks/registry';
import { MAIN_PROMPT_VERSION } from '@/checks/constants';
import { runLocalPunctuationPreChecks } from '@/checks/localPreChecks';
import { buildBundledCheckPrompt, getSchemaForModule, groundTargetInChunk, isNoOpReplacement } from '@/checks/brain';
import { buildBundledCheckSchema, TONE_SCHEMA, STYLE_SCHEMA, CONTENT_SCHEMA } from '@/checks/schemas';
import { getCacheKey, getCachedData, setCachedData } from '@/utils/cache';
import { normalize } from '@/utils/normalize';
import { replaceInWord, getTextFromWordWithSource, clearHighlights, replaceInSelection } from '@/utils/word';
import { isInDictionary, loadDictionary, addToDictionary, removeFromDictionary } from '@/utils/dictionary';
import type { CheckId, SuggestionItem } from '@/checks/types';
import {
  Correction,
  PunctuationIssue,
  EuphonyImprovement,
  StyleMixing,
  ContentAnalysis,
  Stats,
  ToneSuggestion,
  StyleSuggestion,
  Message
} from '@/types';
import { DocType, DOC_TYPE_CONFIG } from '@/prompts/core';
import { buildTonePrompt } from '@/prompts/tone';
import { buildStylePrompt } from '@/prompts/style';

const CHUNK_WORDS = 400;
const LARGE_TEXT_THRESHOLD_WORDS = 800;

interface TextChunk {
  text: string;
  startWordOffset: number;
}

const countWords = (text: string): number => {
  if (!text) return 0;
  const m = text.match(/\S+/g);
  return m ? m.length : 0;
};

/**
 * Split long documents into paragraph-aligned chunks up to `maxWords` each,
 * preserving each chunk's starting 0-based word offset for accurate Word highlights.
 */
const splitTextIntoChunks = (text: string, maxWords: number = CHUNK_WORDS): TextChunk[] => {
  const totalWords = countWords(text);
  if (totalWords <= LARGE_TEXT_THRESHOLD_WORDS) {
    return [{ text, startWordOffset: 0 }];
  }

  const paragraphs = text.split(/\n+/);
  const chunks: TextChunk[] = [];

  let currentParts: string[] = [];
  let currentWords = 0;
  let runningWordOffset = 0;
  let chunkStartOffset = 0;

  const flushChunk = () => {
    if (currentParts.length === 0) return;
    chunks.push({
      text: currentParts.join('\n'),
      startWordOffset: chunkStartOffset,
    });
    currentParts = [];
    currentWords = 0;
    chunkStartOffset = runningWordOffset;
  };

  for (const rawPara of paragraphs) {
    const para = rawPara.trim();
    if (!para) continue;

    const pWords = countWords(para);
    if (pWords > maxWords) {
      flushChunk();
      const tokens = para.split(/\s+/);
      for (let i = 0; i < tokens.length; i += maxWords) {
        const slice = tokens.slice(i, i + maxWords);
        chunks.push({
          text: slice.join(' '),
          startWordOffset: runningWordOffset,
        });
        runningWordOffset += slice.length;
      }
      chunkStartOffset = runningWordOffset;
      continue;
    }

    if (currentWords > 0 && currentWords + pWords > maxWords) {
      flushChunk();
    }

    currentParts.push(para);
    currentWords += pWords;
    runningWordOffset += pWords;
  }

  flushChunk();
  return chunks.length > 0 ? chunks : [{ text, startWordOffset: 0 }];
};

const groundSuggestionItems = (
  items: SuggestionItem[],
  chunk: TextChunk
): SuggestionItem[] => {
  const grounded: SuggestionItem[] = [];

  for (const item of items) {
    const isPunct = item.moduleId === 'punctuation';
    const validReplacements = (item.replacementTexts || []).filter(
      (rep) => !isNoOpReplacement(item.targetText, rep, isPunct)
    );
    if (validReplacements.length === 0) continue;

    const g = groundTargetInChunk(
      chunk.text,
      item.targetText,
      item.meta?.context,
      item.position,
      chunk.startWordOffset
    );
    if (!g.valid) continue;

    const orig = item.meta?.original
      ? {
          ...item.meta.original,
          position: g.position,
          ...(item.moduleId === 'spelling' || item.moduleId === 'euphony'
            ? { suggestions: validReplacements }
            : item.moduleId === 'mixing'
              ? { suggestion: validReplacements[0] }
              : { correctedSentence: validReplacements[0] })
        }
      : undefined;

    grounded.push({
      ...item,
      replacementTexts: validReplacements,
      position: g.position,
      apply: { ...item.apply, newText: validReplacements[0], position: g.position },
      meta: { ...item.meta, original: orig },
    });
  }

  return grounded;
};

export const useCheckEngine = (
  apiKey: string,
  selectedModel: string,
  plan: 'free' | 'pro',
  enabledMainModules: Record<CheckId, boolean>,
  docType: DocType,
  selectedTone: string,
  selectedStyle: string,
  showMessage: (text: string, type: 'success' | 'error') => void
) => {
  const [isLoading, setIsLoading] = useState(false);
  const [loadingText, setLoadingText] = useState('');

  const [corrections, setCorrections] = useState<Correction[]>([]);
  const [punctuationIssues, setPunctuationIssues] = useState<PunctuationIssue[]>([]);
  const [euphonyImprovements, setEuphonyImprovements] = useState<EuphonyImprovement[]>([]);
  const [languageStyleMixing, setLanguageStyleMixing] = useState<StyleMixing | null>(null);
  const [contentAnalysis, setContentAnalysis] = useState<ContentAnalysis | null>(null);
  const [toneSuggestions, setToneSuggestions] = useState<ToneSuggestion[]>([]);
  const [styleSuggestions, setStyleSuggestions] = useState<StyleSuggestion[]>([]);
  const [stats, setStats] = useState<Stats>({ totalWords: 0, errorCount: 0, accuracy: 100 });
  const [message, setMessage] = useState<Message | null>(null);
  const [userDictionary, setUserDictionary] = useState<string[]>([]);
  const [inputMeta, setInputMeta] = useState<{ wordCount: number; source: 'selection' | 'body' }>({ wordCount: 0, source: 'body' });

  const paragraphsCache = useRef<string[]>([]);

  useEffect(() => {
    setUserDictionary(Array.from(loadDictionary()));
  }, []);

  const handleAddToDictionary = useCallback((word: string) => {
    const updated = addToDictionary(word);
    setUserDictionary(updated);
    const normWord = normalize(word);
    setCorrections(prev => prev.filter(c => normalize(c.wrong) !== normWord));
    showMessage(`'${word}' ডিকশনারিতে যোগ করা হয়েছে`, 'success');
  }, [showMessage]);

  const handleRemoveFromDictionary = useCallback((word: string) => {
    const updated = removeFromDictionary(word);
    setUserDictionary(updated);
  }, []);

  const shouldShowSection = useCallback((id: CheckId) => {
    switch (id) {
      case 'spelling': return !!enabledMainModules.spelling && corrections.length > 0;
      case 'punctuation': return !!enabledMainModules.punctuation && punctuationIssues.length > 0;
      case 'mixing': return !!enabledMainModules.mixing && !!languageStyleMixing;
      case 'euphony': return !!enabledMainModules.euphony && euphonyImprovements.length > 0;
      case 'content': return !!enabledMainModules.content && !!contentAnalysis;
      case 'tone': return toneSuggestions.length > 0 && (!!selectedTone || !!enabledMainModules.tone);
      case 'style': return styleSuggestions.length > 0 && (selectedStyle !== 'none' || !!enabledMainModules.style);
      default: return false;
    }
  }, [
    enabledMainModules,
    selectedTone,
    selectedStyle,
    corrections.length,
    punctuationIssues.length,
    languageStyleMixing,
    euphonyImprovements.length,
    contentAnalysis,
    toneSuggestions.length,
    styleSuggestions.length
  ]);

  const runIdRef = useRef(0);
  const enabledMainModulesRef = useRef(enabledMainModules);
  enabledMainModulesRef.current = enabledMainModules;

  const getCostInfo = useCallback((wordCount: number, isBody: boolean) => {
    const active = getActiveModules(plan).filter(m => enabledMainModulesRef.current[m.id as CheckId] && (plan !== 'free' || !m.proOnly));
    if (active.length === 0) return { hint: 'Low' as 'Low' | 'Med' | 'High', calls: 0 };

    let maxHint: 'Low' | 'Med' | 'High' = 'Low';
    active.forEach(m => {
      const h = m.estimateCost(wordCount);
      if (h === 'high') maxHint = 'High';
      else if (h === 'med' && maxHint !== 'High') maxHint = 'Med';
    });

    const chunksCount = (isBody && wordCount > LARGE_TEXT_THRESHOLD_WORDS)
      ? Math.ceil(wordCount / CHUNK_WORDS)
      : 1;

    // Bundled check executes all selected main modules in 1 call per chunk
    return { hint: maxHint, calls: chunksCount };
  }, [plan]);

  const stopRun = useCallback(() => {
    runIdRef.current++;
    setIsLoading(false);
    setLoadingText('');
  }, []);

  const performMainCheck = useCallback(async (text: string, chunks: TextChunk[]) => {
    const activeModules = getActiveModules(plan).filter(m => enabledMainModulesRef.current[m.id as CheckId]);
    const currentRunId = runIdRef.current;

    if (activeModules.length === 0) {
      setStats({ totalWords: countWords(text), errorCount: 0, accuracy: 100 });
      return { spelling: [], punctuation: [], euphony: [], mixing: null };
    }

    const activeIds = activeModules.map(m => m.id);
    const useBundled = activeModules.length >= 2;
    const allSuggestions: SuggestionItem[] = [];

    for (let cIdx = 0; cIdx < chunks.length; cIdx++) {
      const chunk = chunks[cIdx];
      if (runIdRef.current !== currentRunId) return null;

      const chunkLabel = chunks.length > 1 ? ` (অংশ ${cIdx + 1}/${chunks.length})` : '';

      if (useBundled) {
        setLoadingText(`(${cIdx + 1}/${chunks.length}) স্মার্ট পরীক্ষা${chunkLabel} চলছে...`);

        const bundleKey = `bundle:${activeIds.join('+')}`;
        const cacheKey = getCacheKey(chunk.text, {
          moduleId: bundleKey,
          docType,
          model: selectedModel,
          promptVersion: MAIN_PROMPT_VERSION
        });

        let extracted = getCachedData(cacheKey) as SuggestionItem[] | null;

        if (!extracted) {
          const prompt = buildBundledCheckPrompt(chunk.text, activeIds, docType);
          const rawResult = await callGeminiJson(prompt, apiKey, selectedModel, {
            temperature: 0.1,
            maxOutputTokens: 8192,
            responseSchema: buildBundledCheckSchema(activeIds)
          });

          if (rawResult && runIdRef.current === currentRunId) {
            extracted = activeModules.reduce<SuggestionItem[]>(
              (acc, mod) => acc.concat(mod.parseResult(rawResult)),
              []
            );
            setCachedData(cacheKey, extracted);
          }
        }

        if (extracted && runIdRef.current === currentRunId) {
          allSuggestions.push(...groundSuggestionItems(extracted, chunk));
        }
      } else {
        const mod = activeModules[0];
        setLoadingText(`(${cIdx + 1}/${chunks.length}) ${mod.labelBn}${chunkLabel} চলছে...`);

        const cacheKey = getCacheKey(chunk.text, {
          moduleId: mod.id,
          docType,
          model: selectedModel,
          promptVersion: mod.promptVersion
        });

        let extracted = getCachedData(cacheKey) as SuggestionItem[] | null;

        if (!extracted) {
          const prompt = mod.buildPrompt(chunk.text, { docType });
          const rawResult = await callGeminiJson(prompt, apiKey, selectedModel, {
            temperature: 0.1,
            maxOutputTokens: 8192,
            responseSchema: getSchemaForModule(mod.id)
          });

          if (rawResult && runIdRef.current === currentRunId) {
            extracted = mod.parseResult(rawResult);
            setCachedData(cacheKey, extracted);
          }
        }

        if (extracted && runIdRef.current === currentRunId) {
          allSuggestions.push(...groundSuggestionItems(extracted, chunk));
        }
      }
    }

    if (runIdRef.current !== currentRunId) return null;

    const spellItems = allSuggestions.filter(s => s.moduleId === 'spelling');
    const punctItems = allSuggestions.filter(s => s.moduleId === 'punctuation');
    const euphItems = allSuggestions.filter(s => s.moduleId === 'euphony');
    const mixItems = allSuggestions.filter(s => s.moduleId === 'mixing');

    const seenSpell = new Set<string>();
    const spellingResults: Correction[] = [];
    for (const s of spellItems) {
      if (!s.targetText || isInDictionary(s.targetText)) continue;
      const dedupeKey = `${normalize(s.targetText)}@${s.position ?? 0}`;
      if (seenSpell.has(dedupeKey)) continue;
      seenSpell.add(dedupeKey);
      spellingResults.push(s.meta.original as Correction);
    }

    // Merge 0-cost deterministic punctuation pre-checks with AI results (deduplicated)
    const aiPunct = punctItems.map(s => s.meta.original as PunctuationIssue).filter(p => p?.currentSentence);
    const localPunct = (plan === 'pro' && enabledMainModulesRef.current.punctuation)
      ? runLocalPunctuationPreChecks(text)
      : [];

    const seenPunct = new Set<string>();
    const punctuationResults: PunctuationIssue[] = [];
    for (const p of [...localPunct, ...aiPunct]) {
      const k = normalize(p.currentSentence);
      if (!k || seenPunct.has(k)) continue;
      seenPunct.add(k);
      punctuationResults.push(p);
    }

    const seenEuph = new Set<string>();
    const euphonyResults: EuphonyImprovement[] = [];
    for (const e of euphItems) {
      const orig = e.meta.original as EuphonyImprovement;
      if (!orig?.current) continue;
      const k = `${normalize(orig.current)}@${orig.position ?? 0}`;
      if (seenEuph.has(k)) continue;
      seenEuph.add(k);
      euphonyResults.push(orig);
    }

    let mixingResults: StyleMixing | null = null;
    if (mixItems.length > 0) {
      const firstMeta = mixItems[0].meta;
      const seenMix = new Set<string>();
      const mixCorrections = mixItems
        .map(s => s.meta.original as any)
        .filter((c) => {
          if (!c?.current) return false;
          const k = `${normalize(c.current)}@${c.position ?? 0}`;
          if (seenMix.has(k)) return false;
          seenMix.add(k);
          return true;
        });

      if (mixCorrections.length > 0) {
        mixingResults = {
          detected: firstMeta.globalDetected ?? true,
          recommendedStyle: firstMeta.globalRecommendedStyle || '',
          reason: firstMeta.globalReason || '',
          corrections: mixCorrections
        } as StyleMixing;
      }
    }

    setCorrections(spellingResults);
    setPunctuationIssues(punctuationResults);
    setEuphonyImprovements(euphonyResults);
    setLanguageStyleMixing(mixingResults);

    const words = countWords(text);
    const errCount = spellingResults.length + punctuationResults.length + euphonyResults.length + (mixingResults?.corrections?.length || 0);

    setStats({
      totalWords: words,
      errorCount: errCount,
      accuracy: words === 0 ? 100 : Math.max(0, Math.floor(((words - errCount) / words) * 100))
    });

    return { spelling: spellingResults, punctuation: punctuationResults, euphony: euphonyResults, mixing: mixingResults };
  }, [apiKey, docType, plan, selectedModel]);

  const performToneCheck = useCallback(async (chunks: TextChunk[]) => {
    if (plan !== 'pro' || !selectedTone) return [];
    const combined: ToneSuggestion[] = [];

    for (const chunk of chunks) {
      const cacheKey = getCacheKey(chunk.text, {
        moduleId: 'tone',
        docType,
        tone: selectedTone,
        model: selectedModel,
        promptVersion: MAIN_PROMPT_VERSION
      });
      let result = getCachedData(cacheKey);
      if (!result) {
        const prompt = buildTonePrompt(chunk.text, selectedTone);
        result = await callGeminiJson(prompt, apiKey, selectedModel, {
          temperature: 0.2,
          maxOutputTokens: 8192,
          responseSchema: TONE_SCHEMA
        });
        if (result && result.toneConversions?.length > 0) setCachedData(cacheKey, result);
      }

      for (const t of result?.toneConversions || []) {
        if (!t?.current || !t?.suggestion || isNoOpReplacement(t.current, t.suggestion)) continue;
        const g = groundTargetInChunk(chunk.text, t.current, t.context, t.position, chunk.startWordOffset);
        if (!g.valid) continue;
        combined.push({ ...t, position: g.position });
      }
    }

    setToneSuggestions(combined);
    return combined;
  }, [apiKey, docType, plan, selectedModel, selectedTone]);

  const performStyleCheck = useCallback(async (chunks: TextChunk[]) => {
    if (plan !== 'pro' || selectedStyle === 'none') return [];
    const combined: StyleSuggestion[] = [];

    for (const chunk of chunks) {
      const cacheKey = getCacheKey(chunk.text, {
        moduleId: 'style',
        docType,
        style: selectedStyle,
        model: selectedModel,
        promptVersion: MAIN_PROMPT_VERSION
      });
      let result = getCachedData(cacheKey);
      if (!result) {
        const prompt = buildStylePrompt(chunk.text, selectedStyle);
        result = await callGeminiJson(prompt, apiKey, selectedModel, {
          temperature: 0.2,
          maxOutputTokens: 8192,
          responseSchema: STYLE_SCHEMA
        });
        if (result && result.styleConversions?.length > 0) setCachedData(cacheKey, result);
      }

      for (const s of result?.styleConversions || []) {
        if (!s?.current || !s?.suggestion || isNoOpReplacement(s.current, s.suggestion)) continue;
        const g = groundTargetInChunk(chunk.text, s.current, s.context, s.position, chunk.startWordOffset);
        if (!g.valid) continue;
        combined.push({ ...s, position: g.position });
      }
    }

    setStyleSuggestions(combined);
    return combined;
  }, [apiKey, docType, plan, selectedModel, selectedStyle]);

  const analyzeContentLogic = useCallback(async (text: string) => {
    if (plan !== 'pro') return;
    const words = text.trim().split(/\s+/);
    const sampleText = words.length > 1500 ? words.slice(0, 1500).join(' ') : text;

    const cacheKey = getCacheKey(sampleText, {
      moduleId: 'content',
      docType,
      model: selectedModel,
      promptVersion: MAIN_PROMPT_VERSION
    });
    let result = getCachedData(cacheKey);
    if (!result) {
      const cfg = DOC_TYPE_CONFIG[docType];
      const prompt = `Role: ${cfg.roleInstruction}\nTask: Analyze the provided Bengali content briefly and respond in Bengali.\nINPUT: """${sampleText}"""\nOUTPUT JSON: { "contentType": "...", "description": "...", "missingElements": [], "suggestions": [] }`;
      result = await callGeminiJson(prompt, apiKey, selectedModel, {
        temperature: 0.4,
        maxOutputTokens: 4096,
        responseSchema: CONTENT_SCHEMA
      });
      if (result) setCachedData(cacheKey, result);
    }
    setContentAnalysis(result);
  }, [apiKey, docType, plan, selectedModel]);

  const checkSpelling = useCallback(async () => {
    const currentRunId = ++runIdRef.current;
    setIsLoading(true);
    setLoadingText('লেখা সংগ্রহ করা হচ্ছে...');
    setCorrections([]);
    setPunctuationIssues([]);
    setEuphonyImprovements([]);
    setLanguageStyleMixing(null);
    setToneSuggestions([]);
    setStyleSuggestions([]);
    setContentAnalysis(null);

    try {
      await clearHighlights();
      const meta = await getTextFromWordWithSource();
      if (!meta.text.trim()) {
        showMessage('কোনো লেখা পাওয়া যায়নি।', 'error');
        setIsLoading(false);
        return;
      }

      try {
        await Word.run(async (context) => {
          const body = context.document.body;
          const paras = body.paragraphs;
          paras.load('items/text');
          await context.sync();
          paragraphsCache.current = (paras.items || []).map(p => p.text || '');
        });
      } catch (err) {
        console.warn('Paragraph caching failed:', err);
      }

      if (currentRunId !== runIdRef.current) return;
      const wordCount = countWords(meta.text);
      setInputMeta({ wordCount, source: meta.source });

      const chunks = splitTextIntoChunks(meta.text, CHUNK_WORDS);

      const checkTasks: Promise<any>[] = [performMainCheck(meta.text, chunks)];
      if (selectedTone) checkTasks.push(performToneCheck(chunks));
      if (selectedStyle !== 'none') checkTasks.push(performStyleCheck(chunks));
      if (enabledMainModulesRef.current.content) checkTasks.push(analyzeContentLogic(meta.text));

      await Promise.all(checkTasks);

      if (currentRunId === runIdRef.current) {
        showMessage('পরীক্ষা সম্পন্ন হয়েছে ✓', 'success');
      }
    } catch (err: any) {
      if (currentRunId === runIdRef.current) {
        showMessage(err?.message || 'ত্রুটি হয়েছে।', 'error');
      }
    } finally {
      if (currentRunId === runIdRef.current) {
        setIsLoading(false);
        setLoadingText('');
      }
    }
  }, [performMainCheck, performToneCheck, performStyleCheck, analyzeContentLogic, selectedTone, selectedStyle, showMessage]);

  const cleanSuggestionsAfterReplace = useCallback((oldText: string) => {
    const target = normalize(oldText.trim());
    const isNotMatch = (textToCheck: string) => normalize(textToCheck) !== target;

    setCorrections(prev => prev.filter(c => isNotMatch(c.wrong)));
    setEuphonyImprovements(prev => prev.filter(e => isNotMatch(e.current)));
    setPunctuationIssues(prev => prev.filter(p => isNotMatch(p.currentSentence)));
    setToneSuggestions(prev => prev.filter(t => isNotMatch(t.current)));
    setStyleSuggestions(prev => prev.filter(s => isNotMatch(s.current)));

    setLanguageStyleMixing(prev => {
      if (!prev || !(prev as any).corrections) return prev;
      const filtered = (prev as any).corrections.filter((c: any) => isNotMatch(c.current));
      return filtered.length > 0 ? ({ ...(prev as any), corrections: filtered } as StyleMixing) : null;
    });
  }, []);

  const handleReplace = useCallback(async (oldText: string, newText: string, position?: number) => {
    const result = await replaceInWord(oldText, newText, position);
    if (result.success) {
      cleanSuggestionsAfterReplace(oldText);
      showMessage('সংশোধিত হয়েছে ✓', 'success');
      return true;
    } else {
      showMessage(result.message || 'শব্দটি ডকুমেন্টে খুঁজে পাওয়া যায়নি।', 'error');
      return false;
    }
  }, [showMessage, cleanSuggestionsAfterReplace]);

  const handleManualReplace = useCallback(async (oldText: string, newText: string) => {
    const result = await replaceInSelection(oldText, newText);
    if (result.success) {
      cleanSuggestionsAfterReplace(oldText);
      showMessage('সংশোধিত হয়েছে (সিলেকশন থেকে) ✓', 'success');
      return true;
    } else {
      showMessage(result.message || 'সিলেকশনে খুঁজে পাওয়া যায়নি।', 'error');
      return false;
    }
  }, [showMessage, cleanSuggestionsAfterReplace]);

  const applyAllInCategory = useCallback(async (category: 'spelling' | 'punctuation' | 'mixing') => {
    let pairs: Array<{ oldText: string; newText: string; position?: number }> = [];

    if (category === 'spelling') {
      pairs = corrections
        .filter(c => c.wrong && c.suggestions?.[0])
        .map(c => ({ oldText: c.wrong, newText: c.suggestions[0], position: c.position }));
    } else if (category === 'punctuation') {
      pairs = punctuationIssues
        .filter(p => p.currentSentence && p.correctedSentence)
        .map(p => ({ oldText: p.currentSentence, newText: p.correctedSentence, position: p.position }));
    } else if (category === 'mixing' && languageStyleMixing?.corrections) {
      pairs = languageStyleMixing.corrections
        .filter((m: any) => m.current && m.suggestion)
        .map((m: any) => ({ oldText: m.current, newText: m.suggestion, position: m.position }));
    }

    if (pairs.length === 0) return;

    let applied = 0;
    let skipped = 0;

    for (const item of pairs) {
      const res = await replaceInWord(item.oldText, item.newText, item.position);
      if (res.success) {
        applied++;
        cleanSuggestionsAfterReplace(item.oldText);
      } else {
        skipped++;
      }
    }

    if (applied > 0) {
      showMessage(
        skipped > 0
          ? `${applied}টি সংশোধন প্রয়োগ হয়েছে (${skipped}টি পাওয়া যায়নি)`
          : `সবগুলো (${applied}টি) সংশোধন প্রয়োগ হয়েছে ✓`,
        'success'
      );
    } else {
      showMessage('কোনো সংশোধন প্রয়োগ করা যায়নি।', 'error');
    }
  }, [corrections, punctuationIssues, languageStyleMixing, cleanSuggestionsAfterReplace, showMessage]);

  const dismissSuggestion = useCallback((
    type: 'spelling' | 'tone' | 'style' | 'mixing' | 'punct' | 'euphony',
    textToDismiss: string
  ) => {
    const target = normalize(textToDismiss);
    const isNotMatch = (t: string) => normalize(t) !== target;

    switch (type) {
      case 'spelling': setCorrections(prev => prev.filter(c => isNotMatch(c.wrong))); break;
      case 'tone': setToneSuggestions(prev => prev.filter(t => isNotMatch(t.current))); break;
      case 'style': setStyleSuggestions(prev => prev.filter(s => isNotMatch(s.current))); break;
      case 'mixing':
        setLanguageStyleMixing(prev => {
          if (!prev || !(prev as any).corrections) return prev;
          const filtered = (prev as any).corrections.filter((c: any) => isNotMatch(c.current));
          return filtered.length > 0 ? ({ ...(prev as any), corrections: filtered } as StyleMixing) : null;
        });
        break;
      case 'punct': setPunctuationIssues(prev => prev.filter(p => isNotMatch(p.currentSentence))); break;
      case 'euphony': setEuphonyImprovements(prev => prev.filter(e => isNotMatch(e.current))); break;
    }
  }, []);

  return {
    isLoading, setIsLoading,
    loadingText, setLoadingText,
    corrections, setCorrections,
    punctuationIssues, setPunctuationIssues,
    euphonyImprovements, setEuphonyImprovements,
    languageStyleMixing, setLanguageStyleMixing,
    stats, setStats,
    runIdRef,
    performMainCheck,
    stopRun,
    getCostInfo,
    handleReplace,
    handleManualReplace,
    applyAllInCategory,
    dismissSuggestion,
    countWords,
    userDictionary,
    handleAddToDictionary,
    handleRemoveFromDictionary,
    shouldShowSection,
    inputMeta,
    checkSpelling,
    contentAnalysis,
    setContentAnalysis,
    toneSuggestions,
    styleSuggestions,
    message,
    setMessage,
    clearMessage: () => setMessage(null)
  };
};
