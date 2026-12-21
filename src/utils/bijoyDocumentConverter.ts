import { ConversionDirection, transformParagraphOoxml } from './bijoyOoxml';

export interface FullDocConvertOptions {
  direction: ConversionDirection;
  targetFont: string;
  keepEnglish: boolean;
  includeHeadersFooters: boolean;
  detectWithoutFont: boolean;
  onProgress?: (progress: FullDocConvertProgress) => void;
  isCancelled?: () => boolean;
}

export interface FullDocConvertProgress {
  sectionLabel: string;
  processed: number;
  total: number;
  convertedParagraphs: number;
}

export interface FullDocConvertResult {
  cancelled: boolean;
  totalParagraphs: number;
  convertedParagraphs: number;
  convertedRuns: number;
  headersFootersConverted: number;
  fallbackParagraphs: number;
  failedParagraphs: number;
}

const BATCH_SIZE = 15;
const MAX_SEARCH_CHUNK = 220;

interface BodyTarget {
  kind: 'body' | 'header' | 'footer';
  sectionIndex: number;
  hfType?: Word.HeaderFooterType;
  label: string;
}

function getBodyFromTarget(context: Word.RequestContext, target: BodyTarget): Word.Body {
  if (target.kind === 'body') {
    return context.document.body;
  }
  const section = context.document.sections.items[target.sectionIndex];
  if (target.kind === 'header') {
    return section.getHeader(target.hfType || Word.HeaderFooterType.primary);
  }
  return section.getFooter(target.hfType || Word.HeaderFooterType.primary);
}

async function applyFallbackReplacements(
  context: Word.RequestContext,
  paragraph: Word.Paragraph,
  replacements: Array<{ origText: string; convertedText: string; targetFont: string }>
): Promise<boolean> {
  let didReplace = false;
  for (const item of replacements) {
    const cleanOrig = item.origText.trim();
    if (!cleanOrig) continue;
    // Word search API has a 255-char query limit; skip oversized fallback queries cleanly
    if (cleanOrig.length > MAX_SEARCH_CHUNK) continue;
    const matches = paragraph.search(cleanOrig, { matchCase: true, matchWildcards: false });
    matches.load('items');
    await context.sync();
    for (let m = 0; m < matches.items.length; m++) {
      const matchRange = matches.items[m];
      // Preserve leading/trailing whitespace by replacing the trimmed match with trimmed conversion
      const trimmedConv = item.convertedText.trim();
      const replaced = matchRange.insertText(trimmedConv, Word.InsertLocation.replace);
      replaced.font.name = item.targetFont;
      didReplace = true;
    }
    if (matches.items.length > 0) {
      await context.sync();
    }
  }
  return didReplace;
}

