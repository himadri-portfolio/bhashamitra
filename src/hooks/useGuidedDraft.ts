// src/hooks/useGuidedDraft.ts
import { useState, useCallback, useRef, useMemo, useEffect } from 'react';
import { loadAllTemplates, Question, DraftTemplate } from '@/features/guidedDraft/templates';
import { generateGuidedDraftPreview, DraftResult } from '@/features/guidedDraft/service';
import { GuidedDraftOptions } from '@/features/guidedDraft/buildPrompt';
import { insertHtmlAtCursor, insertHtmlBelowSelection } from '@/utils/word';
import { renderBlocksToHtml, renderBlocksToPlainText } from '@/features/guidedDraft/renderHtml';
import { Message } from '@/types';
import { loadProfile } from '@/features/guidedDraft/profile/storage';
import { saveDraftToHistory, DraftHistoryItem } from '@/features/guidedDraft/draftHistory/storage';

export type GuidedDraftPhase = 'picker' | 'wizard' | 'preview';

export const useGuidedDraft = (apiKey: string, selectedModel: string, privacyMode: boolean) => {
  const [phase, setPhase] = useState<GuidedDraftPhase>('picker');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, any>>({});

  const [templates, setTemplates] = useState<DraftTemplate[]>([]);
  const [templatesLoadError, setTemplatesLoadError] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const isPrivacyModeOn = privacyMode; // alias for UI consistency

  const [isLoading, setIsLoading] = useState(false);
  const [progressText, setProgressText] = useState('');
  const [message, setMessage] = useState<Message | null>(null);
  const [draftResult, setDraftResult] = useState<DraftResult | null>(null);

  const runIdRef = useRef(0);
  const messageTimeoutRef = useRef<any>(null);

  const refreshTemplates = useCallback(async () => {
    try {
      const all = await loadAllTemplates();
      setTemplates(all);
      setTemplatesLoadError(false);
    } catch (e) {
      // templates লোডে সমস্যা হলে UI যেন ভেঙে না যায়
      console.error('Failed to load templates:', e);
      setTemplates([]);
      setTemplatesLoadError(true);
    }
  }, []);

  useEffect(() => {
    refreshTemplates();
  }, [refreshTemplates]);

  // Cleanup message timeout on unmount
  useEffect(() => {
    return () => {
      if (messageTimeoutRef.current) clearTimeout(messageTimeoutRef.current);
    };
  }, []);

  const showMessage = useCallback((text: string, type: 'success' | 'error' | 'info' = 'info') => {
    if (messageTimeoutRef.current) clearTimeout(messageTimeoutRef.current);
    setMessage({ text, type });
    messageTimeoutRef.current = setTimeout(() => setMessage(null), 4000);
  }, []);

  const selectedTemplate = useMemo(() => {
    return templates.find((t) => t.id === selectedTemplateId) || null;
  }, [selectedTemplateId, templates]);

  // -------------------------
  // Picker: filters + categories
  // -------------------------
  const filteredTemplates = useMemo(() => {
    const q = (searchQuery || '').toLowerCase().trim();

    return templates.filter((t) => {
      const title = (t.titleBn ?? '').toLowerCase();
      const desc = (t.descriptionBn ?? '').toLowerCase();

      const matchSearch = q.length === 0 || title.includes(q) || desc.includes(q);
      const matchCat = selectedCategory === 'all' || t.categoryBn === selectedCategory;

      return matchSearch && matchCat;
    });
  }, [searchQuery, selectedCategory, templates]);

  // Keep categories in stable order based on templates' current order
  const categories = useMemo(() => {
    const seen = new Set<string>();
    const ordered: string[] = [];

    for (const t of templates) {
      const cat = t.categoryBn;
      if (cat && !seen.has(cat)) {
        seen.add(cat);
        ordered.push(cat);
      }
    }

    return ['all', ...ordered];
  }, [templates]);

  // -------------------------
  // Wizard: questions + showIf
  // -------------------------
  const questions: Question[] = useMemo(() => selectedTemplate?.questions || [], [selectedTemplate]);

  const visibleQuestions: Question[] = useMemo(() => {
    const visible: Question[] = [];

    for (const q of questions) {
      if (!q.showIf) {
        visible.push(q);
        continue;
      }

      const dependentValue = answers[q.showIf.key];
      if (dependentValue === q.showIf.equals) {
        visible.push(q);
      }
    }

    return visible;
  }, [questions, answers]);

  // Clear answers for hidden questions (prevents stale answers)
  useEffect(() => {
    if (!selectedTemplate) return;

    const visibleKeys = new Set(visibleQuestions.map((q) => q.key));
    const allKeys = new Set(questions.map((q) => q.key));

    // keys that are part of this template but currently hidden
    const hiddenKeys: string[] = [];
    for (const k of allKeys) {
      if (!visibleKeys.has(k) && answers[k] !== undefined) hiddenKeys.push(k);
    }

    if (hiddenKeys.length === 0) return;

    setAnswers((prev) => {
      const next = { ...prev };
      hiddenKeys.forEach((k) => {
        delete next[k];
      });
      return next;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTemplateId, visibleQuestions]);

  // If visibleQuestions length changes, keep index in range
  useEffect(() => {
    if (phase !== 'wizard') return;
    if (visibleQuestions.length === 0) return;

    if (currentQuestionIndex > visibleQuestions.length - 1) {
      setCurrentQuestionIndex(visibleQuestions.length - 1);
    }
  }, [phase, visibleQuestions.length, currentQuestionIndex]);

  const currentQuestion = visibleQuestions[currentQuestionIndex];
  const isLastStep = visibleQuestions.length > 0 && currentQuestionIndex === visibleQuestions.length - 1;

  const handleAnswerChange = useCallback((key: string, value: any) => {
    setAnswers((prev) => ({ ...prev, [key]: value }));
  }, []);

  const nextStep = useCallback(() => {
    if (currentQuestionIndex < visibleQuestions.length - 1) {
      setCurrentQuestionIndex((prev) => prev + 1);
    }
  }, [currentQuestionIndex, visibleQuestions.length]);

  const prevStep = useCallback(() => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex((prev) => prev - 1);
    }
  }, [currentQuestionIndex]);

  const selectTemplate = useCallback(async (id: string) => {
    setSelectedTemplateId(id);

    try {
      if (privacyMode) {
        // Strict bypass
        setAnswers({});
        setCurrentQuestionIndex(0);
        setDraftResult(null);
        setPhase('wizard');
        return; // Early return ensures no prefill logic runs
      }

      const profile: any = await loadProfile();

      // Prefill logic
      const prefilled: Record<string, any> = {};
      if (profile?.senderName) prefilled.senderName = profile.senderName;
      if (profile?.senderDesignation) prefilled.senderDesignation = profile.senderDesignation;
      if (profile?.senderDept) prefilled.senderDept = profile.senderDept;
      if (profile?.senderOrg) prefilled.senderOrg = profile.senderOrg;
      if (profile?.senderContact) prefilled.senderContact = profile.senderContact;

      // Fallbacks for specific templates (student)
      if (profile?.senderName && !prefilled.studentName) prefilled.studentName = profile.senderName;
      if (profile?.senderDept && !prefilled.studentClass) prefilled.studentClass = profile.senderDept;

      setAnswers(prefilled);
      setCurrentQuestionIndex(0);
      setDraftResult(null);
      setPhase('wizard');
    } catch (e) {
      if (import.meta.env.DEV) console.warn('Profile load failed:', e);
      setAnswers({});
      setCurrentQuestionIndex(0);
      setDraftResult(null);
      setPhase('wizard');
    }
  }, [privacyMode]);

  const reset = useCallback(() => {
    setPhase('picker');
    setSelectedTemplateId(null);
    setCurrentQuestionIndex(0);
    setAnswers({});
    setDraftResult(null);
    setIsLoading(false);
    setProgressText('');
  }, []);

  const stopRun = useCallback(() => {
    runIdRef.current++;
    setIsLoading(false);
    setProgressText('');
    showMessage('ড্রাফট তৈরি থামিয়ে দেওয়া হয়েছে।', 'info');
  }, [showMessage]);

  const generatePreview = useCallback(async () => {
    if (!selectedTemplate) return;

    const currentRunId = ++runIdRef.current;
    setIsLoading(true);
    setProgressText('ড্রাফট তৈরি করা হচ্ছে...');
    setMessage(null);

    try {
      const options: GuidedDraftOptions = {
        docType: selectedTemplate.defaultDocType ?? 'official',
        tone: selectedTemplate.defaultTone ?? 'formal',
        style: selectedTemplate.defaultStyle ?? 'none',
        intensity: 'medium',
      };

      const result = await generateGuidedDraftPreview(
        selectedTemplate,
        answers,
        options,
        apiKey,
        selectedModel
      );

      if (currentRunId !== runIdRef.current) return;

      // Post-process placeholders
      const processedResult = processDraftResult(result, answers);

      setDraftResult(processedResult);
      setPhase('preview');
      showMessage('ড্রাফট তৈরি হয়েছে ✓', 'success');

      // Save to Draft History
      try {
        const historyItem: DraftHistoryItem = {
          id: `draft_${Date.now()}`,
          createdAt: new Date().toISOString(),
          templateId: selectedTemplate.id,
          templateTitleBn: selectedTemplate.titleBn,
          categoryBn: selectedTemplate.categoryBn || 'সাধারণ',
          model: selectedModel,
          result: {
            blocks: processedResult.blocks,
            placeholdersBn: processedResult.placeholdersBn,
            shortSummaryBn: processedResult.shortSummaryBn
          }
        };
        await saveDraftToHistory(historyItem);
      } catch (err: any) {
        showMessage(err?.message || 'ড্রাফট ইতিহাস সংরক্ষণ করা যায়নি।', 'error');
      }

    } catch (err: any) {
      console.error('Guided draft error:', err);
      showMessage(err?.message || 'ত্রুটি হয়েছে।', 'error');
    } finally {
      if (currentRunId === runIdRef.current) {
        setIsLoading(false);
        setProgressText('');
      }
    }
  }, [selectedTemplate, answers, apiKey, selectedModel, showMessage]);

  const applyInsertAtCursor = useCallback(async () => {
    if (!draftResult) return;

    const html = renderBlocksToHtml(draftResult.blocks);
    const res = await insertHtmlAtCursor(html);

    if (res.success) {
      showMessage('কার্সারে যুক্ত করা হয়েছে ✓', 'success');
    } else {
      showMessage(res.message || 'লেখা যুক্ত করা যায়নি।', 'error');
    }
  }, [draftResult, showMessage]);

  const applyInsertBelow = useCallback(async () => {
    if (!draftResult) return;

    const html = renderBlocksToHtml(draftResult.blocks);
    const res = await insertHtmlBelowSelection(html);

    if (res.success) {
      showMessage('নিচে যুক্ত করা হয়েছে ✓', 'success');
    } else {
      showMessage(res.message || 'লেখা যুক্ত করা যায়নি।', 'error');
    }
  }, [draftResult, showMessage]);

  const copyToClipboard = useCallback(async () => {
    if (!draftResult) return;

    try {
      const plainText = renderBlocksToPlainText(draftResult.blocks);
      await navigator.clipboard.writeText(plainText);
      showMessage('কপি করা হয়েছে ✓', 'success');
    } catch (err) {
      showMessage('কপি করা যায়নি।', 'error');
    }
  }, [draftResult, showMessage]);

  const loadDraftFromHistory = useCallback((item: DraftHistoryItem) => {
    // Select the template if available (useful for potential restarts, though reset clears it)
    setSelectedTemplateId(item.templateId);

    // We don't have answers in history, just blocks
    setAnswers({});

    setDraftResult({
      blocks: item.result.blocks,
      placeholdersBn: item.result.placeholdersBn,
      shortSummaryBn: item.result.shortSummaryBn
    });

    setPhase('preview');
  }, []);

  return {
    phase,
    setPhase,
    selectedTemplate,
    visibleQuestions,
    currentQuestionIndex,
    currentQuestion,
    answers,
    handleAnswerChange,
    nextStep,
    prevStep,
    isLastStep,
    isPrivacyModeOn,

    // Picker
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
    filteredTemplates,
    categories,
    selectTemplate,

    // Preview
    isLoading,
    progressText,
    message,
    draftResult,
    generatePreview,
    reset,
    stopRun,

    // Word Actions
    applyInsertAtCursor,
    applyInsertBelow,
    copyToClipboard,
    refreshTemplates,
    templatesLoadError,
    loadDraftFromHistory,
    showMessage,
  };
};

