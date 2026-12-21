function escapeHtml(text: string): string {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatInlineMarkdown(raw: string): string {
  // Escape first so arbitrary HTML cannot sneak in, then convert safe markdown markers
  let s = escapeHtml(raw);
  // Inline code
  s = s.replace(/`([^`]+)`/g, '<span style="font-family: Consolas, monospace; background:#f3f4f6; padding:1px 4px;">$1</span>');
  // Bold (**text** or __text__)
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/__([^_]+)__/g, '<strong>$1</strong>');
  // Italic (*text*)
  s = s.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>');
  return s;
}

function isTableDividerLine(line: string): boolean {
  const trimmed = line.trim();
  return /^\|?(\s*:?-{2,}:?\s*\|)+\s*:?-{2,}:?\s*\|?$/.test(trimmed);
}

function parseTableRow(line: string): string[] {
  let trimmed = line.trim();
  if (trimmed.startsWith('|')) trimmed = trimmed.slice(1);
  if (trimmed.endsWith('|')) trimmed = trimmed.slice(0, -1);
  return trimmed.split('|').map((c) => c.trim());
}

/**
 * Converts AI chat Markdown output into clean, HTML-escaped markup tailored for Word's insertHtml().
 */
export function renderChatMarkdownToWordHtml(markdown: string): string {
  const lines = String(markdown || '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n');

  const out: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Markdown table
    if (
      trimmed.includes('|') &&
      i + 1 < lines.length &&
      isTableDividerLine(lines[i + 1])
    ) {
      const headers = parseTableRow(trimmed);
      i += 2; // Skip header & divider
      const bodyRows: string[][] = [];
      while (i < lines.length && lines[i].trim().includes('|') && !isTableDividerLine(lines[i])) {
        bodyRows.push(parseTableRow(lines[i]));
        i++;
      }

      const ths = headers
        .map(
          (h) =>
            `<th style="border:1px solid #cbd5e1; padding:6px 8px; background:#f1f5f9; text-align:left; font-weight:700;">${formatInlineMarkdown(h)}</th>`
        )
        .join('');

      const trs = bodyRows
        .map((row) => {
          const tds = headers
            .map((_, idx) => {
              const cell = row[idx] || '';
              return `<td style="border:1px solid #cbd5e1; padding:6px 8px; vertical-align:top;">${formatInlineMarkdown(cell)}</td>`;
            })
            .join('');
          return `<tr>${tds}</tr>`;
        })
        .join('');

      out.push(
        `<table style="border-collapse:collapse; width:100%; margin:8px 0 12px 0; font-size:11pt;"><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table>`
      );
      continue;
    }

    // Headings
    const hMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (hMatch) {
      const level = hMatch[1].length;
      const fontSize = level === 1 ? '15pt' : level === 2 ? '13pt' : '11.5pt';
      out.push(
        `<p style="margin:10px 0 4px 0; font-size:${fontSize}; font-weight:700; line-height:1.4;">${formatInlineMarkdown(hMatch[2])}</p>`
      );
      i++;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,})$/.test(trimmed)) {
      out.push('<hr style="border:none; border-top:1px solid #cbd5e1; margin:8px 0;" />');
      i++;
      continue;
    }

    // Unordered list
    if (/^[-*•]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, ''));
        i++;
      }
      const lis = items
        .map((it) => `<li style="margin:3px 0; line-height:1.55;">${formatInlineMarkdown(it)}</li>`)
        .join('');
      out.push(`<ul style="margin:4px 0 10px 18px; padding:0;">${lis}</ul>`);
      continue;
    }

    // Ordered list
    if (/^\d+[.)]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+[.)]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+[.)]\s+/, ''));
        i++;
      }
      const lis = items
        .map((it) => `<li style="margin:3px 0; line-height:1.55;">${formatInlineMarkdown(it)}</li>`)
        .join('');
      out.push(`<ol style="margin:4px 0 10px 18px; padding:0;">${lis}</ol>`);
      continue;
    }

    // Normal paragraph (group soft lines unless blank or block marker)
    const paraLines: string[] = [trimmed];
    i++;
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^(#{1,3}\s+|[-*•]\s+|\d+[.)]\s+|-{3,}$|\*{3,}$)/.test(lines[i].trim()) &&
      !(lines[i].trim().includes('|') && i + 1 < lines.length && isTableDividerLine(lines[i + 1]))
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }

    out.push(
      `<p style="margin:0 0 8px 0; line-height:1.6;">${paraLines.map(formatInlineMarkdown).join('<br />')}</p>`
    );
  }

  return `<div style="font-family: inherit; font-size: 11pt;">${out.join('')}</div>`;
}

export function stripMarkdownToPlainText(markdown: string): string {
  return String(markdown || '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1$2')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^#{1,3}\s+/gm, '')
    .trim();
}
