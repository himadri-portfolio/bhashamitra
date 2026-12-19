// src/features/guidedDraft/templates/base.ts

export type InputType = 'text' | 'textarea' | 'number' | 'date' | 'select';

export type Question = {
    key: string;
    labelBn: string;
    inputType: InputType;
    required?: boolean;
    placeholderBn?: string;
    optionsBn?: string[];
    showIf?: { key: string; equals: string };
};

export type DraftTemplate = {
    id: string;
    titleBn: string;
    categoryBn: string;
    descriptionBn: string;

    defaultDocType: 'official' | 'academic' | 'marketing' | 'social' | 'generic';
    defaultTone?: string;
    defaultStyle?: 'none' | 'sadhu' | 'cholito';

    outputFormat?: 'letter' | 'email' | 'notice' | 'post' | 'proposal' | 'report' | 'policy';
    questions: Question[];
    isUserTemplate?: boolean;
};

export const Q = {
    recipientBlock: [
        {
            key: 'recipient',
            labelBn: 'প্রাপক (নাম/পদবি/প্রতিষ্ঠান)',
            inputType: 'textarea' as const,
            required: false,
            placeholderBn: 'উদাহরণ: ব্যবস্থাপক, XYZ কোম্পানি'
        },
        {
            key: 'subject',
            labelBn: 'বিষয় (১ লাইনে)',
            inputType: 'text' as const,
            required: false,
            placeholderBn: 'উদাহরণ: ছুটির আবেদন'
        }
    ] satisfies Question[],

    senderBlock: [
        { key: 'senderName', labelBn: 'আপনার নাম', inputType: 'text' as const, required: true, placeholderBn: 'উদাহরণ: আপনার পূর্ণ নাম' },
        { key: 'senderDesignation', labelBn: 'পদবি (ঐচ্ছিক)', inputType: 'text' as const, required: false, placeholderBn: 'উদাহরণ: নির্বাহী' },
        { key: 'senderDept', labelBn: 'বিভাগ/শ্রেণি (ঐচ্ছিক)', inputType: 'text' as const, required: false, placeholderBn: 'উদাহরণ: হিসাব বিভাগ / নবম শ্রেণি' },
        { key: 'senderOrg', labelBn: 'প্রতিষ্ঠান (ঐচ্ছিক)', inputType: 'text' as const, required: false, placeholderBn: 'উদাহরণ: ABC স্কুল/কোম্পানি' },
        { key: 'senderContact', labelBn: 'যোগাযোগ (ঐচ্ছিক)', inputType: 'text' as const, required: false, placeholderBn: 'ফোন/ইমেইল (যদি দিতে চান)' }
    ] satisfies Question[]
};
