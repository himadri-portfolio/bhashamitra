// src/features/guidedDraft/userTemplates/storage.ts
import { officeStorage } from '@/utils/officeStorage';
import { DraftTemplate } from '../templates/base';

const USER_TEMPLATES_KEY = 'bm_user_templates';

export const loadUserTemplates = async (): Promise<DraftTemplate[]> => {
    try {
        const data = await officeStorage.getItem(USER_TEMPLATES_KEY);
        if (data) {
            return JSON.parse(data);
        }
    } catch (err) {
        console.error('Failed to load user templates:', err);
    }
    return [];
};

export const saveUserTemplates = async (templates: DraftTemplate[]): Promise<void> => {
    try {
        await officeStorage.setItem(USER_TEMPLATES_KEY, JSON.stringify(templates));
    } catch (err) {
        console.error('Failed to save user templates:', err);
        throw err;
    }
};

export const addUserTemplate = async (template: DraftTemplate): Promise<void> => {
    const templates = await loadUserTemplates();
    templates.push({ ...template, isUserTemplate: true });
    await saveUserTemplates(templates);
};

export const deleteUserTemplate = async (id: string): Promise<void> => {
    const templates = await loadUserTemplates();
    const filtered = templates.filter(t => t.id !== id);
    await saveUserTemplates(filtered);
};

export const exportUserTemplates = async (): Promise<string> => {
    const templates = await loadUserTemplates();
    const exportData = {
        version: 1,
        exportedAt: new Date().toISOString(),
        templates: templates
    };
    return JSON.stringify(exportData, null, 2);
};

export const importUserTemplates = async (
    jsonText: string,
    conflictResolver: (id: string, titleBn: string) => Promise<'overwrite' | 'skip'>
): Promise<{ imported: number; skipped: number; overwritten: number; invalid: number }> => {
    let parsed: any;
    try {
        parsed = JSON.parse(jsonText);
    } catch {
        throw new Error('ফাইলটি সঠিক ফরম্যাটে নেই। অনুগ্রহ করে সঠিক JSON ফাইল নির্বাচন করুন।');
    }

    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.templates)) {
        throw new Error('ফাইলটি সঠিক ফরম্যাটে নেই। অনুগ্রহ করে সঠিক JSON ফাইল নির্বাচন করুন।');
    }

    const validateTemplate = (t: any): boolean => {
        if (!t.id || !t.titleBn) return false;
        if (!Array.isArray(t.questions)) return false;

        const keys = new Set<string>();
        for (const q of t.questions) {
            if (!q.key || !q.labelBn) return false;
            // unique keys
            if (keys.has(q.key)) return false;
            keys.add(q.key);

            // select options validation
            if (q.inputType === 'select') {
                if (!Array.isArray(q.optionsBn) || q.optionsBn.length < 2) return false;
            }
        }

        // showIf references valid keys
        for (const q of t.questions) {
            if (q.showIf && !keys.has(q.showIf.key)) {
                return false;
            }
        }
        return true;
    };

    const currentTemplates = await loadUserTemplates();
    const currentMap = new Map(currentTemplates.map(t => [t.id, t]));

    let imported = 0, skipped = 0, overwritten = 0, invalid = 0;
    const templatesToAddOrUpdate = new Map<string, DraftTemplate>();

    for (const t of parsed.templates) {
        if (!validateTemplate(t)) {
            invalid++;
            continue;
        }

        // Enforce userTemplate security
        t.isUserTemplate = true;

        if (currentMap.has(t.id)) {
            const decision = await conflictResolver(t.id, t.titleBn || t.id);
            if (decision === 'overwrite') {
                templatesToAddOrUpdate.set(t.id, t);
                overwritten++;
            } else {
                skipped++;
            }
        } else {
            templatesToAddOrUpdate.set(t.id, t);
            imported++;
        }
    }

    if (templatesToAddOrUpdate.size > 0) {
        const nextTemplates = currentTemplates.map((t) => {
            if (templatesToAddOrUpdate.has(t.id)) {
                const newT = templatesToAddOrUpdate.get(t.id)!;
                templatesToAddOrUpdate.delete(t.id);
                return newT;
            }
            return t;
        });

        // Append remaining non-overwritten (completely new)
        for (const t of templatesToAddOrUpdate.values()) {
            nextTemplates.push(t);
        }

        await saveUserTemplates(nextTemplates);
    }

    return { imported, skipped, overwritten, invalid };
};
