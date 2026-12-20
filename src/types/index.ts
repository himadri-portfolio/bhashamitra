/* -------------------------------------------------------------------------- */
/*                                TYPES                                       */
/* -------------------------------------------------------------------------- */

// ১. নতুন ইউজার টাইপ (Firebase এর বদলে এখন এটি ব্যবহার হবে)
export interface User {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  token?: string;
  plan: 'free' | 'pro';
}

export interface Correction {
  wrong: string;
  suggestions: string[];
  reason?: string;
  context?: string;
  position?: number;
}

export interface ToneSuggestion {
  current: string;
  suggestion: string;
  reason: string;
  context?: string;
  position?: number;
}

export interface StyleSuggestion {
  current: string;
  suggestion: string;
  type: string;
  context?: string;
  position?: number;
}

export interface MixingCorrection {
  current: string;
  suggestion: string;
  type?: string;
  context?: string;
  position?: number;
}

export interface StyleMixing {
  detected: boolean;
  recommendedStyle?: string;
  reason?: string;
  corrections?: MixingCorrection[];
}

export interface PunctuationIssue {
  issue: string;
  currentSentence: string;
  correctedSentence: string;
  explanation: string;
  position?: number;
}

export interface EuphonyImprovement {
  current: string;
  suggestions: string[];
  reason: string;
  context?: string;
  position?: number;
}

export interface ContentAnalysis {
  contentType: string;
  description?: string;
  missingElements?: string[];
  suggestions?: string[];
}

export type SectionKey =
  | 'spelling'
  | 'tone'
  | 'style'
  | 'mixing'
  | 'punctuation'
  | 'euphony'
  | 'content';

export type ViewFilter = 'all' | 'spelling' | 'punctuation';

// Updated: Added 'dictionary' to ModalType
export type ModalType =
  | 'none'
  | 'settings'
  | 'instructions'
  | 'tone'
  | 'style'
  | 'doctype'
  | 'mainMenu'
  | 'dictionary'
  | 'bijoyConverter'
  | 'licenseRedeem'
  | 'feedback';

export interface Announcement {
  id: number;
  title: string;
  message: string;
  type: 'info' | 'update' | 'warning';
  target_plan: 'all' | 'free' | 'pro';
  cta_label?: string | null;
  cta_url?: string | null;
  created_at: string;
}

export interface DocTypeConfig {
  label: string;
  description: string;
  defaultTone: string;
  roleInstruction: string;
  checkFocus: string;
}

export interface Stats {
  totalWords: number;
  errorCount: number;
  accuracy: number;
}

export interface Message {
  text: string;
  type: 'success' | 'error' | 'info';
}