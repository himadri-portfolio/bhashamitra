import { detectEncoding, isBijoyFont, toBijoy, toUnicode } from '@kovapdf/bijoy-unicode';

export type ConversionDirection = 'b2u' | 'u2b';

export interface OoxmlTransformOptions {
  direction: ConversionDirection;
  targetFont: string;
  keepEnglish: boolean;
  detectWithoutFont?: boolean;
}

export interface TextReplacementPlan {
  origText: string;
  convertedText: string;
  targetFont: string;
}

export interface OoxmlTransformResult {
  changed: boolean;
  ooxml: string;
  convertedRuns: number;
  unsafeForOoxml: boolean;
  fallbackReplacements: TextReplacementPlan[];
}

interface FontSpec {
  ascii?: string;
  hAnsi?: string;
  cs?: string;
  eastAsia?: string;
}

interface StyleDef {
  basedOn?: string;
  fonts: FontSpec;
}

const W_NS = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const XML_NS = 'http://www.w3.org/XML/1998/namespace';
const PKG_NS = 'http://schemas.microsoft.com/office/2006/xmlPackage';

const HAS_UNICODE_BANGLA_RE = /[\u0980-\u09FF]/;
const LATIN_SEGMENT_RE = /[A-Za-z]+(?:[A-Za-z0-9.,:/_'-]*[A-Za-z0-9])?/g;
const PRESERVE_ATTR_EXCLUDED = new Set(['asciiTheme', 'hAnsiTheme', 'cstheme', 'eastAsiaTheme']);

const UNSAFE_REPLACE_TAGS = [
  'drawing',
  'pict',
  'object',
  'footnoteReference',
  'endnoteReference',
  'commentRangeStart',
  'commentRangeEnd',
];

function getDirectChildrenByTag(parent: Element, localName: string): Element[] {
  const out: Element[] = [];
  for (let i = 0; i < parent.childNodes.length; i++) {
    const child = parent.childNodes[i];
    if (child.nodeType === 1) {
      const el = child as Element;
      if (el.localName === localName && (!el.namespaceURI || el.namespaceURI === W_NS)) {
        out.push(el);
      }
    }
  }
  return out;
}

function getFirstDirectChild(parent: Element, localName: string): Element | null {
  for (let i = 0; i < parent.childNodes.length; i++) {
    const child = parent.childNodes[i];
    if (child.nodeType === 1) {
      const el = child as Element;
      if (el.localName === localName && (!el.namespaceURI || el.namespaceURI === W_NS)) {
        return el;
      }
    }
  }
  return null;
}

function getWAttr(el: Element, name: string): string {
  return (
    el.getAttributeNS(W_NS, name) ||
    el.getAttribute(`w:${name}`) ||
    el.getAttribute(name) ||
    ''
  ).trim();
}

function readFontsFromRPr(rPr: Element | null): FontSpec {
  if (!rPr) return {};
  const rFonts = getFirstDirectChild(rPr, 'rFonts');
  if (!rFonts) return {};
  return {
    ascii: getWAttr(rFonts, 'ascii') || undefined,
    hAnsi: getWAttr(rFonts, 'hAnsi') || undefined,
    cs: getWAttr(rFonts, 'cs') || undefined,
    eastAsia: getWAttr(rFonts, 'eastAsia') || undefined,
  };
}

function mergeFonts(...layers: FontSpec[]): FontSpec {
  const result: FontSpec = {};
  for (const layer of layers) {
    if (!result.ascii && layer.ascii) result.ascii = layer.ascii;
    if (!result.hAnsi && layer.hAnsi) result.hAnsi = layer.hAnsi;
    if (!result.cs && layer.cs) result.cs = layer.cs;
    if (!result.eastAsia && layer.eastAsia) result.eastAsia = layer.eastAsia;
  }
  return result;
}

function findPkgPartXmlData(doc: Document, partName: string): Element | null {
  const parts = doc.getElementsByTagNameNS(PKG_NS, 'part');
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    const name = part.getAttributeNS(PKG_NS, 'name') || part.getAttribute('pkg:name') || part.getAttribute('name') || '';
    if (name === partName) {
      for (let j = 0; j < part.childNodes.length; j++) {
        const ch = part.childNodes[j];
        if (ch.nodeType === 1 && (ch as Element).localName === 'xmlData') {
          return ch as Element;
        }
      }
    }
  }
  return null;
}

function buildStyleContext(doc: Document): {
  docDefaults: FontSpec;
  resolveStyle: (styleId: string) => FontSpec;
} {
  const stylesXmlData = findPkgPartXmlData(doc, '/word/styles.xml');
  if (!stylesXmlData) {
    return { docDefaults: {}, resolveStyle: () => ({}) };
  }

  let docDefaults: FontSpec = {};
  const styleMap = new Map<string, StyleDef>();

  const stylesRoot = getFirstDirectChild(stylesXmlData, 'styles');
  if (stylesRoot) {
    const ddEl = getFirstDirectChild(stylesRoot, 'docDefaults');
    if (ddEl) {
      const rPrDefault = getFirstDirectChild(ddEl, 'rPrDefault');
      const rPr = rPrDefault ? getFirstDirectChild(rPrDefault, 'rPr') : null;
      docDefaults = readFontsFromRPr(rPr);
    }

    const styles = getDirectChildrenByTag(stylesRoot, 'style');
    for (const st of styles) {
      const styleId = getWAttr(st, 'styleId');
      if (!styleId) continue;
      const basedOnEl = getFirstDirectChild(st, 'basedOn');
      const basedOn = basedOnEl ? getWAttr(basedOnEl, 'val') : undefined;
      const rPr = getFirstDirectChild(st, 'rPr');
      styleMap.set(styleId, { basedOn, fonts: readFontsFromRPr(rPr) });
    }
  }

  const resolveStyle = (styleId: string, visited = new Set<string>()): FontSpec => {
    if (!styleId || visited.has(styleId)) return {};
    visited.add(styleId);
    const def = styleMap.get(styleId);
    if (!def) return {};
    const parent = def.basedOn ? resolveStyle(def.basedOn, visited) : {};
    return mergeFonts(def.fonts, parent);
  };

  return { docDefaults, resolveStyle };
}

function isPureTextRun(run: Element): boolean {
  let hasT = false;
  for (let i = 0; i < run.childNodes.length; i++) {
    const ch = run.childNodes[i];
    if (ch.nodeType !== 1) continue;
    const el = ch as Element;
    if (el.localName === 'rPr') continue;
    if (el.localName === 't') {
      hasT = true;
      continue;
    }
    return false;
  }
  return hasT;
}

function getRunPlainText(run: Element): string {
  const tNodes = getDirectChildrenByTag(run, 't');
  let out = '';
  for (const t of tNodes) {
    out += t.textContent || '';
  }
  return out;
}

function getFormattingSignature(run: Element): string {
  const rPr = getFirstDirectChild(run, 'rPr');
  if (!rPr) return '';
  const parts: string[] = [];
  for (let i = 0; i < rPr.childNodes.length; i++) {
    const ch = rPr.childNodes[i];
    if (ch.nodeType !== 1) continue;
    const el = ch as Element;
    const tag = el.localName;
    if (tag === 'rFonts' || tag === 'lang') continue;
    const attrs: string[] = [];
    for (let a = 0; a < el.attributes.length; a++) {
      const attr = el.attributes[a];
      if (!attr.localName.startsWith('rsid')) {
        attrs.push(`${attr.localName}=${attr.value}`);
      }
    }
    attrs.sort();
    parts.push(`${tag}(${attrs.join(',')})`);
  }
  return parts.join('|');
}

function setRunFont(doc: Document, run: Element, fontName: string): void {
  let rPr = getFirstDirectChild(run, 'rPr');
  if (!rPr) {
    rPr = doc.createElementNS(W_NS, 'w:rPr');
    run.insertBefore(rPr, run.firstChild);
  }
  let rFonts = getFirstDirectChild(rPr, 'rFonts');
  if (!rFonts) {
    rFonts = doc.createElementNS(W_NS, 'w:rFonts');
    rPr.insertBefore(rFonts, rPr.firstChild);
  }
  // Remove theme font overrides so Word honors the explicit Bangla font
  for (let a = rFonts.attributes.length - 1; a >= 0; a--) {
    const attr = rFonts.attributes[a];
    if (PRESERVE_ATTR_EXCLUDED.has(attr.localName)) {
      rFonts.removeAttributeNode(attr);
    }
  }
  rFonts.setAttributeNS(W_NS, 'w:ascii', fontName);
  rFonts.setAttributeNS(W_NS, 'w:hAnsi', fontName);
  rFonts.setAttributeNS(W_NS, 'w:cs', fontName);
  rFonts.setAttributeNS(W_NS, 'w:eastAsia', fontName);
}

function setSingleRunText(doc: Document, run: Element, text: string): void {
  const existingT = getDirectChildrenByTag(run, 't');
  for (let i = existingT.length - 1; i >= 1; i--) {
    run.removeChild(existingT[i]);
  }
  let tEl = existingT[0];
  if (!tEl) {
    tEl = doc.createElementNS(W_NS, 'w:t');
    run.appendChild(tEl);
  }
  tEl.setAttributeNS(XML_NS, 'xml:space', 'preserve');
  tEl.textContent = text;
}

function splitMixedUnicodeAndLatin(text: string): Array<{ text: string; isLatin: boolean }> {
  const chunks: Array<{ text: string; isLatin: boolean }> = [];
  LATIN_SEGMENT_RE.lastIndex = 0;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = LATIN_SEGMENT_RE.exec(text)) !== null) {
    if (match.index > lastIndex) {
      chunks.push({ text: text.slice(lastIndex, match.index), isLatin: false });
    }
    chunks.push({ text: match[0], isLatin: true });
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < text.length) {
    chunks.push({ text: text.slice(lastIndex), isLatin: false });
  }
  return chunks;
}

