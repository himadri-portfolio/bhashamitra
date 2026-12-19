// src/features/rewrite/rewriteService.ts
import { callGeminiJson } from '@/services/api';
import { REWRITE_SCHEMA } from '@/checks/schemas';
import { buildRewritePrompt, RewriteOptions } from './rewritePrompt';

export interface RewriteResponse {
    rewrittenText: string;
    notesBn?: string[];
    warningsBn?: string[];
}

export const generateRewritePreview = async (
    text: string,
    options: RewriteOptions,
    apiKey: string,
    model: string
): Promise<RewriteResponse | null> => {
    const prompt = buildRewritePrompt(text, options);
    try {
        const result = await callGeminiJson(prompt, apiKey, model, {
            temperature: 0.3,
            maxOutputTokens: 8192,
            timeoutMs: 60000,
            responseSchema: REWRITE_SCHEMA
        });

        if (result && result.rewrittenText) {
            return result as RewriteResponse;
        }
        throw new Error('রিরাইট রেসপন্স সঠিক নয়। আবার চেষ্টা করুন।');
    } catch (error) {
        console.error('Rewrite service error:', error);
        throw error;
    }
};
