// src/hooks/useBhashaMitra.ts
import { useState, useCallback, useRef, useEffect } from 'react';
import { normalize } from '@/utils/normalize';
import {
  getTextFromWordWithSource,
  highlightMultipleInWord,
  focusInWord,
  replaceInWord,
  clearHighlights
} from '@/utils/word';
import { callGeminiJson, listGeminiModels } from '@/services/api';
import { buildTonePrompt, getToneName, TONE_OPTIONS } from '@/prompts/tone';
import { buildStylePrompt, STYLE_OPTIONS } from '@/prompts/style';
import { DOC_TYPE_CONFIG, getDocTypeLabel, DocType } from '@/prompts/core';

import { loadDictionary, addToDictionary, removeFromDictionary, isInDictionary } from '@/utils/dictionary';
import { getCacheKey, getCachedData, setCachedData } from '@/utils/cache';
import { officeStorage, StorageFullError } from '@/utils/officeStorage';

import { getActiveModules, MAIN_PROMPT_VERSION } from '@/checks/registry';
import type { SuggestionItem, CheckId } from '@/checks/types';

const PROMPT_VERSION = MAIN_PROMPT_VERSION;
const CHUNK_WORDS = 400;
const MAX_HIGHLIGHTS = 250;
const LARGE_TEXT_THRESHOLD_WORDS = 800;
const MODELS_CACHE_KEY = 'bm_supported_models';
const MODELS_CACHE_TTL = 6 * 60 * 60 * 1000; // 6 hours

export const RECOMMENDED_MODELS = [
  'gemini-3-flash-preview',
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
  'gemini-3-pro-preview',
  'gemini-2.5-pro'
];

import type {
  Correction,
  ToneSuggestion,
  StyleSuggestion,
  StyleMixing,
  PunctuationIssue,
  EuphonyImprovement,
  ContentAnalysis,
  SectionKey,
  ViewFilter,
  ModalType,
  Stats,
  Message
} from '@/types';

type MixingCorrection = {
  current: string;
  suggestion: string;
  type?: string;
  position?: number;
};

type MainCheckResult = {
  spelling: Correction[];
  punctuation: PunctuationIssue[];
  euphony: EuphonyImprovement[];
  mixingCorrections: MixingCorrection[];
};

const countWords = (text: string): number => {
  if (!text) return 0;
  const m = text.match(/\S+/g);
  return m ? m.length : 0;
};

/**
 * টেক্সটকে word-count অনুযায়ী chunk করা (original substring preserve করে)
 * - AI position = chunk-এর ভেতরের 0-based word index
 * - তাই offsetWords যোগ করে global position বানানো যাবে
 */
const splitIntoWordChunks = (text: string, chunkWords: number): Array<{ chunkText: string; offsetWords: number }> => {
  const matches: RegExpExecArray[] = [];
  const regex = /\S+/g;
  let match;
  while ((match = regex.exec(text)) !== null) {
    matches.push(match);
  }

  if (matches.length === 0) return [];
  if (matches.length <= chunkWords) return [{ chunkText: text, offsetWords: 0 }];

  const chunks: Array<{ chunkText: string; offsetWords: number }> = [];
  for (let start = 0; start < matches.length; start += chunkWords) {
    const endExclusive = Math.min(start + chunkWords, matches.length);

    const matchArrayStart: any = matches[start];
    const matchArrayEnd: any = endExclusive < matches.length ? matches[endExclusive] : null;

    const startChar = matchArrayStart.index ?? 0;
    const nextStartChar = matchArrayEnd ? (matchArrayEnd.index ?? text.length) : text.length;

    const chunkText = text.slice(startChar, nextStartChar);
    chunks.push({ chunkText, offsetWords: start });
  }
  return chunks;
};

