import { parseAIResponse, extractTextFromGeminiResponse } from '@/utils/jsonFixer';

// =========================================================
// ১. কনফিগারেশন এবং অথেনটিকেশন (PHP Backend)
// =========================================================

// আপনার মেইন ডোমেইনের api ফোল্ডারের লিংক
const API_BASE_URL = 'https://bhashamitra.top/php-backend';

// ডিফল্ট টাইমআউট (ms)
const DEFAULT_TIMEOUT_MS = 45000;

// ব্যাকএন্ড থেকে রেসপন্স হিসেবে যা আসবে তার টাইপ ডেফিনিশন
export interface AuthResponse {
  token: string;
  user: {
    uid: string; // অথবা id
    displayName: string; // অথবা name
    email: string;
    photoURL?: string;
    plan: 'free' | 'pro';
  };
}

/**
 * Fetch helper with timeout (AbortController)
 */
const fetchWithTimeout = async (
  url: string,
  init: RequestInit = {},
  timeoutMs: number = DEFAULT_TIMEOUT_MS
): Promise<Response> => {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal
    });
  } catch (err: any) {
    if (err?.name === 'AbortError') {
      throw new Error('অনুরোধটি সময়সীমা অতিক্রম করেছে (timeout)। অনুগ্রহ করে আবার চেষ্টা করুন।');
    }
    throw err;
  } finally {
    clearTimeout(id);
  }
};

/**
 * Read response body as text, then try to parse JSON from it (safe)
 * (response.json() করলে parse fail হলে body আর পড়া যায় না—তাই আমরা text দিয়ে কাজ করি)
 */
const readJsonFromResponse = async (response: Response): Promise<{ json: any | null; text: string }> => {
  const text = await response.text().catch(() => '');
  if (!text) return { json: null, text: '' };

  try {
    return { json: JSON.parse(text), text };
  } catch {
    return { json: null, text };
  }
};

/**
 * লগইন করার জন্য API কল
 */
export const loginUser = async (email: string, pass: string): Promise<AuthResponse> => {
  try {
    const response = await fetchWithTimeout(
      `${API_BASE_URL}/login.php`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: pass })
      },
      20000
    );

    const { json, text } = await readJsonFromResponse(response);

    if (!response.ok) {
      throw new Error(json?.message || 'লগইন ব্যর্থ হয়েছে।');
    }

    if (!json?.token || !json?.user) {
      console.error('Unexpected login response:', { status: response.status, text });
      throw new Error('লগইন রেসপন্স সঠিক নয়।');
    }

    return json as AuthResponse;
  } catch (error: any) {
    console.error('Login API Error:', error);
    throw new Error(error?.message || 'সার্ভারে সংযোগ করা যাচ্ছে না।');
  }
};

/**
 * নতুন ইউজার রেজিস্ট্রেশন করার জন্য API কল
 */
export const registerUser = async (name: string, email: string, pass: string): Promise<AuthResponse> => {
  try {
    const response = await fetchWithTimeout(
      `${API_BASE_URL}/register.php`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password: pass })
      },
      20000
    );

    const { json, text } = await readJsonFromResponse(response);

    if (!response.ok) {
      throw new Error(json?.message || 'রেজিস্ট্রেশন ব্যর্থ হয়েছে।');
    }

    if (!json?.token || !json?.user) {
      console.error('Unexpected register response:', { status: response.status, text });
      throw new Error('রেজিস্ট্রেশন রেসপন্স সঠিক নয়।');
    }

    return json as AuthResponse;
  } catch (error: any) {
    console.error('Register API Error:', error);
    throw new Error(error?.message || 'সার্ভারে সংযোগ করা যাচ্ছে না।');
  }
};

/**
 * Get current user profile and plan
 */
export class ApiError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export const getMe = async (token: string): Promise<AuthResponse['user']> => {
  try {
    const response = await fetchWithTimeout(
      `${API_BASE_URL}/me.php`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      },
      15000
    );

