import { extractTextFromGeminiResponse, parseAIResponse } from '@/utils/jsonFixer';
import { ChatMessage, ChatTurnResult, PinnedContext, WordInsertAction } from './types';

export const RECENT_MESSAGES_WINDOW = 8;
export const MAX_PINNED_DOC_CHARS = 8000;
export const LONG_CHAT_SUGGESTION_TURNS = 20;

const CHAT_SYSTEM_INSTRUCTION = [
  'আপনি "ভাষা মিত্র AI সহকারী" — Microsoft Word-এর ভেতরে ব্যবহারকারীর বাংলা (এবং প্রয়োজনে ইংরেজি) লেখালেখির বুদ্ধিমান সহকারী।',
  'সবসময় প্রমিত বাংলা একাডেমির বানান ও পরিচ্ছন্ন দাপ্তরিক/প্রফেশনাল ভাষা ব্যবহার করুন।',
  '',
  'আপনার উত্তর অবশ্যই শুধুমাত্র একটি বৈধ JSON অবজেক্ট হবে:',
  '{',
  '  "reply": "চ্যাটে ব্যবহারকারীকে বলার সংক্ষিপ্ত ও সহায়ক কথা",',
  '  "hasDraft": true বা false,',
  '  "draftTitle": "ড্রাফট থাকলে তার ছোট শিরোনাম (নাহলে ফাঁকা)",',
  '  "draftMarkdown": "Word ডকুমেন্টে বসানোর মতো সম্পূর্ণ লেখা (Markdown ফরম্যাটে: # হেডিং, **বোল্ড**, বুলেট লিস্ট, প্রয়োজনে | টেবিল |)",',
  '  "wordAction": "none | insert_cursor | insert_below | replace_selection"',
  '}',
  '',
  'নিয়মাবলি:',
  '১) ব্যবহারকারী যখন কোনো চিঠি, দরখাস্ত, অনুচ্ছেদ, সারসংক্ষেপ, অনুবাদ বা টেবিল লিখতে/বদলতে বলেন, তখন hasDraft=true দিন এবং সম্পূর্ণ প্রস্তুত লেখা draftMarkdown-এ দিন (reply-তে শুধু ১-২ লাইনের সারসংক্ষেপ বলুন)।',
  '২) ব্যবহারকারী যদি শুধু প্রশ্ন/আলোচনা করেন (যেমন বানানের নিয়ম বা ধারণা জিজ্ঞাসা), তবে hasDraft=false এবং wordAction="none" দিন।',
  '৩) AUTO_WRITE_MODE=ON থাকলে এবং ব্যবহারকারী কিছু লিখতে বললে উপযুক্ত wordAction দিন ("replace_selection" যদি সিলেক্টেড লেখা বদলাতে বলেন, "insert_below" যদি সিলেক্টেড লেখার নিচে যোগ করতে বলেন, অন্যথায় "insert_cursor")।',
  '৪) AUTO_WRITE_MODE=OFF থাকলেও যদি ব্যবহারকারী স্পষ্টভাবে বলেন "সরাসরি Word-এ লিখে দাও / বসিয়ে দাও", তবেই wordAction="insert_cursor" বা উপযুক্ত অ্যাকশন দিন; নতুবা wordAction="none" রাখুন।',
].join('\n');

export interface PreparedContextWindow {
  systemContextNote: string;
  recentMessages: ChatMessage[];
  messagesToSummarize: ChatMessage[];
  nextSummarizedUpTo: number;
}

/**
 * Splits chat history into:
 * 1) Pinned context (first user objective + attached Word selection + rolling summary)
 * 2) Unsummarized older messages that slipped past the recent window
 * 3) Recent verbatim window
 */
export function buildContextWindow(
  allMessages: ChatMessage[],
  pinned: PinnedContext,
  existingSummary: string,
  summarizedUpTo: number = 0,
  recentWindowSize: number = RECENT_MESSAGES_WINDOW
): PreparedContextWindow {
  const valid = allMessages.filter((m) => !m.isError);
  const splitIdx = Math.max(0, valid.length - recentWindowSize);
  const safeStart = Math.max(1, summarizedUpTo); // Index 0 is already pinned as initialGoal
  const messagesToSummarize = splitIdx > safeStart ? valid.slice(safeStart, splitIdx) : [];
  const recentMessages = valid.slice(splitIdx);

  const sections: string[] = [];
  if (pinned.initialGoal.trim()) {
    sections.push(`[মূল লক্ষ্য / ১ম নির্দেশনা (Pinned)]:\n${pinned.initialGoal.trim().slice(0, 1500)}`);
  }
  if (pinned.selectedDocText.trim()) {
    sections.push(
      `[Word থেকে সংযুক্ত সিলেক্টেড টেক্সট]:\n"""\n${pinned.selectedDocText.trim().slice(0, MAX_PINNED_DOC_CHARS)}\n"""`
    );
  }
  if (existingSummary.trim()) {
    sections.push(`[পূর্ববর্তী আলোচনার সারসংক্ষেপ]:\n${existingSummary.trim()}`);
  }

  return {
    systemContextNote: sections.join('\n\n'),
    recentMessages,
    messagesToSummarize,
    nextSummarizedUpTo: splitIdx,
  };
}

