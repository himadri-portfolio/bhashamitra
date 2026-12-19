/**
 * OfficeRuntime.storage এবং localStorage এর মধ্যে একটি ব্রিজ।
 * Office-এ থাকলে preference পায় OfficeRuntime.storage, না থাকলে localStorage।
 */

export class StorageFullError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'StorageFullError';
  }
}

const STORAGE_INDEX_KEY = 'bm_storage_index';
const RESERVED_KEYS = [
  'gemini_api_key',
  'persist_api_key',
  'gemini_model',
  'doc_type',
  'privacy_mode',
  'bm_user_templates', // Guided Draft user templates
  'bm_storage_index',
  'bm_migrated_v6',
  'bm_migration_v1'
];

export const officeStorage = {
  /**
   * ডাটা রিট্রিভ করা
   */
  getItem: async (key: string): Promise<string | null> => {
    try {
      // 1. OfficeRuntime.storage চেক (Preferred for Office Add-ins)
      if (typeof OfficeRuntime !== 'undefined' && OfficeRuntime.storage) {
        const v = await OfficeRuntime.storage.getItem(key);
        if (v !== null && v !== undefined) return v;
      }
    } catch (e) {
      if (import.meta.env.DEV) console.warn('OfficeRuntime.storage read failed, falling back to localStorage', e);
    }

    // 2. Fallback to localStorage
    return localStorage.getItem(key);
  },

  /**
   * ডাটা সেভ করা
   */
  setItem: async (key: string, value: string): Promise<void> => {
    // 1. Prepare LRU index safely
    let index: Record<string, number> = {};
    try {
      const indexStr = await officeStorage.getItem(STORAGE_INDEX_KEY);
      if (indexStr) index = JSON.parse(indexStr);
    } catch (e) {
      if (import.meta.env.DEV) console.warn('Failed to parse storage index, resetting to empty', e);
      index = {}; // Recover from corruption
    }
    index[key] = Date.now();

    // 2. Main Write
    try {
      if (typeof OfficeRuntime !== 'undefined' && OfficeRuntime.storage) {
        try {
          await OfficeRuntime.storage.setItem(key, value);

          // Best-effort index update
          try {
            await OfficeRuntime.storage.setItem(STORAGE_INDEX_KEY, JSON.stringify(index));
          } catch (idxErr) {
            if (import.meta.env.DEV) console.warn('Failed to update storage index, but main write succeeded', idxErr);
          }
        } catch (e: any) {
          // Check for QuotaExceeded - typically happens on OfficeRuntime.storage
          // The error message/code varies by platform, so we attempt eviction if any error occurs during write
          if (import.meta.env.DEV) console.warn('OfficeRuntime.storage write failed, attempting eviction...', e);

          const evictedCount = await officeStorage._evictOldest(key === STORAGE_INDEX_KEY ? [] : [key]);

          if (evictedCount > 0) {
            try {
              await OfficeRuntime.storage.setItem(key, value);

              try {
                await OfficeRuntime.storage.setItem(STORAGE_INDEX_KEY, JSON.stringify(index));
              } catch (idxErr2) { }
            } catch (retryError) {
              console.error('OfficeRuntime.storage write failed even after eviction', retryError);
              throw new StorageFullError('QuotaExceeded');
            }
          } else {
            throw new Error('Office Storage Write Failed: ' + (e.message || 'Unknown error'));
          }
        }
      }
    } catch (e) {
      if (e instanceof StorageFullError) throw e;
      if (import.meta.env.DEV) console.warn('Storage operation failed', e);
      throw new Error((e as Error).message || 'Storage operation failed');
    }

    // Always sync with localStorage for reliability/web view
    try {
      if (key !== 'gemini_api_key' && key !== 'persist_api_key') {
        localStorage.setItem(key, value);
      }
    } catch (localError) {
      if (import.meta.env.DEV) console.warn('localStorage setItem failed (likely full)', localError);
    }
  },

  /**
   * Internal helper for LRU eviction
   * returns number of items removed
   */
  _evictOldest: async (skipKeys: string[] = []): Promise<number> => {
    try {
      if (typeof OfficeRuntime === 'undefined' || !OfficeRuntime.storage) return 0;

      const indexStr = await OfficeRuntime.storage.getItem(STORAGE_INDEX_KEY);
      if (!indexStr) return 0;

      const index = JSON.parse(indexStr);
      const keys = Object.keys(index).filter(k =>
        RESERVED_KEYS.indexOf(k) === -1 && skipKeys.indexOf(k) === -1
      );

      if (keys.length === 0) return 0;

      // Sort by timestamp asc
      keys.sort((a, b) => index[a] - index[b]);

      // Evict top 5 oldest
      const toEvict = keys.slice(0, 5);
      for (const k of toEvict) {
        await OfficeRuntime.storage.removeItem(k);
        delete index[k];
      }

      await OfficeRuntime.storage.setItem(STORAGE_INDEX_KEY, JSON.stringify(index));
      return toEvict.length;
    } catch (e) {
      console.error('Eviction failed', e);
      return 0;
    }
  },

  /**
   * ডাটা রিমুভ করা
   */
  removeItem: async (key: string): Promise<void> => {
    try {
      if (typeof OfficeRuntime !== 'undefined' && OfficeRuntime.storage) {
        await OfficeRuntime.storage.removeItem(key);
      }
    } catch (e) {
      if (import.meta.env.DEV) console.warn('OfficeRuntime.storage remove failed', e);
    }

    localStorage.removeItem(key);
  }
};
