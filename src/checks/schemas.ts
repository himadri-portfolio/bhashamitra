import type { CheckId } from './types';

export const SPELLING_ERRORS_SCHEMA = {
  type: 'ARRAY',
  items: {
    type: 'OBJECT',
    properties: {
      wrong: { type: 'STRING' },
      suggestions: { type: 'ARRAY', items: { type: 'STRING' } },
      reason: { type: 'STRING' },
      context: { type: 'STRING' },
      position: { type: 'INTEGER' },
    },
    required: ['wrong', 'suggestions', 'context', 'position'],
  },
};

export const PUNCTUATION_ISSUES_SCHEMA = {
  type: 'ARRAY',
  items: {
    type: 'OBJECT',
    properties: {
      issue: { type: 'STRING' },
      currentSentence: { type: 'STRING' },
      correctedSentence: { type: 'STRING' },
      explanation: { type: 'STRING' },
      position: { type: 'INTEGER' },
    },
    required: ['issue', 'currentSentence', 'correctedSentence', 'explanation', 'position'],
  },
};

export const MIXING_OBJECT_SCHEMA = {
  type: 'OBJECT',
  properties: {
    detected: { type: 'BOOLEAN' },
    recommendedStyle: { type: 'STRING' },
    reason: { type: 'STRING' },
    corrections: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          current: { type: 'STRING' },
          suggestion: { type: 'STRING' },
          type: { type: 'STRING' },
          context: { type: 'STRING' },
          position: { type: 'INTEGER' },
        },
        required: ['current', 'suggestion', 'type', 'context', 'position'],
      },
    },
  },
  required: ['detected', 'recommendedStyle', 'reason', 'corrections'],
};

export const EUPHONY_IMPROVEMENTS_SCHEMA = {
  type: 'ARRAY',
  items: {
    type: 'OBJECT',
    properties: {
      current: { type: 'STRING' },
      suggestions: { type: 'ARRAY', items: { type: 'STRING' } },
      reason: { type: 'STRING' },
      context: { type: 'STRING' },
      position: { type: 'INTEGER' },
    },
    required: ['current', 'suggestions', 'reason', 'context', 'position'],
  },
};

export const SPELLING_SCHEMA = {
  type: 'OBJECT',
  properties: { spellingErrors: SPELLING_ERRORS_SCHEMA },
  required: ['spellingErrors'],
};

export const PUNCTUATION_SCHEMA = {
  type: 'OBJECT',
  properties: { punctuationIssues: PUNCTUATION_ISSUES_SCHEMA },
  required: ['punctuationIssues'],
};

export const MIXING_SCHEMA = {
  type: 'OBJECT',
  properties: { languageStyleMixing: MIXING_OBJECT_SCHEMA },
  required: ['languageStyleMixing'],
};

export const EUPHONY_SCHEMA = {
  type: 'OBJECT',
  properties: { euphonyImprovements: EUPHONY_IMPROVEMENTS_SCHEMA },
  required: ['euphonyImprovements'],
};

export const buildBundledCheckSchema = (moduleIds: CheckId[]) => {
  const selected = new Set(moduleIds);
  const properties: Record<string, any> = {};
  const required: string[] = [];

  if (selected.has('spelling')) {
    properties.spellingErrors = SPELLING_ERRORS_SCHEMA;
    required.push('spellingErrors');
  }
  if (selected.has('punctuation')) {
    properties.punctuationIssues = PUNCTUATION_ISSUES_SCHEMA;
    required.push('punctuationIssues');
  }
  if (selected.has('mixing')) {
    properties.languageStyleMixing = MIXING_OBJECT_SCHEMA;
    required.push('languageStyleMixing');
  }
  if (selected.has('euphony')) {
    properties.euphonyImprovements = EUPHONY_IMPROVEMENTS_SCHEMA;
    required.push('euphonyImprovements');
  }

  return { type: 'OBJECT', properties, required };
};

export const TONE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    toneConversions: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          current: { type: 'STRING' },
          suggestion: { type: 'STRING' },
          reason: { type: 'STRING' },
          context: { type: 'STRING' },
          position: { type: 'INTEGER' },
        },
        required: ['current', 'suggestion', 'reason', 'context', 'position'],
      },
    },
  },
  required: ['toneConversions'],
};

export const STYLE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    styleConversions: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          current: { type: 'STRING' },
          suggestion: { type: 'STRING' },
          type: { type: 'STRING' },
          context: { type: 'STRING' },
          position: { type: 'INTEGER' },
        },
        required: ['current', 'suggestion', 'type', 'context', 'position'],
      },
    },
  },
  required: ['styleConversions'],
};

export const CONTENT_SCHEMA = {
  type: 'OBJECT',
  properties: {
    contentType: { type: 'STRING' },
    description: { type: 'STRING' },
    missingElements: { type: 'ARRAY', items: { type: 'STRING' } },
    suggestions: { type: 'ARRAY', items: { type: 'STRING' } },
  },
  required: ['contentType', 'description', 'missingElements', 'suggestions'],
};

export const REWRITE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    rewrittenText: { type: 'STRING' },
    notesBn: { type: 'ARRAY', items: { type: 'STRING' } },
    warningsBn: { type: 'ARRAY', items: { type: 'STRING' } },
  },
  required: ['rewrittenText', 'notesBn', 'warningsBn'],
};

export const GUIDED_DRAFT_SCHEMA = {
  type: 'OBJECT',
  properties: {
    blocks: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          type: { type: 'STRING' },
          text: { type: 'STRING' },
          level: { type: 'INTEGER' },
          key: { type: 'STRING' },
          value: { type: 'STRING' },
          items: { type: 'ARRAY', items: { type: 'STRING' } },
          lines: { type: 'ARRAY', items: { type: 'STRING' } },
        },
        required: ['type'],
      },
    },
    placeholdersBn: { type: 'ARRAY', items: { type: 'STRING' } },
    shortSummaryBn: { type: 'STRING' },
  },
  required: ['blocks', 'placeholdersBn', 'shortSummaryBn'],
};
