// src/features/guidedDraft/profile/storage.ts
import { officeStorage } from '@/utils/officeStorage';
import { UserProfile, DEFAULT_PROFILE } from './types';

const PROFILES_KEY = 'bm_profiles_v1';
const ACTIVE_PROFILE_KEY = 'bm_active_profile_id';
const OLD_PROFILE_KEY = 'bm_user_profile';

export const loadProfiles = async (): Promise<UserProfile[]> => {
    try {
        const data = await officeStorage.getItem(PROFILES_KEY);
        if (data) {
            return JSON.parse(data);
        }

        // Migration Check
        const oldData = await officeStorage.getItem(OLD_PROFILE_KEY);
        if (oldData) {
            const oldProfile = JSON.parse(oldData);
            const migratedProfile: UserProfile = {
                ...DEFAULT_PROFILE,
                id: `prof_${Date.now()}`,
                name: 'ডিফল্ট',
                ...oldProfile
            };
            await saveProfiles([migratedProfile]);
            await setActiveProfileId(migratedProfile.id);
            // Optionally remove old key to prevent re-migration, but keeping it is harmless
            return [migratedProfile];
        }
    } catch (err) {
        console.error('Failed to load profiles:', err);
    }
    return [{ ...DEFAULT_PROFILE, id: `prof_${Date.now()}` }];
};

export const saveProfiles = async (profiles: UserProfile[]): Promise<void> => {
    try {
        await officeStorage.setItem(PROFILES_KEY, JSON.stringify(profiles));
    } catch (err) {
        console.error('Failed to save profiles:', err);
        throw err;
    }
};

export const getActiveProfileId = async (): Promise<string | null> => {
    try {
        return await officeStorage.getItem(ACTIVE_PROFILE_KEY);
    } catch (err) {
        console.error('Failed to get active profile ID:', err);
        return null;
    }
};

export const setActiveProfileId = async (id: string): Promise<void> => {
    try {
        await officeStorage.setItem(ACTIVE_PROFILE_KEY, id);
    } catch (err) {
        console.error('Failed to set active profile ID:', err);
        throw err;
    }
};

// Kept for backward compatibility if directly used elsewhere
export const loadProfile = async (): Promise<UserProfile> => {
    const profiles = await loadProfiles();
    const activeId = await getActiveProfileId();
    if (activeId) {
        const activeItem = profiles.find((p) => p.id === activeId);
        if (activeItem) return activeItem;
    }
    return profiles[0] || DEFAULT_PROFILE;
};