    const { json } = await readJsonFromResponse(response);

    if (!response.ok) {
      throw new ApiError(json?.message || 'প্রোফাইল তথ্য আনা যায়নি।', response.status);
    }

    return json.user;
  } catch (error: any) {
    console.error('getMe Error:', error);
    throw error;
  }
};

/**
 * Redeem a license key
 */
export const redeemLicense = async (token: string, key: string): Promise<{ ok: boolean; plan: string }> => {
  try {
    const response = await fetchWithTimeout(
      `${API_BASE_URL}/redeem_license.php`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ key })
      },
      15000
    );

    const { json } = await readJsonFromResponse(response);

    if (!response.ok) {
      throw new Error(json?.message || 'লাইসেন্স কী রিডিম করা যায়নি।');
    }

    return json;
  } catch (error: any) {
    console.error('redeemLicense Error:', error);
    throw error;
  }
};

export interface NoticeItem {
  id: number;
  title: string;
  message: string;
  type: 'info' | 'update' | 'warning';
  target_plan: 'all' | 'free' | 'pro';
  cta_label?: string | null;
  cta_url?: string | null;
  created_at: string;
}

/**
 * Fetch active live notices for the Word Add-in
 */
export const fetchActiveNotices = async (plan: 'free' | 'pro' = 'free'): Promise<NoticeItem[]> => {
  try {
    const response = await fetchWithTimeout(
      `${API_BASE_URL}/notices.php?plan=${encodeURIComponent(plan)}`,
      { method: 'GET' },
      8000
    );
    const { json } = await readJsonFromResponse(response);
    if (!response.ok || !json?.ok) return [];
    return Array.isArray(json.notices) ? json.notices : [];
  } catch {
    return [];
  }
};

export interface UserFeedbackPayload {
  email?: string;
  category: 'wrong_word' | 'bug' | 'feature' | 'support';
  app_version?: string;
  original_word?: string;
  suggested_word?: string;
  details: string;
}

/**
 * Submit wrong word, bug report, or feature feedback from Word Add-in
 */
export const submitUserFeedback = async (
  payload: UserFeedbackPayload,
  token?: string
): Promise<{ ok: boolean; message: string }> => {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const response = await fetchWithTimeout(
    `${API_BASE_URL}/submit_feedback.php`,
    {
      method: 'POST',
      headers,
      body: JSON.stringify(payload)
    },
    15000
  );

  const { json } = await readJsonFromResponse(response);
  if (!response.ok) {
    throw new Error(json?.message || 'ফিডব্যাক পাঠানো যায়নি।');
  }
  return json;
};

// =========================================================
// ২. জেমিনি (AI) সার্ভিস
// =========================================================

interface CallGeminiOptions {
  temperature?: number;
  timeoutMs?: number;
  maxOutputTokens?: number;
  isFallback?: boolean;
  responseSchema?: Record<string, any>;
}

/**
 * Google Gemini API কল ফাংশন
 * Phase 0.1: Truncation (MAX_TOKENS) & Safety Handling
 */
