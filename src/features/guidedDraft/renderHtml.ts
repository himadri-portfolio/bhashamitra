// src/features/guidedDraft/renderHtml.ts

export type DraftBlock =
  | { type: 'title'; text: string }
  | { type: 'heading'; text: string; level?: 2 | 3 | 4 }
  | { type: 'meta'; key: string; value: string }
  | { type: 'paragraph'; text: string }
  | { type: 'bulletList'; items: string[] }
  | { type: 'closing'; text: string }
  | { type: 'signature'; lines: string[] };

const escapeHtml = (input: string): string => {
  return (input ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};

const nl2br = (text: string): string => {
  // Preserve line breaks inside a paragraph
  return escapeHtml(text).replace(/\n/g, '<br/>');
};

const safeArray = (v: any): string[] =>
  Array.isArray(v) ? v.map(x => String(x ?? '')).filter(Boolean) : [];

const blockToHtml = (block: DraftBlock): string => {
  switch (block.type) {
    case 'title': {
      const t = escapeHtml(block.text || '');
      if (!t) return '';
      return `<h3 style="margin:0 0 10px 0; font-weight:700;">${t}</h3>`;
    }

    case 'heading': {
      const level = block.level ?? 3;
      const tag = level === 2 ? 'h2' : level === 4 ? 'h4' : 'h3';
      const t = escapeHtml(block.text || '');
      if (!t) return '';
      return `<${tag} style="margin:12px 0 8px 0; font-weight:700;">${t}</${tag}>`;
    }

    case 'meta': {
      const k = escapeHtml(block.key || '');
      const v = nl2br(block.value || '');
      if (!k && !v) return '';
      // simple key-value line
      return `<p style="margin:0 0 6px 0;"><strong>${k}${k ? ':' : ''}</strong> ${v}</p>`;
    }

    case 'paragraph': {
      const t = (block.text || '').trim();
      if (!t) return '';
      return `<p style="margin:0 0 10px 0; line-height:1.45;">${nl2br(t)}</p>`;
    }

    case 'bulletList': {
      const items = safeArray(block.items)
        .map(it => it.trim())
        .filter(Boolean);

      if (items.length === 0) return '';
      const lis = items.map(it => `<li style="margin:0 0 4px 0;">${escapeHtml(it)}</li>`).join('');
      return `<ul style="margin:0 0 10px 18px; padding:0; line-height:1.45;">${lis}</ul>`;
    }

    case 'closing': {
      const t = (block.text || '').trim();
      if (!t) return '';
      return `<p style="margin:12px 0 6px 0; line-height:1.45;">${nl2br(t)}</p>`;
    }

    case 'signature': {
      const lines = safeArray(block.lines).map(l => l.trim()).filter(Boolean);
      if (lines.length === 0) return '';
      const ps = lines.map(l => `<p style="margin:0 0 4px 0;">${escapeHtml(l)}</p>`).join('');
      return `<div style="margin-top:6px;">${ps}</div>`;
    }

    default:
      return '';
  }
};

/**
 * Convert blocks -> SAFE HTML string for Word insertHtml.
 * - Wraps in a container div
 * - Escapes all text
 */
export const renderBlocksToHtml = (blocks: DraftBlock[]): string => {
  const safeBlocks = Array.isArray(blocks) ? blocks : [];
  const inner = safeBlocks.map(blockToHtml).filter(Boolean).join('');

  // A minimal wrapper; Word will import this HTML
  return `
<div style="font-family: inherit; font-size: 11pt;">
  ${inner}
</div>
`.trim();
};

/**
 * Optional: Convert blocks -> plain text (for Copy button).
 */
export const renderBlocksToPlainText = (blocks: DraftBlock[]): string => {
  const safeBlocks = Array.isArray(blocks) ? blocks : [];
  const out: string[] = [];

  for (const b of safeBlocks) {
    if (!b) continue;

    switch (b.type) {
      case 'title':
      case 'heading':
      case 'closing':
      case 'paragraph':
        if (b.text?.trim()) out.push(b.text.trim());
        break;

      case 'meta': {
        const k = (b.key || '').trim();
        const v = (b.value || '').trim();
        if (k || v) out.push(`${k}${k ? ': ' : ''}${v}`);
        break;
      }

      case 'bulletList': {
        const items = safeArray((b as any).items).map(s => s.trim()).filter(Boolean);
        items.forEach(it => out.push(`- ${it}`));
        break;
      }

      case 'signature': {
        const lines = safeArray((b as any).lines).map(s => s.trim()).filter(Boolean);
        out.push(...lines);
        break;
      }
    }
  }

  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
};