export async function convertFullWordDocument(
  options: FullDocConvertOptions
): Promise<FullDocConvertResult> {
  const result: FullDocConvertResult = {
    cancelled: false,
    totalParagraphs: 0,
    convertedParagraphs: 0,
    convertedRuns: 0,
    headersFootersConverted: 0,
    fallbackParagraphs: 0,
    failedParagraphs: 0,
  };

  // Discover all active bodies (main document + optional section headers/footers) and paragraph counts
  const targets: Array<BodyTarget & { count: number }> = [];

  await Word.run(async (context) => {
    const mainParas = context.document.body.paragraphs;
    mainParas.load('items/text');
    await context.sync();
    targets.push({
      kind: 'body',
      sectionIndex: 0,
      label: 'মূল ডকুমেন্ট ও টেবিল',
      count: mainParas.items.length,
    });
    result.totalParagraphs += mainParas.items.length;

    if (options.includeHeadersFooters) {
      const sections = context.document.sections;
      sections.load('items');
      await context.sync();

      const hfTypes: Array<{ type: Word.HeaderFooterType; name: string }> = [
        { type: Word.HeaderFooterType.primary, name: 'Primary' },
        { type: Word.HeaderFooterType.firstPage, name: 'FirstPage' },
        { type: Word.HeaderFooterType.evenPages, name: 'EvenPages' },
      ];

      for (let s = 0; s < sections.items.length; s++) {
        const sec = sections.items[s];
        for (const hf of hfTypes) {
          for (const kind of ['header', 'footer'] as const) {
            try {
              const hfBody = kind === 'header' ? sec.getHeader(hf.type) : sec.getFooter(hf.type);
              const paras = hfBody.paragraphs;
              paras.load('items/text');
              await context.sync();
              const hasNonEmpty = paras.items.some((p) => Boolean((p.text || '').trim()));
              if (hasNonEmpty) {
                targets.push({
                  kind,
                  sectionIndex: s,
                  hfType: hf.type,
                  label: `${kind === 'header' ? 'হেডার' : 'ফুটার'} (সেকশন ${s + 1})`,
                  count: paras.items.length,
                });
                result.totalParagraphs += paras.items.length;
              }
            } catch {
              // Unused header/footer variant on this section
            }
          }
        }
      }
    }
  });

  let processedSoFar = 0;
  options.onProgress?.({
    sectionLabel: 'ডকুমেন্ট প্রস্তুত হচ্ছে…',
    processed: 0,
    total: result.totalParagraphs,
    convertedParagraphs: 0,
  });

  for (const target of targets) {
    if (options.isCancelled?.()) {
      result.cancelled = true;
      break;
    }

    for (let start = 0; start < target.count; start += BATCH_SIZE) {
      if (options.isCancelled?.()) {
        result.cancelled = true;
        break;
      }

      const end = Math.min(start + BATCH_SIZE, target.count);

      await Word.run(async (context) => {
        if (target.kind !== 'body') {
          context.document.sections.load('items');
          await context.sync();
        }
        const body = getBodyFromTarget(context, target);
        const paras = body.paragraphs;
        paras.load('items/text');
        await context.sync();

        const batchEnd = Math.min(end, paras.items.length);
        const nonEmptyEntries: Array<{
          paragraph: Word.Paragraph;
          contentRange: Word.Range;
          ooxmlClient: OfficeExtension.ClientResult<string>;
        }> = [];

        for (let i = start; i < batchEnd; i++) {
          const p = paras.items[i];
          if (!(p.text || '').trim()) continue;
          const contentRange = p.getRange(Word.RangeLocation.content);
          const ooxmlClient = contentRange.getOoxml();
          nonEmptyEntries.push({ paragraph: p, contentRange, ooxmlClient });
        }

        if (nonEmptyEntries.length === 0) {
          return;
        }

        await context.sync();

        const transformedWrites: Array<{
          contentRange: Word.Range;
          ooxml: string;
          runsCount: number;
        }> = [];
        const fallbackJobs: Array<{
          paragraph: Word.Paragraph;
          replacements: Array<{ origText: string; convertedText: string; targetFont: string }>;
        }> = [];

        for (const entry of nonEmptyEntries) {
          const res = transformParagraphOoxml(entry.ooxmlClient.value, {
            direction: options.direction,
            targetFont: options.targetFont,
            keepEnglish: options.keepEnglish,
            detectWithoutFont: options.detectWithoutFont,
          });

          if (res.unsafeForOoxml && res.fallbackReplacements.length > 0) {
            fallbackJobs.push({
              paragraph: entry.paragraph,
              replacements: res.fallbackReplacements,
            });
          } else if (res.changed) {
            transformedWrites.push({
              contentRange: entry.contentRange,
              ooxml: res.ooxml,
              runsCount: res.convertedRuns,
            });
          }
        }

        if (transformedWrites.length > 0) {
          for (const write of transformedWrites) {
            write.contentRange.insertOoxml(write.ooxml, Word.InsertLocation.replace);
          }
          try {
            await context.sync();
            result.convertedParagraphs += transformedWrites.length;
            if (target.kind !== 'body') {
              result.headersFootersConverted += transformedWrites.length;
            }
            for (const w of transformedWrites) {
              result.convertedRuns += w.runsCount;
            }
          } catch {
            // If batch OOXML write fails due to an edge-case paragraph, retry item by item
            for (const write of transformedWrites) {
              try {
                write.contentRange.insertOoxml(write.ooxml, Word.InsertLocation.replace);
                await context.sync();
                result.convertedParagraphs += 1;
                result.convertedRuns += write.runsCount;
                if (target.kind !== 'body') {
                  result.headersFootersConverted += 1;
                }
              } catch {
                result.failedParagraphs += 1;
              }
            }
          }
        }

        for (const job of fallbackJobs) {
          try {
            const ok = await applyFallbackReplacements(context, job.paragraph, job.replacements);
            if (ok) {
              result.convertedParagraphs += 1;
              result.fallbackParagraphs += 1;
              result.convertedRuns += job.replacements.length;
              if (target.kind !== 'body') {
                result.headersFootersConverted += 1;
              }
            }
          } catch {
            result.failedParagraphs += 1;
          }
        }
      });

      processedSoFar += end - start;
      options.onProgress?.({
        sectionLabel: target.label,
        processed: Math.min(processedSoFar, result.totalParagraphs),
        total: result.totalParagraphs,
        convertedParagraphs: result.convertedParagraphs,
      });
    }
  }

  return result;
}