function shouldConvertRunB2U(
  text: string,
  effectiveFonts: FontSpec,
  detectWithoutFont: boolean
): boolean {
  if (!text.trim()) return false;
  const ansiFont = effectiveFonts.ascii || effectiveFonts.hAnsi || effectiveFonts.cs || '';
  if (isBijoyFont(ansiFont)) {
    return true;
  }
  if (detectWithoutFont && !HAS_UNICODE_BANGLA_RE.test(text) && text.trim().length >= 3) {
    return detectEncoding(text).kind === 'bijoy';
  }
  return false;
}

function hasUnsafeComplexElements(root: Element): boolean {
  for (const tag of UNSAFE_REPLACE_TAGS) {
    if (root.getElementsByTagNameNS(W_NS, tag).length > 0) {
      return true;
    }
  }
  return false;
}

export function transformParagraphOoxml(
  ooxml: string,
  options: OoxmlTransformOptions
): OoxmlTransformResult {
  const parser = new DOMParser();
  const doc = parser.parseFromString(ooxml, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length > 0) {
    return { changed: false, ooxml, convertedRuns: 0, unsafeForOoxml: false, fallbackReplacements: [] };
  }

  const docXmlData = findPkgPartXmlData(doc, '/word/document.xml');
  if (!docXmlData) {
    return { changed: false, ooxml, convertedRuns: 0, unsafeForOoxml: false, fallbackReplacements: [] };
  }

  const documentEl = getFirstDirectChild(docXmlData, 'document');
  const bodyEl = documentEl ? getFirstDirectChild(documentEl, 'body') : null;
  if (!bodyEl) {
    return { changed: false, ooxml, convertedRuns: 0, unsafeForOoxml: false, fallbackReplacements: [] };
  }

  const { docDefaults, resolveStyle } = buildStyleContext(doc);
  const unsafe = hasUnsafeComplexElements(bodyEl);
  const fallbackReplacements: TextReplacementPlan[] = [];
  let convertedRuns = 0;

  const paragraphs = bodyEl.getElementsByTagNameNS(W_NS, 'p');

  for (let pIdx = 0; pIdx < paragraphs.length; pIdx++) {
    const p = paragraphs[pIdx];
    const pPr = getFirstDirectChild(p, 'pPr');
    const pStyleEl = pPr ? getFirstDirectChild(pPr, 'pStyle') : null;
    const pStyleFonts = pStyleEl ? resolveStyle(getWAttr(pStyleEl, 'val')) : {};
    const pPrRPr = pPr ? getFirstDirectChild(pPr, 'rPr') : null;
    const pDirectFonts = readFontsFromRPr(pPrRPr);

    // Collect parent containers of <w:r> inside this paragraph (the <w:p> itself, plus <w:hyperlink> or <w:ins>)
    const containers: Element[] = [p];
    for (let i = 0; i < p.childNodes.length; i++) {
      const ch = p.childNodes[i];
      if (ch.nodeType !== 1) continue;
      const el = ch as Element;
      if (el.localName === 'hyperlink' || el.localName === 'ins') {
        containers.push(el);
      }
    }

    let paraConverted = false;

    for (const container of containers) {
      let inFieldInstr = false;

      if (options.direction === 'b2u') {
        // Walk children, merge consecutive pure-text Bijoy runs with identical formatting so pre-kars never split
        let idx = 0;
        while (idx < container.childNodes.length) {
          const node = container.childNodes[idx];
          if (node.nodeType !== 1 || (node as Element).localName !== 'r') {
            idx++;
            continue;
          }
          const run = node as Element;

          // Track complex fields (<w:fldChar> begin -> separate -> end)
          const fldChars = run.getElementsByTagNameNS(W_NS, 'fldChar');
          for (let f = 0; f < fldChars.length; f++) {
            const ft = getWAttr(fldChars[f], 'fldCharType');
            if (ft === 'begin') inFieldInstr = true;
            else if (ft === 'separate' || ft === 'end') inFieldInstr = false;
          }
          if (inFieldInstr || run.getElementsByTagNameNS(W_NS, 'instrText').length > 0) {
            idx++;
            continue;
          }

          const rPr = getFirstDirectChild(run, 'rPr');
          const rStyleEl = rPr ? getFirstDirectChild(rPr, 'rStyle') : null;
          const charStyleFonts = rStyleEl ? resolveStyle(getWAttr(rStyleEl, 'val')) : {};
          const runFonts = readFontsFromRPr(rPr);
          const effectiveFonts = mergeFonts(runFonts, charStyleFonts, pDirectFonts, pStyleFonts, docDefaults);

          if (!isPureTextRun(run)) {
            // Non-pure run (contains <w:br/>, <w:tab/>, etc.): convert inner <w:t> elements individually if Bijoy
            const tNodes = getDirectChildrenByTag(run, 't');
            let runChanged = false;
            for (const tNode of tNodes) {
              const raw = tNode.textContent || '';
              if (!shouldConvertRunB2U(raw, effectiveFonts, Boolean(options.detectWithoutFont))) continue;
              const converted = toUnicode(raw, { keepEnglish: options.keepEnglish });
              if (unsafe) {
                if (converted !== raw) {
                  fallbackReplacements.push({
                    origText: raw,
                    convertedText: converted,
                    targetFont: options.targetFont,
                  });
                }
              } else {
                tNode.setAttributeNS(XML_NS, 'xml:space', 'preserve');
                tNode.textContent = converted;
                runChanged = true;
              }
            }
            if (runChanged) {
              setRunFont(doc, run, options.targetFont);
              convertedRuns++;
              paraConverted = true;
            }
            idx++;
            continue;
          }

          const firstText = getRunPlainText(run);
          if (!shouldConvertRunB2U(firstText, effectiveFonts, Boolean(options.detectWithoutFont))) {
            idx++;
            continue;
          }

          // Gather contiguous convertible pure-text <w:r> siblings with same visible formatting
          const baseSig = getFormattingSignature(run);
          const group: Element[] = [run];
          let mergedText = firstText;

          let look = idx + 1;
          while (look < container.childNodes.length) {
            const nextNode = container.childNodes[look];
            if (nextNode.nodeType === 3 && !(nextNode.textContent || '').trim()) {
              // Skip insignificant XML whitespace nodes between runs
              look++;
              continue;
            }
            if (nextNode.nodeType !== 1 || (nextNode as Element).localName !== 'r') break;
            const nextRun = nextNode as Element;
            if (
              nextRun.getElementsByTagNameNS(W_NS, 'fldChar').length > 0 ||
              nextRun.getElementsByTagNameNS(W_NS, 'instrText').length > 0 ||
              !isPureTextRun(nextRun)
            ) {
              break;
            }
            const nextRPr = getFirstDirectChild(nextRun, 'rPr');
            const nextRStyle = nextRPr ? getFirstDirectChild(nextRPr, 'rStyle') : null;
            const nextFonts = mergeFonts(
              readFontsFromRPr(nextRPr),
              nextRStyle ? resolveStyle(getWAttr(nextRStyle, 'val')) : {},
              pDirectFonts,
              pStyleFonts,
              docDefaults
            );
            const nextText = getRunPlainText(nextRun);
            if (
              getFormattingSignature(nextRun) !== baseSig ||
              !shouldConvertRunB2U(nextText, nextFonts, Boolean(options.detectWithoutFont))
            ) {
              break;
            }
            group.push(nextRun);
            mergedText += nextText;
            look++;
          }

          const converted = toUnicode(mergedText, { keepEnglish: options.keepEnglish });
          const ansiFont = effectiveFonts.ascii || effectiveFonts.hAnsi || effectiveFonts.cs || '';
          const fontNeedsFix = isBijoyFont(ansiFont) && ansiFont.toLowerCase() !== options.targetFont.toLowerCase();

          let removedSiblings = false;
          if (converted !== mergedText || fontNeedsFix) {
            if (unsafe) {
              fallbackReplacements.push({
                origText: mergedText,
                convertedText: converted,
                targetFont: options.targetFont,
              });
            } else {
              setSingleRunText(doc, run, converted);
              setRunFont(doc, run, options.targetFont);
              for (let g = 1; g < group.length; g++) {
                container.removeChild(group[g]);
              }
              removedSiblings = group.length > 1;
              convertedRuns++;
              paraConverted = true;
            }
          }
          idx = removedSiblings ? idx + 1 : look;
        }
      } else {
        // u2b: Unicode -> Bijoy
        const childrenSnapshot = Array.from(container.childNodes);
        for (const node of childrenSnapshot) {
          if (node.nodeType !== 1 || (node as Element).localName !== 'r') continue;
          const run = node as Element;

          const fldChars = run.getElementsByTagNameNS(W_NS, 'fldChar');
          for (let f = 0; f < fldChars.length; f++) {
            const ft = getWAttr(fldChars[f], 'fldCharType');
            if (ft === 'begin') inFieldInstr = true;
            else if (ft === 'separate' || ft === 'end') inFieldInstr = false;
          }
          if (inFieldInstr || run.getElementsByTagNameNS(W_NS, 'instrText').length > 0) continue;

          if (!isPureTextRun(run)) {
            const tNodes = getDirectChildrenByTag(run, 't');
            let runChanged = false;
            for (const tNode of tNodes) {
              const raw = tNode.textContent || '';
              if (!HAS_UNICODE_BANGLA_RE.test(raw)) continue;
              const converted = toBijoy(raw);
              if (unsafe) {
                if (converted !== raw) {
                  fallbackReplacements.push({
                    origText: raw,
                    convertedText: converted,
                    targetFont: options.targetFont,
                  });
                }
              } else {
                tNode.setAttributeNS(XML_NS, 'xml:space', 'preserve');
                tNode.textContent = converted;
                runChanged = true;
              }
            }
            if (runChanged) {
              setRunFont(doc, run, options.targetFont);
              convertedRuns++;
              paraConverted = true;
            }
            continue;
          }

          const raw = getRunPlainText(run);
          if (!HAS_UNICODE_BANGLA_RE.test(raw)) continue;

          if (unsafe) {
            const converted = toBijoy(raw);
            if (converted !== raw) {
              fallbackReplacements.push({
                origText: raw,
                convertedText: converted,
                targetFont: options.targetFont,
              });
            }
            continue;
          }

          const chunks = splitMixedUnicodeAndLatin(raw);
          const hasMixedLatin = chunks.some((c) => c.isLatin) && chunks.some((c) => !c.isLatin);

          if (!hasMixedLatin) {
            setSingleRunText(doc, run, toBijoy(raw));
            setRunFont(doc, run, options.targetFont);
            convertedRuns++;
            paraConverted = true;
          } else {
            // Preserve English segments in original English font while converting Bangla chunks to SutonnyMJ
            const parentNode = run.parentNode;
            if (!parentNode) continue;
            for (const chunk of chunks) {
              if (!chunk.text) continue;
              const clone = run.cloneNode(true) as Element;
              if (chunk.isLatin) {
                setSingleRunText(doc, clone, chunk.text);
              } else {
                setSingleRunText(doc, clone, toBijoy(chunk.text));
                setRunFont(doc, clone, options.targetFont);
              }
              parentNode.insertBefore(clone, run);
            }
            parentNode.removeChild(run);
            convertedRuns++;
            paraConverted = true;
          }
        }
      }
    }

    if (paraConverted && !unsafe && options.direction === 'b2u' && pPrRPr) {
      const pFonts = readFontsFromRPr(pPrRPr);
      const pAnsi = pFonts.ascii || pFonts.hAnsi || pFonts.cs || '';
      if (isBijoyFont(pAnsi)) {
        const fakeRunFonts = getFirstDirectChild(pPrRPr, 'rFonts');
        if (fakeRunFonts) {
          for (let a = fakeRunFonts.attributes.length - 1; a >= 0; a--) {
            const attr = fakeRunFonts.attributes[a];
            if (PRESERVE_ATTR_EXCLUDED.has(attr.localName)) {
              fakeRunFonts.removeAttributeNode(attr);
            }
          }
          fakeRunFonts.setAttributeNS(W_NS, 'w:ascii', options.targetFont);
          fakeRunFonts.setAttributeNS(W_NS, 'w:hAnsi', options.targetFont);
          fakeRunFonts.setAttributeNS(W_NS, 'w:cs', options.targetFont);
          fakeRunFonts.setAttributeNS(W_NS, 'w:eastAsia', options.targetFont);
        }
      }
    }
  }

  if (unsafe) {
    return {
      changed: false,
      ooxml,
      convertedRuns: fallbackReplacements.length,
      unsafeForOoxml: fallbackReplacements.length > 0,
      fallbackReplacements,
    };
  }

  if (convertedRuns === 0) {
    return { changed: false, ooxml, convertedRuns: 0, unsafeForOoxml: false, fallbackReplacements: [] };
  }

  const serialized = new XMLSerializer().serializeToString(doc);
  return {
    changed: true,
    ooxml: serialized,
    convertedRuns,
    unsafeForOoxml: false,
    fallbackReplacements: [],
  };
}
