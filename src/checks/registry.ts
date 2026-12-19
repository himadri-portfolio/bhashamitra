// src/checks/registry.ts
import type { CheckModule } from './types';
import { spellingModule } from './modules/spelling';
import { punctuationModule as punctuationBase } from './modules/punctuation';
import { mixingModule as mixingBase } from './modules/mixing';
import { euphonyModule as euphonyBase } from './modules/euphony';

export * from './constants';

export const punctuationModule: CheckModule = {
    ...punctuationBase,
    proOnly: true
};

export const mixingModule: CheckModule = {
    ...mixingBase,
    proOnly: true
};

export const euphonyModule: CheckModule = {
    ...euphonyBase,
    proOnly: true
};

export const moduleRegistry: CheckModule[] = [
    spellingModule,
    punctuationModule,
    mixingModule,
    euphonyModule
];

export const getActiveModules = (plan: 'free' | 'pro' = 'free'): CheckModule[] => {
    if (plan === 'pro') return moduleRegistry;
    return moduleRegistry.filter(m => m.id === 'spelling');
};