function buildGeminiThinkingConfig(model: string): Record<string, unknown> | undefined {
  if (model.startsWith('gemini-2.5-pro')) {
    return { thinkingBudget: 128 };
  }
  if (model.startsWith('gemini-2.5-')) {
    return { thinkingBudget: 0 };
  }
  return undefined;
}

async function fetchGeminiEndpoint(
  apiKey: string,
  model: string,
  body: Record<string, unknown>,
  signal?: AbortSignal
): Promise<any> {
  const maxRetries = 1;
  let activeModel = model;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const useQuery = attempt > 0;
    let url = `https://generativelanguage.googleapis.com/v1beta/models/${activeModel}:generateContent`;
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (useQuery) url += `?key=${encodeURIComponent(apiKey)}`;
    else headers['x-goog-api-key'] = apiKey;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 50000);
    const onExternalAbort = () => controller.abort();
    signal?.addEventListener('abort', onExternalAbort, { once: true });

    let response: Response;
    try {
      response = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
        referrerPolicy: 'no-referrer',
        cache: 'no-store',
        credentials: 'omit',
        signal: controller.signal,
      });
    } catch (err: any) {
      if (signal?.aborted) {
        throw new Error('ABORTED');
      }
      if (err?.name === 'AbortError') {
        throw new Error('অনুরোধটি সময়সীমা অতিক্রম করেছে। আবার চেষ্টা করুন।');
      }
      throw err;
    } finally {
      clearTimeout(timeoutId);
      signal?.removeEventListener('abort', onExternalAbort);
    }

    if (!response.ok) {
      const text = await response.text().catch(() => '');
      if (response.status === 404 && activeModel !== 'gemini-2.5-flash') {
        activeModel = 'gemini-2.5-flash';
        continue;
      }
      if ((response.status === 401 || response.status === 403) && attempt < maxRetries) {
        continue;
      }
      if (response.status === 401 || response.status === 403) {
        throw new Error('API Key সঠিক নয় বা এর মেয়াদ শেষ হয়ে গেছে।');
      }
      if (response.status === 429) {
        throw new Error('অত্যধিক রিকোয়েস্ট (Rate Limit)! কিছুক্ষণ অপেক্ষা করে আবার চেষ্টা করুন।');
      }
      throw new Error(`Gemini এরর (${response.status}): ${text.slice(0, 120)}`);
    }

    const json = await response.json();
    const finishReason = json.candidates?.[0]?.finishReason;
    if (finishReason === 'SAFETY') {
      throw new Error('সুরক্ষাজনিত কারণে (Safety Filter) উত্তরটি ব্লক করা হয়েছে।');
    }
    return json;
  }

  throw new Error('Gemini থেকে উত্তর পাওয়া যায়নি।');
}

