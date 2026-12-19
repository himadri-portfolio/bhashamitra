// src/features/guidedDraft/templates/index.ts
import { DraftTemplate } from './base';
import { EDUCATION_TEMPLATES } from './education';
import { OFFICE_TEMPLATES } from './office';
import { LEGAL_TEMPLATES } from './legal';
import { SHOP_TEMPLATES } from './shop';
import { CAREER_TEMPLATES } from './career';

import { loadUserTemplates } from '../userTemplates/storage';

const CANONICAL_CATEGORIES = {
  my: 'আমার টেমপ্লেট',
  education: 'শিক্ষা/ছাত্র',
  office: 'অফিস/দাপ্তরিক',
  career: 'চাকরি/ক্যারিয়ার',
  shop: 'ব্যবসা/দোকান',
  social: 'সোশ্যাল/কনটেন্ট',
  legal: 'আইনি/লিগ্যাল',
  other: 'অন্যান্য',
} as const;

const CATEGORY_ORDER: string[] = [
  CANONICAL_CATEGORIES.my,
  CANONICAL_CATEGORIES.education,
  CANONICAL_CATEGORIES.office,
  CANONICAL_CATEGORIES.career,
  CANONICAL_CATEGORIES.shop,
  CANONICAL_CATEGORIES.social, // ✅ fixed typo
  CANONICAL_CATEGORIES.legal,
];

/**
 * Maps various category strings to stable canonical groups for sorting and filtering.
 */
export const normalizeCategory = (cat: string | undefined): string => {
  if (!cat) return CANONICAL_CATEGORIES.other;

  const c = cat.trim();

  if (c === CANONICAL_CATEGORIES.my) return CANONICAL_CATEGORIES.my;

  if (c.includes('শিক্ষা') || c.includes('ছাত্র')) return CANONICAL_CATEGORIES.education;
  if (c.includes('অফিস') || c.includes('দাপ্তরিক')) return CANONICAL_CATEGORIES.office;
  if (c.includes('চাকরি') || c.includes('ক্যারিয়ার') || c.includes('Career')) return CANONICAL_CATEGORIES.career;
  if (c.includes('ব্যবসা') || c.includes('দোকান') || c.includes('Shop')) return CANONICAL_CATEGORIES.shop;

  // handle both "সোশ্যাল" and common typo "সো্যাল"
  if (
    c.includes('সোশ্যাল') ||
    c.includes('সো্যাল') ||
    c.includes('কনটেন্ট') ||
    c.includes('Content')
  ) {
    return CANONICAL_CATEGORIES.social;
  }

  if (c.includes('আইনি') || c.includes('লিগ্যাল') || c.includes('Legal')) return CANONICAL_CATEGORIES.legal;

  return c || CANONICAL_CATEGORIES.other;
};

/**
 * Single static source for all built-in templates (DRY).
 * If you add templates in an EXISTING category file, updating that file is enough.
 * If you add a NEW category file, you must import+spread it here.
 */
const STATIC_TEMPLATES: DraftTemplate[] = [
  ...EDUCATION_TEMPLATES,
  ...OFFICE_TEMPLATES,
  ...LEGAL_TEMPLATES,
  ...SHOP_TEMPLATES,
  ...CAREER_TEMPLATES,
];

const sortTemplatesStable = (a: DraftTemplate, b: DraftTemplate) => {
  const idxA = CATEGORY_ORDER.indexOf(a.categoryBn);
  const idxB = CATEGORY_ORDER.indexOf(b.categoryBn);

  const orderA = idxA === -1 ? 999 : idxA;
  const orderB = idxB === -1 ? 999 : idxB;

  if (orderA !== orderB) return orderA - orderB;

  const t = (a.titleBn || '').localeCompare(b.titleBn || '', 'bn');
  if (t !== 0) return t;

  // deterministic tie-breaker
  return (a.id || '').localeCompare(b.id || '');
};

/**
 * Loads both static and user-created templates.
 * De-dup rule:
 * - static vs static duplicate id: keep the first (warn DEV)
 * - user vs static conflict: USER WINS (warn DEV)
 */
export const loadAllTemplates = async (): Promise<DraftTemplate[]> => {
  const userTemplatesRaw = await loadUserTemplates();

  // Normalize static templates; keep first static template on duplicate IDs
  const staticMap = new Map<string, DraftTemplate>();
  const staticDupes: string[] = [];

  for (const t of STATIC_TEMPLATES) {
    const normalized: DraftTemplate = { ...t, categoryBn: normalizeCategory(t.categoryBn) };
    if (!staticMap.has(normalized.id)) {
      staticMap.set(normalized.id, normalized);
    } else {
      staticDupes.push(normalized.id);
    }
  }

  // Force user templates into "আমার টেমপ্লেট" bucket for UI separation
  const userTemplates: DraftTemplate[] = (userTemplatesRaw || []).map((t) => ({
    ...t,
    categoryBn: CANONICAL_CATEGORIES.my,
  }));

  // Warn conflicts: user overrides static
  if (import.meta.env.DEV && staticDupes.length > 0) console.warn('[GuidedDraft] Duplicate static template IDs found (keeping first):', staticDupes);

  const staticIds = new Set(staticMap.keys());
  const conflictingIds = userTemplates.filter((t) => staticIds.has(t.id)).map((t) => t.id);
  if (import.meta.env.DEV && conflictingIds.length > 0) console.warn(
    '[GuidedDraft] Template ID conflicts detected (User templates will override):',
    conflictingIds
  );

  // Merge with de-dup: start from static, then override with user by ID
  const allMap = new Map<string, DraftTemplate>();
  for (const t of staticMap.values()) allMap.set(t.id, t);

  for (const t of userTemplates) {
    const normalized: DraftTemplate = { ...t, categoryBn: normalizeCategory(t.categoryBn) };
    allMap.set(normalized.id, normalized); // user wins
  }

  const unique = Array.from(allMap.values());
  return unique.sort(sortTemplatesStable);
};

/**
 * @deprecated Use loadAllTemplates() so user templates are included and all normalization applies.
 * Static-only view (internal/debug).
 */
export const INTERNAL_STATIC_TEMPLATES: DraftTemplate[] = Array.from(
  new Map(
    STATIC_TEMPLATES.map((t) => [
      t.id,
      { ...t, categoryBn: normalizeCategory(t.categoryBn) } as DraftTemplate,
    ])
  ).values()
).sort(sortTemplatesStable);

export * from './base';
export * from './education';
export * from './office';
export * from './legal';
export * from './shop';
export * from './career';