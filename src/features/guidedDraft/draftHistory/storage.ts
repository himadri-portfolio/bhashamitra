import { officeStorage, StorageFullError } from '@/utils/officeStorage';
import type { DraftBlock } from '../service';

export interface DraftHistoryItem {
    id: string;
    createdAt: string; // ISO string
    templateId: string;
    templateTitleBn: string;
    categoryBn: string;
    model: string;
    result: {
        blocks: DraftBlock[]; // Do NOT store full answers.
        placeholdersBn?: string[];
        shortSummaryBn?: string;
    };
}

const HISTORY_KEY = 'bm_draft_history_v1';
const MAX_HISTORY = 5;

export async function getDraftHistory(): Promise<DraftHistoryItem[]> {
    try {
        const dataStr = await officeStorage.getItem(HISTORY_KEY);
        if (!dataStr) return [];
        const data = JSON.parse(dataStr);
        if (!Array.isArray(data)) return [];

        return data.filter((item: any) => {
            if (!item || !item.result || !Array.isArray(item.result.blocks)) {
                return false;
            }
            return true;
        }).map((item: any) => ({
            ...item,
            result: {
                ...item.result,
                placeholdersBn: Array.isArray(item.result.placeholdersBn) ? item.result.placeholdersBn.filter((p: any) => typeof p === 'string') : undefined,
                shortSummaryBn: typeof item.result.shortSummaryBn === 'string' ? item.result.shortSummaryBn : undefined
            }
        }));
    } catch (e) {
        console.error('Failed to load draft history', e);
        return [];
    }
}

export async function saveDraftToHistory(item: DraftHistoryItem): Promise<boolean> {
    let attempts = 0;
    while (attempts < 2) {
        try {
            const history = await getDraftHistory();
            // Remove same ID if exists (should be rare)
            const filtered = history.filter(h => h.id !== item.id);

            // Prepend new item
            filtered.unshift(item);

            // Enforce max 5
            const limited = filtered.slice(0, MAX_HISTORY);

            await officeStorage.setItem(HISTORY_KEY, JSON.stringify(limited));
            return true;
        } catch (error) {
            if (error instanceof StorageFullError || (error as Error).message.includes('QuotaExceeded')) {
                if (import.meta.env.DEV) console.warn('Storage full when saving draft history. Attempting eviction...');
                attempts++;
                if (attempts === 1) {
                    // Evict oldest history item proactively before retry
                    const currentHistory = await getDraftHistory();
                    if (currentHistory.length > 0) {
                        const reduced = currentHistory.slice(0, currentHistory.length - 1); // remove oldest
                        try {
                            await officeStorage.setItem(HISTORY_KEY, JSON.stringify(reduced));
                        } catch (e) {
                            // ignore inner error, outer retry will handle
                        }
                    }
                    continue;
                } else {
                    throw new Error('ড্রাফট ইতিহাস সংরক্ষণ করা যায়নি (স্টোরেজ সীমা)।');
                }
            } else {
                console.error('Failed to save draft history', error);
                return false;
            }
        }
    }
    return false;
}

export async function deleteDraftHistoryItem(id: string): Promise<void> {
    try {
        const history = await getDraftHistory();
        const filtered = history.filter(h => h.id !== id);
        await officeStorage.setItem(HISTORY_KEY, JSON.stringify(filtered));
    } catch (e) {
        console.error('Failed to delete draft history', e);
    }
}