export async function summarizeOlderChatTurns(
  turns: ChatMessage[],
  previousSummary: string,
  apiKey: string,
  model: string,
  signal?: AbortSignal
): Promise<string> {
  if (turns.length === 0) return previousSummary;

  const transcript = turns
    .map((m) => {
      const body = m.draftMarkdown
        ? `${m.text}\n[খসড়া (${m.draftTitle || 'লেখা'}): ${m.draftMarkdown.slice(0, 400)}]`
        : m.text;
      return `${m.role === 'user' ? 'ব্যবহারকারী' : 'সহকারী'}: ${body}`;
    })
    .join('\n');

  const prompt = [
    'নিচের পূর্ববর্তী চ্যাট কথোপকথনকে বাংলায় ৩–৪টি বুলেট পয়েন্টে সংক্ষেপ করুন, যাতে মূল নাম, বিষয়, শর্ত ও সর্বশেষ গৃহীত সিদ্ধান্ত অক্ষুণ্ণ থাকে:',
    previousSummary ? `আগের সারসংক্ষেপ:\n${previousSummary}\n` : '',
    `নতুন অংশ:\n${transcript}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  const thinkingConfig = buildGeminiThinkingConfig(model);
  const generationConfig: Record<string, unknown> = {
    temperature: 0.2,
    maxOutputTokens: 512,
  };
  if (thinkingConfig) generationConfig.thinkingConfig = thinkingConfig;

  try {
    const json = await fetchGeminiEndpoint(
      apiKey,
      model,
      {
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig,
      },
      signal
    );
    const out = extractTextFromGeminiResponse(json);
    return (out || previousSummary).trim().slice(0, 1800);
  } catch {
    // Non-fatal: keep previous summary on background compression error
    return previousSummary;
  }
}

export interface SendChatTurnParams {
  apiKey: string;
  model: string;
  userText: string;
  history: ChatMessage[];
  pinned: PinnedContext;
  rollingSummary: string;
  summarizedUpTo: number;
  autoWriteToWord: boolean;
  includeSelection: boolean;
  signal?: AbortSignal;
}

export async function sendChatTurn(params: SendChatTurnParams): Promise<{
  result: ChatTurnResult;
  nextRollingSummary: string;
  nextSummarizedUpTo: number;
}> {
  const {
    apiKey,
    model,
    userText,
    history,
    pinned,
    rollingSummary,
    summarizedUpTo,
    autoWriteToWord,
    includeSelection,
    signal,
  } = params;

  const prepared = buildContextWindow(
    history,
    {
      initialGoal: pinned.initialGoal,
      selectedDocText: includeSelection ? pinned.selectedDocText : '',
    },
    rollingSummary,
    summarizedUpTo
  );

  // Incrementally compress older turns when 4+ new turns fall behind the sliding window
  let nextSummary = rollingSummary;
  let nextSumIdx = summarizedUpTo;
  if (prepared.messagesToSummarize.length >= 4) {
    nextSummary = await summarizeOlderChatTurns(
      prepared.messagesToSummarize,
      rollingSummary,
      apiKey,
      model,
      signal
    );
    nextSumIdx = prepared.nextSummarizedUpTo;
  }

  const contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];

  if (prepared.systemContextNote) {
    contents.push({
      role: 'user',
      parts: [{ text: `[সেশন কনটেক্সট — মনে রাখুন]\n${prepared.systemContextNote}` }],
    });
    contents.push({
      role: 'model',
      parts: [{ text: '{"reply":"বুঝেছি, মূল তথ্য ও ডকুমেন্ট কনটেক্সট মনে রেখেছি।","hasDraft":false,"draftTitle":"","draftMarkdown":"","wordAction":"none"}' }],
    });
  }

  for (const m of prepared.recentMessages) {
    if (m.role === 'user') {
      contents.push({ role: 'user', parts: [{ text: m.text }] });
    } else {
      const serializedModel = JSON.stringify({
        reply: m.text,
        hasDraft: Boolean(m.draftMarkdown),
        draftTitle: m.draftTitle || '',
        draftMarkdown: m.draftMarkdown || '',
        wordAction: m.wordAction || 'none',
      });
      contents.push({ role: 'model', parts: [{ text: serializedModel }] });
    }
  }

  const turnDirective = `[AUTO_WRITE_MODE=${autoWriteToWord ? 'ON' : 'OFF'} | HAS_SELECTION=${
    includeSelection && Boolean(pinned.selectedDocText.trim()) ? 'YES' : 'NO'
  }]\n${userText}`;
  contents.push({ role: 'user', parts: [{ text: turnDirective }] });

  const thinkingConfig = buildGeminiThinkingConfig(model);
  const generationConfig: Record<string, unknown> = {
    temperature: 0.4,
    topP: 0.95,
    maxOutputTokens: 4096,
    responseMimeType: 'application/json',
  };
  if (thinkingConfig) generationConfig.thinkingConfig = thinkingConfig;

  const json = await fetchGeminiEndpoint(
    apiKey,
    model,
    {
      systemInstruction: { parts: [{ text: CHAT_SYSTEM_INSTRUCTION }] },
      contents,
      generationConfig,
    },
    signal
  );

  const rawText = extractTextFromGeminiResponse(json);
  if (!rawText) {
    throw new Error('জেমিনি কোনো উত্তর দেয়নি। অনুগ্রহ করে আবার চেষ্টা করুন।');
  }

  let parsed: any = null;
  try {
    parsed = parseAIResponse(rawText);
  } catch {
    parsed = null;
  }

  if (!parsed || typeof parsed !== 'object') {
    return {
      result: {
        reply: rawText.trim(),
        hasDraft: false,
        wordAction: 'none',
      },
      nextRollingSummary: nextSummary,
      nextSummarizedUpTo: nextSumIdx,
    };
  }

  const rawAction = String(parsed.wordAction || 'none');
  const validAction: WordInsertAction =
    rawAction === 'insert_cursor' ||
    rawAction === 'insert_below' ||
    rawAction === 'replace_selection'
      ? rawAction
      : 'none';

  const draftMarkdown = typeof parsed.draftMarkdown === 'string' ? parsed.draftMarkdown.trim() : '';
  const hasDraft = Boolean(parsed.hasDraft && draftMarkdown);

  return {
    result: {
      reply: String(parsed.reply || '').trim() || (hasDraft ? 'আপনার জন্য লেখাটি তৈরি করা হয়েছে।' : rawText.trim()),
      hasDraft,
      draftTitle: typeof parsed.draftTitle === 'string' ? parsed.draftTitle.trim() : '',
      draftMarkdown: hasDraft ? draftMarkdown : undefined,
      wordAction: hasDraft ? validAction : 'none',
    },
    nextRollingSummary: nextSummary,
    nextSummarizedUpTo: nextSumIdx,
  };
}
