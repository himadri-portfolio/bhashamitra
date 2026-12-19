import { useState, useCallback, useRef, useEffect } from 'react';
import { callGeminiJson } from '@/services/api';
import { getActiveModules } from '@/checks/registry';
import { getCacheKey, getCachedData, setCachedData } from '@/utils/cache';
import { normalize } from '@/utils/normalize';
import { replaceInWord } from '@/utils/word';
import { isInDictionary, loadDictionary, addToDictionary, removeFromDictionary } from '@/utils/dictionary';
import { getTextFromWordWithSource, clearHighlights, replaceInSelection } from '@/utils/word';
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
  
  // Paragraph caching for performance
  const paragraphsCache = useRef<string[]>([]);

  useEffect(() => {
    setUserDictionary(Array.from(loadDictionary()));
  }, []);

  const handleAddToDictionary = useCallback((word: string) => {
    const updated = addToDictionary(word);
    setUserDictionary(updated);
    setCorrections(prev => prev.filter(c => c.wrong !== word));
    showMessage(`'${word}' ডিকশনারিতে যোগ করা হয়েছে`, 'success');
  }, [showMessage]);

  const handleRemoveFromDictionary = useCallback((word: string) => {
    const updated = removeFromDictionary(word);
    setUserDictionary(updated);
  }, []);

  const shouldShowSection = useCallback((id: CheckId) => {
    if (!enabledMainModules[id]) return false;
    switch (id) {
      case 'spelling': return corrections.length > 0;
      case 'punctuation': return punctuationIssues.length > 0;
      case 'mixing': return !!languageStyleMixing;
      case 'euphony': return euphonyImprovements.length > 0;
      case 'content': return !!contentAnalysis;
      case 'tone': return toneSuggestions.length > 0;
      case 'style': return styleSuggestions.length > 0;
      default: return false;
    }
  }, [enabledMainModules, corrections.length, punctuationIssues.length, languageStyleMixing, euphonyImprovements.length, contentAnalysis, toneSuggestions.length, styleSuggestions.length]);

  const runIdRef = useRef(0);
  const enabledMainModulesRef = useRef(enabledMainModules);
  
  // Sync latest modules into ref for async loops
  enabledMainModulesRef.current = enabledMainModules;

  const countWords = (text: string): number => {
    if (!text) return 0;
    const m = text.match(/\S+/g);
    return m ? m.length : 0;
  };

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

    return { hint: maxHint, calls: chunksCount * active.length };
  }, [plan]);

  const stopRun = useCallback(() => {
    runIdRef.current++;
    setIsLoading(false);
    setLoadingText('');
  }, []);

  const performMainCheck = async (text: string) => {
    const activeModules = getActiveModules(plan).filter(m => enabledMainModulesRef.current[m.id as CheckId]);
    const currentRunId = runIdRef.current;

    let allSuggestions: SuggestionItem[] = [];

    for (let i = 0; i < activeModules.length; i++) {
      if (runIdRef.current !== currentRunId) return null; // Aborted

      const mod = activeModules[i];
      setLoadingText(`(${i + 1}/${activeModules.length}) ${mod.labelBn} চলছে...`);

      const cacheKey = getCacheKey(text, {
        moduleId: mod.id,
        docType,
        model: selectedModel,
        promptVersion: mod.promptVersion
      });

      const cachedData = getCachedData(cacheKey);
      if (cachedData) {
        allSuggestions.push(...cachedData);
        continue;
      }

      // Fetch from API
      const prompt = mod.buildPrompt(text, { docType });
      const rawResult = await callGeminiJson(prompt, apiKey, selectedModel, {
        temperature: 0.1,
        maxOutputTokens: 8192
      });

      if (rawResult && runIdRef.current === currentRunId) {
        const extracted = mod.parseResult(rawResult);
        setCachedData(cacheKey, extracted);
        allSuggestions.push(...extracted);
      }
    }

    if (runIdRef.current !== currentRunId) return null;

    // Filter Dictionary
    const spellItems = allSuggestions.filter(s => s.moduleId === 'spelling');
    const punctItems = allSuggestions.filter(s => s.moduleId === 'punctuation');
    const euphItems = allSuggestions.filter(s => s.moduleId === 'euphony');
    const mixItems = allSuggestions.filter(s => s.moduleId === 'mixing');

    const spellingResults: Correction[] = spellItems
      .filter(s => !isInDictionary(s.targetText))
      .map(s => s.meta.original as Correction);

    const punctuationResults: PunctuationIssue[] = punctItems.map(s => s.meta.original as PunctuationIssue);
    const euphonyResults: EuphonyImprovement[] = euphItems.map(s => s.meta.original as EuphonyImprovement);

    let mixingResults: StyleMixing | null = null;
    if (mixItems.length > 0) {
      const firstMeta = mixItems[0].meta;
      mixingResults = {
        detected: firstMeta.globalDetected || true,
        recommendedStyle: firstMeta.globalRecommendedStyle || '',
        reason: firstMeta.globalReason || '',
        corrections: mixItems.map(s => s.meta.original as any)
      } as StyleMixing;
    }

    setCorrections(spellingResults);
    setPunctuationIssues(punctuationResults);
    setEuphonyImprovements(euphonyResults);
    setLanguageStyleMixing(mixingResults);

    const words = countWords(text);
    const errCount = spellingResults.length + punctuationResults.length + euphonyResults.length + (mixingResults?.corrections?.length || 0);

    const newStats = {
      totalWords: words,
      errorCount: errCount,
      accuracy: words === 0 ? 100 : Math.max(0, Math.floor(((words - errCount) / words) * 100))
    };
    setStats(newStats);

    return { spelling: spellingResults, punctuation: punctuationResults, euphony: euphonyResults, mixing: mixingResults };
  };

  const performToneCheck = async (text: string) => {
    if (plan !== 'pro' || !selectedTone) return [];
    const cacheKey = getCacheKey(text, { moduleId: 'tone', docType, tone: selectedTone, model: selectedModel, promptVersion: '1.0' });
    const cached = getCachedData(cacheKey);
    let result = cached;
    if (!result) {
      const prompt = buildTonePrompt(text, selectedTone);
      result = await callGeminiJson(prompt, apiKey, selectedModel, { temperature: 0.2, maxOutputTokens: 8192 });
      if (result && result.toneConversions?.length > 0) setCachedData(cacheKey, result);
    }
    const suggestions = (result?.toneConversions || []).map((t: any) => ({ ...t, position: t.position ?? 0 }));
    setToneSuggestions(suggestions);
    return suggestions;
  };

  const performStyleCheck = async (text: string) => {
    if (plan !== 'pro' || selectedStyle === 'none') return [];
    const cacheKey = getCacheKey(text, { moduleId: 'style', docType, style: selectedStyle, model: selectedModel, promptVersion: '1.0' });
    const cached = getCachedData(cacheKey);
    let result = cached;
    if (!result) {
      const prompt = buildStylePrompt(text, selectedStyle);
      result = await callGeminiJson(prompt, apiKey, selectedModel, { temperature: 0.2, maxOutputTokens: 8192 });
      if (result && result.styleConversions?.length > 0) setCachedData(cacheKey, result);
    }
    const suggestions = (result?.styleConversions || []).map((s: any) => ({ ...s, position: s.position ?? 0 }));
    setStyleSuggestions(suggestions);
    return suggestions;
  };

  const analyzeContentLogic = async (text: string) => {
    if (plan !== 'pro') return;
    const cacheKey = getCacheKey(text, { moduleId: 'content', docType, model: selectedModel, promptVersion: '1.0' });
    const cached = getCachedData(cacheKey);
    let result = cached;
    if (!result) {
      const cfg = DOC_TYPE_CONFIG[docType];
      const prompt = `Role: ${cfg.roleInstruction}\nTask: Analyze content briefly.\nINPUT: """${text}"""\nOUTPUT JSON: { "contentType": "...", "description": "...", "missingElements": [], "suggestions": [] }`;
      result = await callGeminiJson(prompt, apiKey, selectedModel, { temperature: 0.4, maxOutputTokens: 8192 });
      if (result) setCachedData(cacheKey, result);
    }
    setContentAnalysis(result);
  };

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

      // Populate paragraph cache for faster anchor searches later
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
      setInputMeta({ wordCount: countWords(meta.text), source: meta.source });

      // Run parallel checks for secondary modules
      const checkTasks: Promise<any>[] = [performMainCheck(meta.text)];
      if (enabledMainModules.tone || selectedTone) checkTasks.push(performToneCheck(meta.text));
      if (enabledMainModules.style || selectedStyle !== 'none') checkTasks.push(performStyleCheck(meta.text));
      if (enabledMainModules.content) checkTasks.push(analyzeContentLogic(meta.text));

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
  }, [performMainCheck, selectedTone, selectedStyle, docType, enabledMainModules, showMessage]);

  const cleanSuggestionsAfterReplace = useCallback((oldText: string) => {
    const target = normalize(oldText.trim());
    const isNotMatch = (textToCheck: string) => normalize(textToCheck) !== target;

    setCorrections(prev => prev.filter(c => isNotMatch(c.wrong)));
    setEuphonyImprovements(prev => prev.filter(e => isNotMatch(e.current)));
    setPunctuationIssues(prev => prev.filter(p => isNotMatch(p.currentSentence)));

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

  const dismissSuggestion = useCallback((
    type: 'spelling' | 'tone' | 'style' | 'mixing' | 'punct' | 'euphony',
    textToDismiss: string
  ) => {
    const target = normalize(textToDismiss);
    const isNotMatch = (t: string) => normalize(t) !== target;

    switch (type) {
      case 'spelling': setCorrections(prev => prev.filter(c => isNotMatch(c.wrong))); break;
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