export const useBhashaMitra = (plan: 'free' | 'pro' = 'free') => {
  // Settings State
  const [apiKey, setApiKey] = useState('');
  const [selectedModel, setSelectedModel] = useState('gemini-2.5-flash');
  const [persistApiKey, setPersistApiKey] = useState(false);
  const [modelsStatus, setModelsStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [supportedModels, setSupportedModels] = useState<any[]>([
    { id: 'gemini-2.5-flash', displayName: 'Gemini 2.5 Flash' },
    { id: 'gemini-2.5-flash-lite', displayName: 'Gemini 2.5 Flash Lite' },
    { id: 'gemini-2.0-flash', displayName: 'Gemini 2.0 Flash' }
  ]);
  const [isRefreshingModels, setIsRefreshingModels] = useState(false);
  const [showAdvancedModels, setShowAdvancedModels] = useState(false);
  const [modelSearchFilter, setModelSearchFilter] = useState('');
  const [docType, setDocType] = useState<DocType>('generic');
  const [privacyMode, setPrivacyMode] = useState<boolean>(false);

  const autoRefreshDoneRef = useRef(false);

  // Load settings from storage (Best effort migration)
  useEffect(() => {
    const loadSettings = async () => {
      // 1. Migrate bm_supported_models if exists in localStorage but not officeStorage
      const localModelsCache = localStorage.getItem(MODELS_CACHE_KEY);
      const storageModelsCache = await officeStorage.getItem(MODELS_CACHE_KEY);

      if (localModelsCache && !storageModelsCache) {
        await officeStorage.setItem(MODELS_CACHE_KEY, localModelsCache);
        localStorage.removeItem(MODELS_CACHE_KEY);
      }

      // 2. Load basic settings
      const keys = ['gemini_api_key', 'gemini_model', 'doc_type', 'persist_api_key', 'privacy_mode'];
      const [storedKey, storedModel, storedType, storedPersist, storedPrivacy] = await Promise.all(keys.map(k => officeStorage.getItem(k)));

      const isPersistEnabled = storedPersist === 'true';
      setPersistApiKey(isPersistEnabled);

      let finalPrivacyMode = storedPrivacy === 'true';
      if (import.meta.env.DEV) console.log('[privacy_mode] on init load:', storedPrivacy);
      if (import.meta.env.DEV) console.log('[OfficeRuntime.storage available]', typeof OfficeRuntime !== 'undefined' && !!OfficeRuntime.storage);
      setPrivacyMode(finalPrivacyMode);

      // Migrate privacy_mode from localStorage if it exists there
      if (localStorage.getItem('privacy_mode') !== null) {
        await officeStorage.setItem('privacy_mode', finalPrivacyMode ? 'true' : 'false');
        localStorage.removeItem('privacy_mode');
      }

      // 3. Load API Key (either from officeStorage or temporary session if migration/persistence allows)
      let finalKey = '';
      if (isPersistEnabled && storedKey) {
        finalKey = storedKey;
      } else {
        // Migration: If older build stored key in localStorage, move to officeStorage IF persistence is on
        const oldLocalKey = localStorage.getItem('gemini_api_key');
        if (oldLocalKey) {
          finalKey = oldLocalKey;
          localStorage.removeItem('gemini_api_key');
          // Immediately persist to officeStorage if persistence is enabled
          if (isPersistEnabled) {
            await officeStorage.setItem('gemini_api_key', oldLocalKey);
          }
        }
      }
      if (finalKey) setApiKey(finalKey);

      // 4. Migration for legacy Gemini 3 incorrect IDs
      let modelToSet = storedModel || 'gemini-2.5-flash';
      modelToSet = modelToSet.replace(/^models\//, '');
      if (modelToSet === 'gemini-3.0-flash-preview') modelToSet = 'gemini-3-flash-preview';
      if (modelToSet === 'gemini-3.0-pro-preview') modelToSet = 'gemini-3-pro-preview';

      const migrationFlag = await officeStorage.getItem('bm_migrated_v6');
      if (modelToSet !== (storedModel || '') || !migrationFlag) {
        await officeStorage.setItem('gemini_model', modelToSet);
        await officeStorage.removeItem(MODELS_CACHE_KEY); // Clear stale cache to force refresh
        await officeStorage.setItem('bm_migrated_v6', 'true');
      }

      setSelectedModel(modelToSet);
      if (storedType) setDocType(storedType as DocType);

      // 5. Load cached models and decide if auto-refresh is needed
      const cachedModelsStr = await officeStorage.getItem(MODELS_CACHE_KEY);
      let needsRefresh = true;

      if (cachedModelsStr) {
        try {
          const { list, timestamp } = JSON.parse(cachedModelsStr);
          if (Date.now() - timestamp < MODELS_CACHE_TTL) {
            setSupportedModels(list);
            setModelsStatus('ready');
            needsRefresh = false;
          }
        } catch (e) {
          console.error('Failed to parse cached models:', e);
        }
      }

      // Cleanup remaining legacy localStorage keys
      localStorage.removeItem('gemini_model');
      localStorage.removeItem('doc_type');
      localStorage.removeItem('persist_api_key');

      // 6. Auto-refresh if key exists and cache is invalid
      if (finalKey && needsRefresh && !autoRefreshDoneRef.current) {
        autoRefreshDoneRef.current = true;
        // background refresh
        refreshModelsSilent(finalKey);
      } else if (!needsRefresh) {
        setModelsStatus('ready');
      } else {
        setModelsStatus('idle');
      }
    };
    loadSettings();
  }, []);

  // UI State
  const [isLoading, setIsLoading] = useState(false);
  const [loadingText, setLoadingText] = useState('');
  const [message, setMessage] = useState<Message | null>(null);
  const [activeModal, setActiveModal] = useState<ModalType>('none');
  const [viewFilter, setViewFilter] = useState<ViewFilter>('all');
  const [collapsedSections, setCollapsedSections] = useState<Record<SectionKey, boolean>>({
    spelling: false,
    tone: false,
    style: false,
    mixing: false,
    punctuation: false,
    euphony: false,
    content: false
  });

  // Dictionary State
  const [userDictionary, setUserDictionary] = useState<string[]>([]);
  useEffect(() => {
    setUserDictionary(Array.from(loadDictionary()));
  }, []);

  // Selection State
  const [selectedTone, setSelectedTone] = useState('');
  const [selectedStyle, setSelectedStyle] = useState<'none' | 'sadhu' | 'cholito'>('none');

  // Data State
  const [corrections, setCorrections] = useState<Correction[]>([]);
  const [toneSuggestions, setToneSuggestions] = useState<ToneSuggestion[]>([]);
  const [styleSuggestions, setStyleSuggestions] = useState<StyleSuggestion[]>([]);
  const [languageStyleMixing, setLanguageStyleMixing] = useState<StyleMixing | null>(null);
  const [punctuationIssues, setPunctuationIssues] = useState<PunctuationIssue[]>([]);
  const [euphonyImprovements, setEuphonyImprovements] = useState<EuphonyImprovement[]>([]);
  const [contentAnalysis, setContentAnalysis] = useState<ContentAnalysis | null>(null);
  const [stats, setStats] = useState<Stats>({ totalWords: 0, errorCount: 0, accuracy: 100 });

  // Phase 2: Modular State
  const [enabledMainModules, setEnabledMainModules] = useState<Record<CheckId, boolean>>({
    spelling: true,
    punctuation: true,
    mixing: true,
    euphony: true,
    tone: false,
    style: false,
    content: false
  });

  const enabledMainModulesRef = useRef(enabledMainModules);
  useEffect(() => {
    enabledMainModulesRef.current = enabledMainModules;
  }, [enabledMainModules]);

  const runIdRef = useRef(0);
  const [inputMeta, setInputMeta] = useState<{ wordCount: number; source: 'selection' | 'body' }>({ wordCount: 0, source: 'body' });
  const highlightTimeoutRef = useRef<any>(null);
  const isBlockingRef = useRef(false);

  const showMessage = useCallback((text: string, type: 'success' | 'error') => {
    setMessage({ text, type });
    setTimeout(() => setMessage(null), 5000);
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

  const togglePrivacyMode = useCallback(async (val: boolean) => {
    try {
      const targetStr = val ? 'true' : 'false';
      await officeStorage.setItem('privacy_mode', targetStr);

      const check = await officeStorage.getItem('privacy_mode');
      if (import.meta.env.DEV) console.log('[privacy_mode] after toggle save:', targetStr, 'readback:', check);

      if (check === targetStr) {
        setPrivacyMode(val); // only update UI if readback matches
      } else {
        throw new Error('Readback mismatch');
      }
    } catch (e) {
      if (import.meta.env.DEV) console.warn('Failed to save privacy mode setting safely', e);
      showMessage('প্রাইভেসি মোড সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।', 'error');
    }
  }, [showMessage]);

  const saveSettings = useCallback(async () => {
    const promises: Promise<void>[] = [
      officeStorage.setItem('gemini_model', selectedModel),
      officeStorage.setItem('doc_type', docType),
      officeStorage.setItem('persist_api_key', persistApiKey ? 'true' : 'false'),
      officeStorage.setItem('privacy_mode', privacyMode ? 'true' : 'false')
    ];

    if (persistApiKey) {
      promises.push(officeStorage.setItem('gemini_api_key', apiKey));
    } else {
      promises.push(officeStorage.removeItem('gemini_api_key'));
    }

    try {
      await Promise.all(promises);
      showMessage('সেটিংস সংরক্ষিত হয়েছে! ✓', 'success');
      setActiveModal('none');
    } catch (e) {
      if (e instanceof StorageFullError) {
        showMessage('স্টোরেজ সীমা পূর্ণ। কিছু পুরোনো ডেটা সরিয়ে আবার চেষ্টা করা হচ্ছে...', 'error');
      } else {
        showMessage('সেটিংস সংরক্ষণ করা যায়নি।', 'error');
      }
    }
  }, [apiKey, selectedModel, docType, persistApiKey, showMessage]);

  const clearStoredApiKey = useCallback(async () => {
    await officeStorage.removeItem('gemini_api_key');
    setApiKey('');
    setPersistApiKey(false);
    await officeStorage.setItem('persist_api_key', 'false');
    showMessage('সংরক্ষিত API Key মুছে ফেলা হয়েছে', 'success');
  }, [showMessage]);

  const refreshModels = useCallback(async () => {
    if (!apiKey) {
      showMessage('অনুগ্রহ করে প্রথমে API Key দিন', 'error');
      return;
    }

    setIsRefreshingModels(true);
    setModelsStatus('loading');
    try {
      const models = await listGeminiModels(apiKey);
      if (models && models.length > 0) {
        setSupportedModels(models);
        setModelsStatus('ready');
        await officeStorage.setItem(MODELS_CACHE_KEY, JSON.stringify({
          list: models,
          timestamp: Date.now()
        }));
        showMessage('মডেল তালিকা আপডেট করা হয়েছে ✓', 'success');
      } else {
        setModelsStatus('error');
      }
    } catch (error: any) {
      console.error(error);
      setModelsStatus('error');
      showMessage(error?.message || 'মডেল তালিকা আনা যায়নি। আগের তালিকা ব্যবহার করা হচ্ছে।', 'error');
    } finally {
      setIsRefreshingModels(false);
    }
  }, [apiKey, showMessage]);

  const refreshModelsSilent = useCallback(async (keyToUse: string) => {
    if (!keyToUse) return;
    setModelsStatus('loading');
    try {
      const models = await listGeminiModels(keyToUse);
      if (models && models.length > 0) {
        setSupportedModels(models);
        setModelsStatus('ready');
        await officeStorage.setItem(MODELS_CACHE_KEY, JSON.stringify({
          list: models,
          timestamp: Date.now()
        }));
      } else {
        setModelsStatus('error');
      }
    } catch (error: any) {
      if (import.meta.env.DEV) console.warn('Silent model refresh failed:', error);
      setModelsStatus('error');
    }
  }, []);

  const resetToDefaultModel = useCallback(() => {
    setSelectedModel('gemini-2.5-flash');
  }, []);

  const toggleSection = useCallback((key: SectionKey) => {
    setCollapsedSections(prev => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const stopRun = useCallback(() => {
    runIdRef.current++;
    setIsLoading(false);
    setLoadingText('');
  }, []);

  const getCostInfo = useCallback((wordCount: number, isBody: boolean) => {
    const active = getActiveModules(plan).filter(m => enabledMainModules[m.id as CheckId] && (plan !== 'free' || !m.proOnly));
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
  }, [enabledMainModules]);

  const presetFast = useCallback(() => {
    userHasModifiedModules.current = true;
    setEnabledMainModules({
      spelling: true,
      punctuation: true,
      mixing: false,
      euphony: false,
      tone: false,
      style: false,
      content: false
    });
  }, []);

  const presetDetailed = useCallback(() => {
    userHasModifiedModules.current = true;
    setEnabledMainModules({
      spelling: true,
      punctuation: true,
      mixing: true,
      euphony: true,
      tone: false,
      style: false,
      content: false
    });
  }, []);

  const userHasModifiedModules = useRef(false);
  const setEnabledMainModulesWithFlag = useCallback((val: Record<CheckId, boolean>) => {
    userHasModifiedModules.current = true;
    setEnabledMainModules(val);
  }, []);

  // Suggestion hover: focus highlight (yellow + select)
  const handleHighlight = useCallback((text: string, color: string, position?: number) => {
    if (highlightTimeoutRef.current) clearTimeout(highlightTimeoutRef.current);
    highlightTimeoutRef.current = setTimeout(() => {
      focusInWord(text, color, position);
    }, 150);
  }, []);

  const handleReplace = useCallback(async (oldText: string, newText: string, position?: number) => {
    const result = await replaceInWord(oldText, newText, position);
    if (result.success) {
      const target = normalize(oldText.trim());
      const isNotMatch = (textToCheck: string) => normalize(textToCheck) !== target;

      setCorrections(prev => prev.filter(c => isNotMatch(c.wrong)));
      setToneSuggestions(prev => prev.filter(t => isNotMatch(t.current)));
      setStyleSuggestions(prev => prev.filter(s => isNotMatch(s.current)));
      setEuphonyImprovements(prev => prev.filter(e => isNotMatch(e.current)));
      setPunctuationIssues(prev => prev.filter(p => isNotMatch(p.currentSentence)));

      setLanguageStyleMixing(prev => {
        if (!prev || !(prev as any).corrections) return prev;
        const filtered = (prev as any).corrections.filter((c: any) => isNotMatch(c.current));
        return filtered.length > 0 ? ({ ...(prev as any), corrections: filtered } as StyleMixing) : null;
      });

      showMessage('সংশোধিত হয়েছে ✓', 'success');
    } else {
      showMessage(result.message || 'শব্দটি ডকুমেন্টে খুঁজে পাওয়া যায়নি।', 'error');
    }
  }, [showMessage]);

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

  // -------- Main Check fetch (obsolete in Phase 2) --------
  /* fetchMainResult removed as redundant */

  // -------- Main Check (Normal) - Modular Execution Strategy --------
  const performMainCheck = async (text: string): Promise<MainCheckResult | null> => {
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

      // Fetch from Gemini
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

    // 4. Backwards-compatibility Adapter Mapping (Preserves React UI)
    const spellItems = allSuggestions.filter(s => s.moduleId === 'spelling');
    const punctItems = allSuggestions.filter(s => s.moduleId === 'punctuation');
    const euphItems = allSuggestions.filter(s => s.moduleId === 'euphony');
    const mixItems = allSuggestions.filter(s => s.moduleId === 'mixing');

    const spelling: Correction[] = spellItems
      .filter(s => !isInDictionary(s.targetText))
      .map(s => s.meta.original as Correction);

    const punctuation: PunctuationIssue[] = punctItems.map(s => s.meta.original as PunctuationIssue);

    const euphony: EuphonyImprovement[] = euphItems.map(s => s.meta.original as EuphonyImprovement);

    let mixing: StyleMixing | null = null;
    let mixingCorrections: MixingCorrection[] = [];

    if (mixItems.length > 0) {
      const firstMeta = mixItems[0].meta;
      mixingCorrections = mixItems.map(s => s.meta.original as MixingCorrection);
      mixing = {
        detected: firstMeta.globalDetected || true,
        recommendedStyle: firstMeta.globalRecommendedStyle || '',
        reason: firstMeta.globalReason || '',
        corrections: mixingCorrections
      } as any;
    }

    setCorrections(spelling);
    setPunctuationIssues(punctuation);
    setEuphonyImprovements(euphony);
    setLanguageStyleMixing(mixing);

    const words = countWords(text);
    const errorCount = spelling.length + punctuation.length + euphony.length + mixingCorrections.length;
    setStats({
      totalWords: words,
      errorCount,
      accuracy: words > 0 ? Math.max(0, Math.min(100, Math.round(((words - errorCount) / words) * 100))) : 100
    });

    return { spelling, punctuation, euphony, mixingCorrections };
  };

  // -------- Main Check (Chunked, big document only) - Modular Execution Strategy --------
  const performMainCheckChunked = async (fullText: string): Promise<MainCheckResult | null> => {
    const chunks = splitIntoWordChunks(fullText, CHUNK_WORDS);
    if (chunks.length === 0) return null;

    const currentRunId = runIdRef.current;
    const activeModules = getActiveModules(plan).filter(m => enabledMainModulesRef.current[m.id as CheckId]);

    const allSpelling: Correction[] = [];
    const allPunct: PunctuationIssue[] = [];
    const allEuphony: EuphonyImprovement[] = [];
    let allMixItems: SuggestionItem[] = [];

    for (let cidx = 0; cidx < chunks.length; cidx++) {
      if (runIdRef.current !== currentRunId) return null;
      const { chunkText, offsetWords } = chunks[cidx];

      for (let midx = 0; midx < activeModules.length; midx++) {
        if (runIdRef.current !== currentRunId) return null;
        const mod = activeModules[midx];

        setLoadingText(`বিশ্লেষণ করা হচ্ছে... Chunk ${cidx + 1}/${chunks.length}, (${midx + 1}/${activeModules.length}) ${mod.labelBn}`);

        const cacheKey = getCacheKey(chunkText, {
          moduleId: mod.id,
          docType,
          model: selectedModel,
          promptVersion: mod.promptVersion
        });

        let chunkModSuggestions: SuggestionItem[] = [];
        const cached = getCachedData(cacheKey);

        if (cached) {
          chunkModSuggestions = cached;
        } else {
          const prompt = mod.buildPrompt(chunkText, { docType });
          const rawResult = await callGeminiJson(prompt, apiKey, selectedModel, {
            temperature: 0.1,
            maxOutputTokens: 8192
          });

          if (rawResult && runIdRef.current === currentRunId) {
            chunkModSuggestions = mod.parseResult(rawResult);
            setCachedData(cacheKey, chunkModSuggestions);
          }
        }

        // Apply offsets to SuggestionItems and map to legacy batches
        const offsetChunkSuggestions = chunkModSuggestions.map(s => ({
          ...s,
          position: (s.position || 0) + offsetWords,
          apply: s.apply ? { ...s.apply, position: (s.apply.position || 0) + offsetWords } : s.apply,
          meta: {
            ...s.meta,
            original: {
              ...s.meta.original,
              position: (s.meta.original.position || 0) + offsetWords
            }
          }
        }));

        if (mod.id === 'spelling') {
          const mapped = offsetChunkSuggestions
            .filter(s => !isInDictionary(s.targetText))
            .map(s => s.meta.original as Correction);
          allSpelling.push(...mapped);
        } else if (mod.id === 'punctuation') {
          const mapped = offsetChunkSuggestions.map(s => s.meta.original as PunctuationIssue);
          allPunct.push(...mapped);
        } else if (mod.id === 'euphony') {
          const mapped = offsetChunkSuggestions.map(s => s.meta.original as EuphonyImprovement);
          allEuphony.push(...mapped);
        } else if (mod.id === 'mixing') {
          allMixItems.push(...offsetChunkSuggestions);
        }
      }
    }

    if (runIdRef.current !== currentRunId) return null;

    let mixing: StyleMixing | null = null;
    let mixingCorrections: MixingCorrection[] = [];

    if (allMixItems.length > 0) {
      const firstMeta = allMixItems[0].meta;
      mixingCorrections = allMixItems.map(s => s.meta.original as MixingCorrection);
      mixing = {
        detected: firstMeta.globalDetected || true,
        recommendedStyle: firstMeta.globalRecommendedStyle || '',
        reason: firstMeta.globalReason || '',
        corrections: mixingCorrections
      } as any;
    }

    setCorrections(allSpelling);
    setPunctuationIssues(allPunct);
    setEuphonyImprovements(allEuphony);
    setLanguageStyleMixing(mixing);

    const words = countWords(fullText);
    const errorCount = allSpelling.length + allPunct.length + allEuphony.length + mixingCorrections.length;

    setStats({
      totalWords: words,
      errorCount,
      accuracy: words > 0 ? Math.max(0, Math.min(100, Math.round(((words - errorCount) / words) * 100))) : 100
    });

    return { spelling: allSpelling, punctuation: allPunct, euphony: allEuphony, mixingCorrections };
  };

  const performToneCheck = async (text: string) => {
    if (plan !== 'pro') return [];
    if (!selectedTone) return [];
    const cacheKey = getCacheKey(text, {
      moduleId: 'tone',
      docType,
      tone: selectedTone,
      model: selectedModel,
      promptVersion: PROMPT_VERSION
    });
    const cached = getCachedData(cacheKey);

    let result: any = cached;
    if (!result) {
      const prompt = buildTonePrompt(text, selectedTone);
      result = await callGeminiJson(prompt, apiKey, selectedModel, { temperature: 0.2, maxOutputTokens: 8192 });
      if (result && result.toneConversions?.length > 0) setCachedData(cacheKey, result);
    }

    if (!result) return [];
    const tones = (result.toneConversions || []).map((t: any) => ({ ...t, position: t.position ?? 0 }));
    setToneSuggestions(tones);
    return tones;
  };

  const performStyleCheck = async (text: string) => {
    if (plan !== 'pro') return [];
    if (selectedStyle === 'none') return [];
    const cacheKey = getCacheKey(text, {
      moduleId: 'style',
      docType,
      style: selectedStyle,
      model: selectedModel,
      promptVersion: PROMPT_VERSION
    });
    const cached = getCachedData(cacheKey);

    let result: any = cached;
    if (!result) {
      const prompt = buildStylePrompt(text, selectedStyle);
      result = await callGeminiJson(prompt, apiKey, selectedModel, { temperature: 0.2, maxOutputTokens: 8192 });
      if (result && result.styleConversions?.length > 0) setCachedData(cacheKey, result);
    }

    if (!result) return [];
    const styles = (result.styleConversions || []).map((s: any) => ({ ...s, position: s.position ?? 0 }));
    setStyleSuggestions(styles);
    return styles;
  };

  const analyzeContentLogic = async (text: string) => {
    if (plan !== 'pro') return;
    const cacheKey = getCacheKey(text, {
      moduleId: 'content',
      docType,
      model: selectedModel,
      promptVersion: PROMPT_VERSION
    });
    const cached = getCachedData(cacheKey);

    let result: any = cached;
    if (!result) {
      const cfg = DOC_TYPE_CONFIG[docType];
      const prompt = `
Role: ${cfg.roleInstruction}
Task: Analyze the content structure briefly.

INPUT: """${text}"""

OUTPUT JSON:
{
  "contentType": "Type in Bangla (1-2 words)",
  "description": "Short description in Bangla",
  "missingElements": ["Missing element 1 in Bangla", "Missing element 2 in Bangla"],
  "suggestions": ["Suggestion 1 in Bangla"]
}
`;
      result = await callGeminiJson(prompt, apiKey, selectedModel, { temperature: 0.4, maxOutputTokens: 8192 });
      if (result) setCachedData(cacheKey, result);
    }

    if (result) setContentAnalysis(result);
  };

  const checkSpelling = useCallback(async () => {
    if (isBlockingRef.current) return;

    if (!apiKey) {
      showMessage('অনুগ্রহ করে প্রথমে API Key দিন', 'error');
      setActiveModal('settings');
      return;
    }

    const { text, source } = await getTextFromWordWithSource();
    if (!text || text.trim().length === 0) {
      showMessage('টেক্সট নির্বাচন করুন বা কার্সার রাখুন', 'error');
      return;
    }

    const wordCount = countWords(text);
    const isBody = source === 'body';
    const useChunkMode = isBody && wordCount > LARGE_TEXT_THRESHOLD_WORDS;

    // Track input meta for CheckPanel UI
    setInputMeta({ wordCount, source });

    // Phase 2: Apply defaults if user hasn't touched them
    if (!userHasModifiedModules.current) {
      const targetModules = useChunkMode
        ? { spelling: true, punctuation: true, mixing: false, euphony: false, tone: false, style: false, content: false }
        : { spelling: true, punctuation: true, mixing: true, euphony: true, tone: false, style: false, content: false };

      setEnabledMainModules(targetModules);
      enabledMainModulesRef.current = targetModules; // Ensure immediate async visibility
    }

    setIsLoading(true);
    runIdRef.current++; // Increment runId to cancel any previous runs
    isBlockingRef.current = true;
    setLoadingText('বিশ্লেষণ করা হচ্ছে...');

    // reset ALL suggeston arrays at start to avoid stale results
    setCorrections([]);
    setToneSuggestions([]);
    setStyleSuggestions([]);
    setLanguageStyleMixing(null);
    setPunctuationIssues([]);
    setEuphonyImprovements([]);
    setContentAnalysis(null);
    setStats({ totalWords: 0, errorCount: 0, accuracy: 100 });
    await clearHighlights();

    try {
      if (useChunkMode) {
        // Large doc mode: main only
        if (selectedTone || selectedStyle !== 'none') {
          showMessage(
            'বড় লেখার ক্ষেত্রে দ্রুত চেক মোড চালু হয়েছে। টোন/ভাষারীতি পরিবর্তনের জন্য অংশবিশেষ (≤400 শব্দ) সিলেক্ট করে আবার পরীক্ষা করুন।',
            'success'
          );
        }

        const mainResult = await performMainCheckChunked(text);

        setLoadingText('হাইলাইট করা হচ্ছে...');
        const highlightItems: Array<{ text: string; color: string; position?: number }> = [];

        (mainResult?.spelling || []).forEach((i: Correction) =>
          highlightItems.push({ text: i.wrong, color: '#fee2e2', position: i.position })
        );
        (mainResult?.mixingCorrections || []).forEach((i: MixingCorrection) =>
          highlightItems.push({ text: i.current, color: '#ddd6fe', position: i.position })
        );
        (mainResult?.punctuation || []).forEach((i: PunctuationIssue) =>
          highlightItems.push({ text: i.currentSentence, color: '#fed7aa', position: i.position })
        );
        (mainResult?.euphony || []).forEach((i: EuphonyImprovement) =>
          highlightItems.push({ text: i.current, color: '#fce7f3', position: i.position })
        );

        if (highlightItems.length > 0) {
          const total = highlightItems.length;
          const toHighlight = highlightItems.slice(0, MAX_HIGHLIGHTS);
          await highlightMultipleInWord(toHighlight);

          if (total > MAX_HIGHLIGHTS) {
            showMessage(
              `অনেক সাজেশন (${total}) পাওয়া গেছে। দ্রুততার জন্য প্রথম ${MAX_HIGHLIGHTS}টি হাইলাইট করা হয়েছে। বাকিগুলো কার্ডে ক্লিক করলে দেখাবে।`,
              'success'
            );
          }
        }

        // Skip tone/style/content intentionally
        return;
      }

      // Normal mode: main + optional tone/style + content
      const runProFeatures = plan === 'pro';
      const tasks = Promise.all([
        performMainCheck(text),
        runProFeatures ? new Promise(resolve => setTimeout(resolve, 200)).then(() => performToneCheck(text)) : Promise.resolve([]),
        runProFeatures ? new Promise(resolve => setTimeout(resolve, 400)).then(() => performStyleCheck(text)) : Promise.resolve([]),
        runProFeatures ? new Promise(resolve => setTimeout(resolve, 600)).then(() => analyzeContentLogic(text)) : Promise.resolve(null)
      ]);

      const [mainResult, toneResult, styleResult] = await tasks;

      setLoadingText('হাইলাইট করা হচ্ছে...');
      const highlightItems: Array<{ text: string; color: string; position?: number }> = [];

      // Main categories
      (mainResult?.spelling || []).forEach((i: Correction) =>
        highlightItems.push({ text: i.wrong, color: '#fee2e2', position: i.position })
      );
      (mainResult?.mixingCorrections || []).forEach((i: MixingCorrection) =>
        highlightItems.push({ text: i.current, color: '#ddd6fe', position: i.position })
      );
      (mainResult?.punctuation || []).forEach((i: PunctuationIssue) =>
        highlightItems.push({ text: i.currentSentence, color: '#fed7aa', position: i.position })
      );
      (mainResult?.euphony || []).forEach((i: EuphonyImprovement) =>
        highlightItems.push({ text: i.current, color: '#fce7f3', position: i.position })
      );

      // Tone + Style
      (toneResult || []).forEach((i: ToneSuggestion) =>
        highlightItems.push({ text: i.current, color: '#fef3c7', position: i.position })
      );
      (styleResult || []).forEach((i: StyleSuggestion) =>
        highlightItems.push({ text: i.current, color: '#ccfbf1', position: i.position })
      );

      if (highlightItems.length > 0) {
        const total = highlightItems.length;
        const toHighlight = highlightItems.slice(0, MAX_HIGHLIGHTS);
        await highlightMultipleInWord(toHighlight);

        if (total > MAX_HIGHLIGHTS) {
          showMessage(
            `অনেক সাজেশন (${total}) পাওয়া গেছে। দ্রুততার জন্য প্রথম ${MAX_HIGHLIGHTS}টি হাইলাইট করা হয়েছে। বাকিগুলো কার্ডে ক্লিক করলে দেখাবে।`,
            'success'
          );
        }
      }
    } catch (error: any) {
      console.error(error);
      showMessage(error?.message || 'ত্রুটি হয়েছে।', 'error');
    } finally {
      setIsLoading(false);
      setLoadingText('');
      isBlockingRef.current = false;
    }
  }, [
    apiKey,
    selectedModel,
    docType,
    selectedTone,
    selectedStyle,
    showMessage,
    enabledMainModules,
    presetFast,
    presetDetailed
  ]);

  const shouldShowSection = (key: SectionKey) => {
    if (viewFilter === 'all') return true;
    if (viewFilter === 'spelling') return key === 'spelling';
    if (viewFilter === 'punctuation') return key === 'punctuation';
    return true;
  };

  return {
    // State
    apiKey,
    setApiKey,
    selectedModel,
    setSelectedModel,
    docType,
    setDocType,
    isLoading,
    loadingText,
    message,
    activeModal,
    setActiveModal,
    viewFilter,
    setViewFilter,
    collapsedSections,
    selectedTone,
    setSelectedTone,
    selectedStyle,
    setSelectedStyle,
    persistApiKey,
    setPersistApiKey,
    privacyMode,
    togglePrivacyMode,
    modelsStatus,
    supportedModels,
    isRefreshingModels,
    // Data State
    corrections,
    toneSuggestions,
    styleSuggestions,
    languageStyleMixing,
    punctuationIssues,
    euphonyImprovements,
    contentAnalysis,
    stats,
    userDictionary,

    // Phase 2 State
    enabledMainModules,
    setEnabledMainModules: setEnabledMainModulesWithFlag,
    stopRun,
    getCostInfo,
    presetFast,
    presetDetailed,
    inputMeta,
    showAdvancedModels,
    setShowAdvancedModels,
    modelSearchFilter,
    setModelSearchFilter,
    isModelUnavailable: modelsStatus === 'ready' && !supportedModels.some(m => m.id === selectedModel),
    RECOMMENDED_MODELS,

    // Actions
    saveSettings,
    clearStoredApiKey,
    refreshModels,
    resetToDefaultModel,
    toggleSection,
    handleHighlight,
    handleReplace,
    dismissSuggestion,
    checkSpelling,
    shouldShowSection,
    handleAddToDictionary,
    handleRemoveFromDictionary,

    // Helpers
    getToneName,
    getDocTypeLabel,
    TONE_OPTIONS,
    STYLE_OPTIONS,
    DOC_TYPE_CONFIG
  };
};