// src/features/guidedDraft/service.ts
import { callGeminiJson } from '@/services/api';
import { GUIDED_DRAFT_SCHEMA } from '@/checks/schemas';
import { buildGuidedDraftPrompt, GuidedDraftOptions } from './buildPrompt';
import type { DraftTemplate } from './templates';
import type { DraftBlock } from './renderHtml';

export type { DraftBlock };

export type DraftResult = {
  blocks: DraftBlock[];
  placeholdersBn?: string[];
  shortSummaryBn?: string;
};

/**
 * Generate a guided draft preview via Gemini.
 * Throws Bangla errors on failure (so UI can show message banner).
 */
export const generateGuidedDraftPreview = async (
  template: DraftTemplate,
  answers: Record<string, any>,
  options: GuidedDraftOptions,
  apiKey: string,
  model: string
): Promise<DraftResult> => {
  if (!apiKey) {
    throw new Error('API Key পাওয়া যায়নি। সেটিংস থেকে API Key দিন।');
  }
  if (!model) {
    throw new Error('মডেল নির্বাচন করা হয়নি। সেটিংস থেকে একটি মডেল সিলেক্ট করুন।');
  }
  if (!template?.id) {
    throw new Error('টেমপ্লেট পাওয়া যায়নি। অনুগ্রহ করে আবার নির্বাচন করুন।');
  }

  const prompt = buildGuidedDraftPrompt(template, answers, options);

  let result: any;
  try {
    result = await callGeminiJson(prompt, apiKey, model, {
      temperature: 0.3,
      maxOutputTokens: 8192,
      timeoutMs: 60000,
      responseSchema: GUIDED_DRAFT_SCHEMA
    });
  } catch (err: any) {
    // keep original Bangla message from api.ts if any
    throw new Error(err?.message || 'ড্রাফট তৈরি করা যায়নি। আবার চেষ্টা করুন।');
  }

  if (!result || typeof result !== 'object') {
    throw new Error('ড্রাফট রেসপন্স সঠিক নয়। অনুগ্রহ করে আবার চেষ্টা করুন।');
  }

  const blocks = Array.isArray(result.blocks) ? result.blocks : [];

  if (blocks.length === 0) {
    throw new Error('এআই রেসপন্স প্রত্যাশিত ফরম্যাটে পাওয়া যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।');
  }

  // Basic validation: ensure each block has a known type and required fields
  const validTypes = ['title', 'heading', 'meta', 'paragraph', 'bulletList', 'closing', 'signature'];
  const sanitizedBlocks = blocks.filter((b: any) => {
    if (!b || typeof b !== 'object' || validTypes.indexOf(b.type) === -1) return false;

    // Field-level validation
    switch (b.type) {
      case 'title':
      case 'heading':
      case 'paragraph':
      case 'closing':
        return typeof b.text === 'string';
      case 'bulletList':
        return Array.isArray(b.items) && b.items.every((item: any) => typeof item === 'string');
      case 'signature':
        return Array.isArray(b.lines) && b.lines.every((line: any) => typeof line === 'string');
      case 'meta':
        return typeof b.value === 'string';
      default:
        return false;
    }
  });

  if (sanitizedBlocks.length === 0) {
    throw new Error('এআই রেসপন্স প্রত্যাশিত ফরম্যাটে পাওয়া যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।');
  }

  // Sanitize non-block fields
  const placeholdersBn = Array.isArray(result.placeholdersBn)
    ? result.placeholdersBn.filter((p: any) => typeof p === 'string')
    : [];

  const summary = typeof result.shortSummaryBn === 'string' ? result.shortSummaryBn.trim() : '';
  const shortSummaryBn = summary || undefined;

  return {
    blocks: sanitizedBlocks as DraftBlock[],
    placeholdersBn: placeholdersBn.slice(0, 8),
    shortSummaryBn
  };
};
