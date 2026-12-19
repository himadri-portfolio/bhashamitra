// src/prompts/core.ts
import type { DocTypeConfig } from '@/types'; // Import the type

// DocType এখানে ডিক্লেয়ার করি এবং এক্সপোর্ট করি
export type DocType = 'generic' | 'academic' | 'official' | 'marketing' | 'social';

/**
 * ডকুমেন্ট টাইপ কনফিগারেশন (Hybrid Approach)
 */
export const DOC_TYPE_CONFIG: { [key in DocType]: DocTypeConfig } = {
  generic: {
    label: 'সাধারণ লেখা',
    description: 'যেকোনো সাধারণ লেখা – নিরপেক্ষভাবে বিশ্লেষণ করবে।',
    defaultTone: '',
    roleInstruction: 'Act as a neutral Bengali language proofreader.',
    checkFocus: 'Focus on standard grammar, spelling clarity, and sentence structure.'
  },
  academic: {
    label: 'একাডেমিক লেখা',
    description: 'গবেষণা পত্র, প্রবন্ধ, থিসিস ইত্যাদি।',
    defaultTone: 'academic',
    roleInstruction: 'Act as an academic editor for Bengali research papers.',
    checkFocus: 'Ensure formal terminology, objective tone, logical flow, and proper citation format.'
  },
  official: {
    label: 'অফিশিয়াল চিঠি',
    description: 'দাপ্তরিক আবেদন, নোটিশ, অফিসিয়াল ইমেইল ইত্যাদি।',
    defaultTone: 'formal',
    roleInstruction: 'Act as an expert in official Bengali correspondence.',
    checkFocus: 'Ensure politeness, formal address (honorifics), clarity of purpose, and professional closing.'
  },
  marketing: {
    label: 'মার্কেটিং কপি',
    description: 'বিজ্ঞাপন, সেলস পেজ, প্রমোশনাল লেখা ইত্যাদি।',
    defaultTone: 'persuasive',
    roleInstruction: 'Act as a professional Bengali copywriter.',
    checkFocus: 'Focus on persuasive language, engagement, clear Call-to-Action (CTA), and customer appeal.'
  },
  social: {
    label: 'সোশ্যাল মিডিয়া পোস্ট',
    description: 'ফেসবুক, ইনস্টাগ্রাম, টুইটার ইত্যাদির লেখা।',
    defaultTone: 'informal',
    roleInstruction: 'Act as a Bengali social media manager.',
    checkFocus: 'Focus on engaging tone, friendly language, hashtags capability, and brevity.'
  }
};

/**
 * UI এর জন্য লেবেল ফাংশন
 */
export const getDocTypeLabel = (t: DocType): string => DOC_TYPE_CONFIG[t].label;
