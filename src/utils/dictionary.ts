// src/utils/dictionary.ts
import { normalize } from './normalize';

const DICT_KEY = 'bhasha_mitra_user_dict';

/**
 * লোড করা ডিকশনারি (সেট আকারে যাতে দ্রুত খোঁজা যায়)
 */
export const loadDictionary = (): Set<string> => {
  try {
    const saved = localStorage.getItem(DICT_KEY);
    if (!saved) return new Set();
    const parsed = JSON.parse(saved);
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch (e) {
    console.error('Dictionary load error:', e);
    return new Set();
  }
};

export const getDictionaryWords = (limit = 50): string[] => {
  return Array.from(loadDictionary()).slice(0, limit);
};

/**
 * ডিকশনারিতে শব্দ যোগ করা
 */
export const addToDictionary = (word: string): string[] => {
  const dict = loadDictionary();
  const clean = word.trim().normalize('NFC');
  const norm = normalize(clean);

  if (clean) {
    const alreadyExists = Array.from(dict).some((item) => normalize(item) === norm);
    if (!alreadyExists) {
      dict.add(clean);
      saveDictionary(dict);
    }
  }

  return Array.from(dict);
};

/**
 * ডিকশনারি থেকে শব্দ মুছে ফেলা
 */
export const removeFromDictionary = (word: string): string[] => {
  const dict = loadDictionary();
  const norm = normalize(word);

  let changed = false;
  for (const item of Array.from(dict)) {
    if (item === word.trim() || normalize(item) === norm) {
      dict.delete(item);
      changed = true;
    }
  }

  if (changed) {
    saveDictionary(dict);
  }

  return Array.from(dict);
};

/**
 * শব্দ ডিকশনারিতে আছে কিনা চেক করা (Unicode normalized match)
 */
export const isInDictionary = (word: string, dict?: Set<string>): boolean => {
  const currentDict = dict || loadDictionary();
  const clean = word.trim();
  if (currentDict.has(clean)) return true;

  const norm = normalize(clean);
  if (!norm) return false;
  for (const item of currentDict) {
    if (normalize(item) === norm) return true;
  }
  return false;
};

/**
 * লোকাল স্টোরেজে সেভ করা (প্রাইভেট হেল্পার)
 */
const saveDictionary = (dict: Set<string>) => {
  try {
    const array = Array.from(dict);
    localStorage.setItem(DICT_KEY, JSON.stringify(array));
  } catch (e) {
    console.error('Dictionary save error:', e);
  }
};