/**
 * Replace placeholders mapping to known answer keys.
 * AI sometimes misses these or keeps them even if info is provided.
 */
function processDraftResult(result: DraftResult, answers: Record<string, any>): DraftResult {
  const freshBlocks = JSON.parse(JSON.stringify(result.blocks)); // deep clone

  const placeholderMap: Record<string, string> = {
    '[আপনার নাম]': answers.senderName || answers.studentName || '',
    '[আপনার পদবি]': answers.senderDesignation || '',
    '[আপনার বিভাগ]': answers.senderDept || answers.studentClass || '',
    '[বিভাগ]': answers.senderDept || answers.studentClass || '',
    '[প্রতিষ্ঠানের নাম]': answers.senderOrg || '',
    '[প্রাপকের নাম/পদবি]': answers.recipient || answers.emailTo || '',
    '[প্রাপক]': answers.recipient || answers.emailTo || '',
    '[বিষয় দিন]': answers.subject || answers.emailSubject || '',
    '[তারিখ দিন]': answers.leaveStartDate || answers.noticeDate || answers.eventDate || '',
  };

  const replaceInText = (text: string) => {
    let t = text || '';
    Object.keys(placeholderMap).forEach((placeholder) => {
      const value = placeholderMap[placeholder];
      if (value && t.includes(placeholder)) {
        t = t.split(placeholder).join(String(value));
      }
    });
    return t;
  };

  freshBlocks.forEach((block: any) => {
    if (!block) return;

    switch (block.type) {
      case 'title':
      case 'heading':
      case 'paragraph':
      case 'closing':
        block.text = replaceInText(block.text);
        break;
      case 'meta':
        block.value = replaceInText(block.value);
        break;
      case 'bulletList':
        if (Array.isArray(block.items)) {
          block.items = block.items.map((it: string) => replaceInText(it));
        }
        break;
      case 'signature':
        if (Array.isArray(block.lines)) {
          block.lines = block.lines.map((l: string) => replaceInText(l));
        }
        break;
    }
  });

  // Clean up placeholdersBn list
  const remainingPlaceholders = (result.placeholdersBn || []).filter((p) => {
    const val = placeholderMap[p];
    if (val) return false; // used/filled
    return true;
  });

  return {
    ...result,
    blocks: freshBlocks,
    placeholdersBn: remainingPlaceholders,
  };
}