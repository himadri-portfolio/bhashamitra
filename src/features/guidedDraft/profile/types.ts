// src/features/guidedDraft/profile/types.ts

export interface UserProfile {
    id: string;
    name: string; // e.g. "ডিফল্ট", "অফিস", "ব্যক্তিগত"
    senderName: string;
    senderDesignation: string;
    senderDept: string;
    senderOrg: string;
    senderContact: string;

    // Education specific (prefill fallback)
    studentName?: string;
    studentClass?: string;
}

export const DEFAULT_PROFILE: UserProfile = {
    id: 'default_id',
    name: 'ডিফল্ট',
    senderName: '',
    senderDesignation: '',
    senderDept: '',
    senderOrg: '',
    senderContact: ''
};