export const callGeminiJson = async (
  prompt: string,
  apiKey: string,
  selectedModel: string,
  options: CallGeminiOptions = {}
): Promise<any | null> => {
  if (!apiKey) throw new Error('API Key পাওয়া যায়নি।');

  const maxRetries = 2;
  let lastError: any = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      if (attempt > 0) {
        const delay = Math.pow(2, attempt) * 1000;
        await new Promise(resolve => setTimeout(resolve, delay));
        if (import.meta.env.DEV) console.log(`Retrying Gemini API (Attempt ${attempt})...`);
      }

      const useQueryParam = attempt > 0; // Fallback to query param on retry
      let url = `https://generativelanguage.googleapis.com/v1beta/models/${selectedModel}:generateContent`;

      const headers: Record<string, string> = {
        'Content-Type': 'application/json'
      };

      if (useQueryParam) {
        url += `?key=${encodeURIComponent(apiKey)}`;
      } else {
        headers['x-goog-api-key'] = apiKey;
      }

      // Dynamic maxOutputTokens (higher for retries if truncation detected)
      const maxTokens = (options.maxOutputTokens || 2048) * Math.pow(2, attempt);

      const generationConfig: Record<string, any> = {
        temperature: options.temperature ?? 0.1,
        topP: 0.95,
        topK: 40,
        maxOutputTokens: Math.min(maxTokens, 8192),
        responseMimeType: 'application/json',
        candidateCount: 1
      };

      // Gemini 2.5 Flash allows thinkingBudget: 0 (fast & prevents token exhaustion);
      // Gemini 2.5 Pro requires >= 128 and rejects 0 with HTTP 400.
      if (selectedModel.startsWith('gemini-2.5-pro')) {
        generationConfig.thinkingConfig = { thinkingBudget: 128 };
      } else if (selectedModel.startsWith('gemini-2.5-')) {
        generationConfig.thinkingConfig = { thinkingBudget: 0 };
      }

      if (options.responseSchema) {
        generationConfig.responseSchema = options.responseSchema;
      }

      const response = await fetchWithTimeout(
        url,
        {
          method: 'POST',
          headers,
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig
          }),
          // Hardening (most of these are defaults but explicit is better)
          referrerPolicy: 'no-referrer',
          cache: 'no-store',
          credentials: 'omit'
        } as RequestInit,
        options.timeoutMs || DEFAULT_TIMEOUT_MS
      );

      // Handle transient HTTP errors
      if (response.status === 429 || (response.status >= 500 && response.status <= 504)) {
        if (attempt < maxRetries) {
          const retryAfterSec = Number(response.headers.get('Retry-After'));
          if (Number.isFinite(retryAfterSec) && retryAfterSec > 0 && retryAfterSec <= 10) {
            await new Promise(resolve => setTimeout(resolve, retryAfterSec * 1000));
          }
          lastError = response;
          continue;
        }
      }

      if (!response.ok) {
        const status = response.status;
        const body = await response.text().catch(() => '');

        // If a custom/older model rejects responseSchema with 400, retry cleanly without schema
        if (status === 400 && options.responseSchema && body.toLowerCase().includes('schema')) {
          return callGeminiJson(prompt, apiKey, selectedModel, { ...options, responseSchema: undefined });
        }
        const isModelNotFoundError = body.toLowerCase().includes('model not found') ||
          body.toLowerCase().includes('unknown model') ||
          (status === 404 && selectedModel !== 'gemini-2.5-flash');

        if (isModelNotFoundError && selectedModel !== 'gemini-2.5-flash') {
          if (import.meta.env.DEV) console.warn(`[Gemini Fallback] Model ${selectedModel} not found. Retrying with gemini-2.5-flash...`);
          return callGeminiJson(prompt, apiKey, 'gemini-2.5-flash', { ...options, isFallback: true });
        }

        if (status === 401 || status === 403) {
          if (!useQueryParam && attempt < maxRetries) continue;
          throw new Error('API Key সঠিক নয় বা এর মেয়াদ শেষ হয়ে গেছে।');
        }
        if (status === 429) throw new Error('অত্যধিক রিকোয়েস্ট (Rate Limit)! দয়া করে কিছুক্ষণ পর আবার চেষ্টা করুন।');
        if (status === 400) throw new Error('অনুরোধটি সঠিক নয় (Invalid Request)। হয়তো টেক্সট অনেক বড়।');
        if (status === 404) throw new Error(`মডেল (${selectedModel}) খুঁজে পাওয়া যায়নি।`);

        throw new Error(`সার্ভারে সমস্যা হয়েছে (Status: ${status})।`);
      }

      const { json, text } = await readJsonFromResponse(response);
      if (!json) {
        console.error('Gemini response is not JSON:', text);
        throw new Error('জেমিনি রেসপন্স পার্স করা যায়নি। দয়া করে আবার চেষ্টা করুন।');
      }

      // --- Truncation & Safety Detection ---
      const candidate = json.candidates?.[0];
      const finishReason = candidate?.finishReason || 'UNKNOWN';

      // Log metadata for debugging (NO PII)
      if (import.meta.env.DEV) console.log(`[Gemini Response] finishReason: ${finishReason}, responseId: ${json.responseId || 'N/A'}`);

      if (finishReason === 'SAFETY') {
        throw new Error('সুরক্ষাজনিত কারণে (Safety Filter) উত্তরটি ব্লক করা হয়েছে। দয়া করে ভিন্নভাবে চেষ্টা করুন।');
      }

      if (finishReason === 'MAX_TOKENS') {
        // Auto-retry once with doubled tokens is handled by loop + dynamic maxTokens above
        if (attempt < maxRetries) {
          if (import.meta.env.DEV) console.warn('MAX_TOKENS detected, retrying with more tokens...');
          continue;
        }
        throw new Error('জেমিনি উত্তর কেটে গেছে (MAX_TOKENS)। লেখাটি ছোট করে আবার চেষ্টা করুন।');
      }

      const rawText = extractTextFromGeminiResponse(json);
      if (!rawText) {
        if (!json.candidates || json.candidates.length === 0) {
          throw new Error('জেমিনি কোনো উত্তর তৈরি করতে পারেনি। দয়া করে আবার চেষ্টা করুন।');
        }
        throw new Error('জেমিনি রেসপন্স পার্স করা যায়নি। দয়া করে আবার চেষ্টা করুন।');
      }

      const parsed = parseAIResponse(rawText);
      if (!parsed) {
        throw new Error('জেমিনি রেসপন্স পার্স করা যায়নি। দয়া করে আবার চেষ্টা করুন।');
      }

      return parsed;

    } catch (error: any) {
      // Retry for timeouts or specific network/abort errors
      const isTimeout = error?.name === 'AbortError' || error?.message?.includes('timeout') || error?.message?.includes(' সময়সীমা অতিক্রম');

      if (isTimeout && attempt < maxRetries) {
        lastError = error;
        continue;
      }

      lastError = error;
      if (attempt === maxRetries) {
        console.error('Gemini API Error (Final Attempt):', error.message);
        throw error;
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error('অজানা সমস্যা হয়েছে।');
};

/**
 * Google AI Studio (Generative Language API) থেকে অ্যাভেইলেবল মডেলের তালিকা আনার ফাংশন।
 * এটি শুধুমাত্র text generation (generateContent) সাপোর্ট করা মডেলগুলো ফিল্টার করে।
 */
export const listGeminiModels = async (apiKey: string): Promise<any[]> => {
  if (!apiKey) throw new Error('API Key পাওয়া যায়নি।');

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`;
    const response = await fetchWithTimeout(url, { method: 'GET' }, 15000);

    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        throw new Error('API Key সঠিক নয় বা এর মেয়াদ শেষ হয়ে গেছে।');
      }
      throw new Error(`মডেল তালিকা আনা যায়নি (Status: ${response.status})।`);
    }

    const json = await response.json();
    if (!json.models || !Array.isArray(json.models)) {
      throw new Error('অপ্রত্যাশিত সার্ভার রেসপন্স।');
    }

    // Filter and Normalize
    return json.models
      .filter((m: any) => m.supportedGenerationMethods?.includes('generateContent'))
      .map((m: any) => {
        const rawName = m.name; // e.g. "models/gemini-pro"
        const normalizedId = rawName.startsWith('models/') ? rawName.replace('models/', '') : rawName;
        return {
          rawName,
          id: normalizedId,
          displayName: m.displayName || normalizedId,
          description: m.description || '',
          supportedGenerationMethods: m.supportedGenerationMethods || []
        };
      });
  } catch (error: any) {
    console.error('List Models API Error:', error);
    throw new Error(error?.message || 'মডেল তালিকা আপডেট করা সম্ভব হয়নি।');
  }
};