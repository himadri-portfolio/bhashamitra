import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getSelectionText,
  insertHtmlAtCursor,
  insertHtmlBelowSelection,
} from '@/utils/word';
import { officeStorage } from '@/utils/officeStorage';
import { ChatMessage, PinnedContext } from '@/features/aiChat/types';
import {
  LONG_CHAT_SUGGESTION_TURNS,
  MAX_PINNED_DOC_CHARS,
  sendChatTurn,
} from '@/features/aiChat/chatService';
import {
  renderChatMarkdownToWordHtml,
  stripMarkdownToPlainText,
} from '@/features/aiChat/wordMarkdownHtml';

export interface UseAiChatParams {
  apiKey: string;
  selectedModel: string;
  isPro: boolean;
  onRequirePro: () => void;
  onRequireApiKey: () => void;
  onShowMessage: (text: string, type: 'success' | 'error') => void;
}

const CHAT_STORAGE_KEY = 'bm_ai_chat_session';
const MAX_STORED_MESSAGES = 30;

export function useAiChat({
  apiKey,
  selectedModel,
  isPro,
  onRequirePro,
  onRequireApiKey,
  onShowMessage,
}: UseAiChatParams) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [autoWriteToWord, setAutoWriteToWord] = useState(false);
  const [includeSelection, setIncludeSelection] = useState(false);
  const [attachedSelectionText, setAttachedSelectionText] = useState('');
  const [pinnedGoal, setPinnedGoal] = useState('');
  const [rollingSummary, setRollingSummary] = useState('');
  const [summarizedUpTo, setSummarizedUpTo] = useState(0);

  const abortRef = useRef<AbortController | null>(null);
  const hydratedRef = useRef(false);

  // Restore last AI chat session from officeStorage on mount
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const raw = await officeStorage.getItem(CHAT_STORAGE_KEY);
        if (cancelled || !raw) {
          hydratedRef.current = true;
          return;
        }
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.messages)) {
          setMessages(parsed.messages);
          if (typeof parsed.pinnedGoal === 'string') setPinnedGoal(parsed.pinnedGoal);
          if (typeof parsed.rollingSummary === 'string') setRollingSummary(parsed.rollingSummary);
          if (typeof parsed.summarizedUpTo === 'number') setSummarizedUpTo(parsed.summarizedUpTo);
          if (typeof parsed.autoWriteToWord === 'boolean') setAutoWriteToWord(parsed.autoWriteToWord);
        }
      } catch {
        // Ignore corrupted cache
      } finally {
        hydratedRef.current = true;
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Persist AI chat session automatically
  useEffect(() => {
    if (!hydratedRef.current) return;
    if (messages.length === 0) {
      officeStorage.removeItem(CHAT_STORAGE_KEY).catch(() => {});
      return;
    }
    const payload = {
      messages: messages.slice(-MAX_STORED_MESSAGES),
      pinnedGoal,
      rollingSummary,
      summarizedUpTo,
      autoWriteToWord,
      updatedAt: Date.now(),
    };
    officeStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(payload)).catch(() => {});
  }, [messages, pinnedGoal, rollingSummary, summarizedUpTo, autoWriteToWord]);

  const attachWordSelection = useCallback(async (): Promise<string> => {
    try {
      const sel = await getSelectionText();
      const trimmed = (sel || '').trim().slice(0, MAX_PINNED_DOC_CHARS);
      if (!trimmed) {
        onShowMessage('Word ডকুমেন্টে আগে কিছু টেক্সট সিলেক্ট করুন।', 'error');
        setIncludeSelection(false);
        setAttachedSelectionText('');
        return '';
      }
      setAttachedSelectionText(trimmed);
      setIncludeSelection(true);
      onShowMessage(`সিলেক্ট করা অংশ (${trimmed.split(/\s+/).length} শব্দ) সংযুক্ত হয়েছে ✓`, 'success');
      return trimmed;
    } catch {
      onShowMessage('Word থেকে সিলেকশন পড়া যায়নি।', 'error');
      return '';
    }
  }, [onShowMessage]);

  const toggleIncludeSelection = useCallback(
    async (checked: boolean) => {
      if (!checked) {
        setIncludeSelection(false);
        return;
      }
      if (!attachedSelectionText) {
        await attachWordSelection();
      } else {
        setIncludeSelection(true);
      }
    },
    [attachedSelectionText, attachWordSelection]
  );

  const insertDraftToWord = useCallback(
    async (messageId: string, mode: 'replace' | 'after', explicitMarkdown?: string) => {
      const targetMsg = messages.find((m) => m.id === messageId);
      const md = explicitMarkdown ?? targetMsg?.draftMarkdown;
      if (!md) return false;

      const html = renderChatMarkdownToWordHtml(md);
      const res =
        mode === 'after'
          ? await insertHtmlBelowSelection(html)
          : await insertHtmlAtCursor(html);

      if (res.success) {
        setMessages((prev) =>
          prev.map((m) => (m.id === messageId ? { ...m, insertedMode: mode } : m))
        );
        onShowMessage(
          mode === 'after'
            ? 'সিলেকশনের নিচে লেখা যোগ করা হয়েছে ✓'
            : 'Word-এ লেখা বসানো হয়েছে ✓',
          'success'
        );
        return true;
      } else {
        onShowMessage(res.message || 'Word-এ লেখা বসানো যায়নি।', 'error');
        return false;
      }
    },
    [messages, onShowMessage]
  );

  const copyDraft = useCallback(
    async (markdown: string) => {
      try {
        await navigator.clipboard.writeText(stripMarkdownToPlainText(markdown));
        onShowMessage('কপি করা হয়েছে ✓', 'success');
      } catch {
        onShowMessage('কপি করা যায়নি।', 'error');
      }
    },
    [onShowMessage]
  );

  const stopGeneration = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const sendMessage = useCallback(
    async (overridePrompt?: string) => {
      if (!isPro) {
        onRequirePro();
        return;
      }
      if (!apiKey) {
        onShowMessage('প্রথমে Settings থেকে আপনার Gemini API Key সেট করুন।', 'error');
        onRequireApiKey();
        return;
      }

      const text = (overridePrompt ?? inputValue).trim();
      if (!text || isSending) return;

      // Refresh selection live when includeSelection is enabled and user hasn't explicitly attached a custom snapshot
      let docContext = attachedSelectionText;
      if (includeSelection) {
        try {
          const liveSel = (await getSelectionText()).trim().slice(0, MAX_PINNED_DOC_CHARS);
          if (liveSel) {
            docContext = liveSel;
            setAttachedSelectionText(liveSel);
          }
        } catch {
          // Keep existing snapshot if live read fails
        }
      }

      const effectiveGoal = pinnedGoal || text;
      if (!pinnedGoal) {
        setPinnedGoal(text);
      }

      const userMsg: ChatMessage = {
        id: `u_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        role: 'user',
        text,
        attachedSelectionCount:
          includeSelection && docContext ? docContext.split(/\s+/).filter(Boolean).length : undefined,
        createdAt: Date.now(),
      };

      const historyBefore = messages;
      setMessages((prev) => [...prev, userMsg]);
      if (!overridePrompt) setInputValue('');
      setIsSending(true);

      const controller = new AbortController();
      abortRef.current = controller;

      const pinned: PinnedContext = {
        initialGoal: effectiveGoal,
        selectedDocText: includeSelection ? docContext : '',
      };

      try {
        const { result, nextRollingSummary, nextSummarizedUpTo } = await sendChatTurn({
          apiKey,
          model: selectedModel,
          userText: text,
          history: historyBefore,
          pinned,
          rollingSummary,
          summarizedUpTo,
          autoWriteToWord,
          includeSelection,
          signal: controller.signal,
        });

        setRollingSummary(nextRollingSummary);
        setSummarizedUpTo(nextSummarizedUpTo);

        const assistantId = `a_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        let insertedMode: 'replace' | 'after' | null = null;

        if (result.hasDraft && result.draftMarkdown) {
          const shouldAutoWrite = autoWriteToWord || result.wordAction !== 'none';
          if (shouldAutoWrite) {
            const insertMode: 'replace' | 'after' =
              result.wordAction === 'insert_below' ? 'after' : 'replace';
            const html = renderChatMarkdownToWordHtml(result.draftMarkdown);
            const wordRes =
              insertMode === 'after'
                ? await insertHtmlBelowSelection(html)
                : await insertHtmlAtCursor(html);
            if (wordRes.success) {
              insertedMode = insertMode;
              onShowMessage('এআই সরাসরি Word-এ লিখে দিয়েছে ✓', 'success');
            }
          }
        }

        const assistantMsg: ChatMessage = {
          id: assistantId,
          role: 'assistant',
          text: result.reply,
          draftTitle: result.draftTitle,
          draftMarkdown: result.draftMarkdown,
          wordAction: result.wordAction,
          insertedMode,
          createdAt: Date.now(),
        };
        setMessages((prev) => [...prev, assistantMsg]);
      } catch (err: any) {
        if (err?.message === 'ABORTED') {
          setMessages((prev) => [
            ...prev,
            {
              id: `e_${Date.now()}`,
              role: 'assistant',
              text: 'উত্তর তৈরি থামানো হয়েছে।',
              isError: true,
              createdAt: Date.now(),
            },
          ]);
        } else {
          const errMsg = err?.message || 'উত্তর পাওয়া যায়নি। আবার চেষ্টা করুন।';
          setMessages((prev) => [
            ...prev,
            {
              id: `e_${Date.now()}`,
              role: 'assistant',
              text: errMsg,
              isError: true,
              createdAt: Date.now(),
            },
          ]);
        }
      } finally {
        setIsSending(false);
        abortRef.current = null;
      }
    },
    [
      apiKey,
      attachedSelectionText,
      autoWriteToWord,
      includeSelection,
      inputValue,
      isPro,
      isSending,
      messages,
      onRequireApiKey,
      onRequirePro,
      onShowMessage,
      pinnedGoal,
      rollingSummary,
      selectedModel,
      summarizedUpTo,
    ]
  );

  const resetChat = useCallback(
    (keepLastDraft: boolean = false) => {
      if (isSending) abortRef.current?.abort();
      if (keepLastDraft) {
        const lastWithDraft = [...messages]
          .reverse()
          .find((m) => m.role === 'assistant' && m.draftMarkdown);
        if (lastWithDraft) {
          setMessages([lastWithDraft]);
          setPinnedGoal(lastWithDraft.draftTitle || 'পূর্ববর্তী ড্রাফট পরিমার্জন');
          setRollingSummary('');
          setSummarizedUpTo(0);
          return;
        }
      }
      setMessages([]);
      setPinnedGoal('');
      setRollingSummary('');
      setSummarizedUpTo(0);
    },
    [isSending, messages]
  );

  const showLongChatBanner =
    messages.filter((m) => !m.isError).length >= LONG_CHAT_SUGGESTION_TURNS;

  return {
    messages,
    inputValue,
    setInputValue,
    isSending,
    autoWriteToWord,
    setAutoWriteToWord,
    includeSelection,
    toggleIncludeSelection,
    attachedSelectionText,
    attachWordSelection,
    rollingSummary,
    showLongChatBanner,
    sendMessage,
    stopGeneration,
    insertDraftToWord,
    copyDraft,
    resetChat,
  };
}
