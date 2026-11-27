import { sanitizeSlug, stripInlineMarkdown } from './validation';

export type ArticleBlock =
  | { type: 'heading'; level: 1 | 2 | 3 | 4; text: string; id: string }
  | { type: 'image'; url: string; alt: string; caption?: string }
  | { type: 'quote'; text: string }
  | { type: 'callout'; title?: string; text: string }
  | { type: 'list'; ordered: boolean; items: string[] }
  | { type: 'divider' }
  | { type: 'paragraph'; text: string };

export type InlineSegment =
  | { type: 'text'; text: string }
  | { type: 'bold'; text: string }
  | { type: 'italic'; text: string }
  | { type: 'code'; text: string }
  | { type: 'link'; text: string; href: string };

const IMAGE_LINE_RE = /^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)$/;

export function isSafeArticleHref(href: string): boolean {
  const trimmed = href.trim();
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('#')
  );
}

export function isSafeMediaUrl(url: string): boolean {
  const trimmed = url.trim();
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('data:image/')
  );
}

export function parseImageToken(line: string): {
  url: string;
  alt: string;
  caption?: string;
} | null {
  const match = line.trim().match(IMAGE_LINE_RE);
  if (!match) return null;
  const rawAlt = match[1].trim();
  const url = match[2].trim();
  const titleAttr = match[3]?.trim();
  if (!isSafeMediaUrl(url)) return null;

  const pipeIdx = rawAlt.indexOf('|');
  if (pipeIdx !== -1) {
    const alt = rawAlt.slice(0, pipeIdx).trim() || 'Illustration éditoriale';
    const caption = rawAlt.slice(pipeIdx + 1).trim() || titleAttr;
    return { url, alt, caption: caption || undefined };
  }
  return {
    url,
    alt: rawAlt || 'Illustration éditoriale',
    caption: titleAttr || undefined,
  };
}

export function parseArticleBlocks(content: string): ArticleBlock[] {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: ArticleBlock[] = [];
  const seenHeadingIds = new Map<string, number>();
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const line = rawLine.trim();

    if (!line) {
      i += 1;
      continue;
    }

    // Callout container :::encadre ... :::
    if (line.startsWith(':::')) {
      const titleRaw = line.slice(3).trim();
      const title =
        titleRaw && titleRaw.toLowerCase() !== 'encadre'
          ? titleRaw.replace(/^encadre\s*/i, '').trim()
          : undefined;
      i += 1;
      const bodyLines: string[] = [];
      while (i < lines.length && lines[i].trim() !== ':::') {
        bodyLines.push(lines[i].trim());
        i += 1;
      }
      if (i < lines.length && lines[i].trim() === ':::') {
        i += 1;
      }
      const text = bodyLines.filter(Boolean).join(' ');
      if (text || title) {
        blocks.push({ type: 'callout', title, text });
      }
      continue;
    }

    // Divider
    if (/^(-{3,}|\*{3,})$/.test(line)) {
      blocks.push({ type: 'divider' });
      i += 1;
      continue;
    }

    // Headings H1 - H4
    const headingMatch = line.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length as 1 | 2 | 3 | 4;
      const text = headingMatch[2].trim();
      const baseId = sanitizeSlug(stripInlineMarkdown(text)) || 'section';
      const count = (seenHeadingIds.get(baseId) || 0) + 1;
      seenHeadingIds.set(baseId, count);
      const id = count === 1 ? baseId : `${baseId}-${count}`;
      blocks.push({
        type: 'heading',
        level,
        text,
        id,
      });
      i += 1;
      continue;
    }

    // Standalone image line
    const img = parseImageToken(line);
    if (img) {
      blocks.push({
        type: 'image',
        url: img.url,
        alt: img.alt,
        caption: img.caption,
      });
      i += 1;
      continue;
    }

    // Blockquote (> ...)
    if (line.startsWith('> ')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('> ')) {
        quoteLines.push(lines[i].trim().slice(2).trim());
        i += 1;
      }
      blocks.push({ type: 'quote', text: quoteLines.join(' ') });
      continue;
    }

    // Unordered list (- or *)
    if (/^[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, '').trim());
        i += 1;
      }
      blocks.push({ type: 'list', ordered: false, items });
      continue;
    }

    // Ordered list (1. 2. ...)
    if (/^\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, '').trim());
        i += 1;
      }
      blocks.push({ type: 'list', ordered: true, items });
      continue;
    }

    // Paragraph (consume until blank line or block starter)
    const paraLines: string[] = [];
    while (i < lines.length) {
      const cur = lines[i].trim();
      if (
        !cur ||
        cur.startsWith(':::') ||
        /^(-{3,}|\*{3,})$/.test(cur) ||
        /^(#{1,4})\s+/.test(cur) ||
        IMAGE_LINE_RE.test(cur) ||
        cur.startsWith('> ') ||
        /^[-*]\s+/.test(cur) ||
        /^\d+\.\s+/.test(cur)
      ) {
        break;
      }
      paraLines.push(cur);
      i += 1;
    }
    if (paraLines.length > 0) {
      blocks.push({ type: 'paragraph', text: paraLines.join(' ') });
    }
  }

  return blocks;
}

export function parseInlineMarkdown(text: string): InlineSegment[] {
  const segments: InlineSegment[] = [];
  const tokenRe =
    /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)\s]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRe.exec(text)) !== null) {
    if (match.index > lastIndex) {
      segments.push({
        type: 'text',
        text: text.slice(lastIndex, match.index),
      });
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      segments.push({ type: 'bold', text: token.slice(2, -2) });
    } else if (token.startsWith('*') && token.endsWith('*')) {
      segments.push({ type: 'italic', text: token.slice(1, -1) });
    } else if (token.startsWith('`') && token.endsWith('`')) {
      segments.push({ type: 'code', text: token.slice(1, -1) });
    } else if (token.startsWith('[')) {
      const linkMatch = token.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
      if (linkMatch && isSafeArticleHref(linkMatch[2])) {
        segments.push({
          type: 'link',
          text: linkMatch[1],
          href: linkMatch[2].trim(),
        });
      } else {
        segments.push({ type: 'text', text: token });
      }
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    segments.push({ type: 'text', text: text.slice(lastIndex) });
  }

  return segments.length > 0 ? segments : [{ type: 'text', text }];
}

export function countArticleWords(content: string): number {
  const cleaned = content
    .replace(/!\[[^\]]*\]\([^)]+\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/:::[a-zA-Z0-9_-]*/g, ' ')
    .replace(/[#*_`>-]/g, ' ')
    .trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

export function countArticleMetrics(content: string): {
  words: number;
  headings: number;
  images: number;
} {
  const blocks = parseArticleBlocks(content);
  return {
    words: countArticleWords(content),
    headings: blocks.filter((b) => b.type === 'heading').length,
    images: blocks.filter((b) => b.type === 'image').length,
  };
}

export type EditorInsertAction =
  | 'h1'
  | 'h2'
  | 'h3'
  | 'h4'
  | 'bold'
  | 'italic'
  | 'link'
  | 'quote'
  | 'ul'
  | 'ol'
  | 'callout'
  | 'divider';

export function applyEditorFormatting(
  value: string,
  selStart: number,
  selEnd: number,
  action: EditorInsertAction
): {
  nextValue: string;
  nextSelectionStart: number;
  nextSelectionEnd: number;
} {
  const start = Math.max(0, Math.min(selStart, value.length));
  const end = Math.max(start, Math.min(selEnd, value.length));
  const selected = value.slice(start, end);
  const before = value.slice(0, start);
  const after = value.slice(end);

  const ensureBlockPadding = (snippet: string) => {
    const prefix =
      before.length === 0 || before.endsWith('\n\n')
        ? ''
        : before.endsWith('\n')
        ? '\n'
        : '\n\n';
    const suffix =
      after.length === 0 || after.startsWith('\n\n')
        ? ''
        : after.startsWith('\n')
        ? '\n'
        : '\n\n';
    const nextValue = `${before}${prefix}${snippet}${suffix}${after}`;
    const cursorPos = before.length + prefix.length + snippet.length;
    return { nextValue, cursorStart: before.length + prefix.length, cursorEnd: cursorPos };
  };

  switch (action) {
    case 'bold': {
      const inner = selected || 'texte en gras';
      const replacement = `**${inner}**`;
      return {
        nextValue: `${before}${replacement}${after}`,
        nextSelectionStart: before.length + 2,
        nextSelectionEnd: before.length + 2 + inner.length,
      };
    }
    case 'italic': {
      const inner = selected || 'texte en italique';
      const replacement = `*${inner}*`;
      return {
        nextValue: `${before}${replacement}${after}`,
        nextSelectionStart: before.length + 1,
        nextSelectionEnd: before.length + 1 + inner.length,
      };
    }
    case 'link': {
      const label = selected || 'texte du lien';
      const replacement = `[${label}](https://alliage.net)`;
      return {
        nextValue: `${before}${replacement}${after}`,
        nextSelectionStart: before.length + label.length + 3,
        nextSelectionEnd: before.length + replacement.length - 1,
      };
    }
    case 'h1': {
      const label = selected || 'Grand titre de section';
      const res = ensureBlockPadding(`# ${label}`);
      return {
        nextValue: res.nextValue,
        nextSelectionStart: res.cursorStart + 2,
        nextSelectionEnd: res.cursorEnd,
      };
    }
    case 'h2': {
      const label = selected || 'Titre de section';
      const res = ensureBlockPadding(`## ${label}`);
      return {
        nextValue: res.nextValue,
        nextSelectionStart: res.cursorStart + 3,
        nextSelectionEnd: res.cursorEnd,
      };
    }
    case 'h3': {
      const label = selected || 'Sous-titre';
      const res = ensureBlockPadding(`### ${label}`);
      return {
        nextValue: res.nextValue,
        nextSelectionStart: res.cursorStart + 4,
        nextSelectionEnd: res.cursorEnd,
      };
    }
    case 'h4': {
      const label = selected || 'Intertitre';
      const res = ensureBlockPadding(`#### ${label}`);
      return {
        nextValue: res.nextValue,
        nextSelectionStart: res.cursorStart + 5,
        nextSelectionEnd: res.cursorEnd,
      };
    }
    case 'quote': {
      const label = selected || 'Citation institutionnelle ou propos d’un membre.';
      const res = ensureBlockPadding(`> ${label}`);
      return {
        nextValue: res.nextValue,
        nextSelectionStart: res.cursorStart + 2,
        nextSelectionEnd: res.cursorEnd,
      };
    }
    case 'ul': {
      const items = selected
        ? selected
            .split('\n')
            .map((l) => `- ${l.replace(/^[-*]\s+/, '')}`)
            .join('\n')
        : '- Premier point clé\n- Deuxième point clé';
      const res = ensureBlockPadding(items);
      return {
        nextValue: res.nextValue,
        nextSelectionStart: res.cursorStart,
        nextSelectionEnd: res.cursorEnd,
      };
    }
    case 'ol': {
      const items = selected
        ? selected
            .split('\n')
            .map((l, idx) => `${idx + 1}. ${l.replace(/^\d+\.\s+/, '')}`)
            .join('\n')
        : '1. Première étape\n2. Deuxième étape';
      const res = ensureBlockPadding(items);
      return {
        nextValue: res.nextValue,
        nextSelectionStart: res.cursorStart,
        nextSelectionEnd: res.cursorEnd,
      };
    }
    case 'callout': {
      const body =
        selected ||
        'Point clé à retenir pour la coopération franco-marocaine.';
      const snippet = `:::encadre À retenir\n${body}\n:::`;
      const res = ensureBlockPadding(snippet);
      return {
        nextValue: res.nextValue,
        nextSelectionStart: res.cursorStart,
        nextSelectionEnd: res.cursorEnd,
      };
    }
    case 'divider': {
      const res = ensureBlockPadding('---');
      return {
        nextValue: res.nextValue,
        nextSelectionStart: res.cursorEnd,
        nextSelectionEnd: res.cursorEnd,
      };
    }
  }
}

export function insertImageMarkdown(
  value: string,
  selStart: number,
  selEnd: number,
  image: { url: string; alt: string; caption?: string }
): {
  nextValue: string;
  nextSelectionStart: number;
  nextSelectionEnd: number;
} {
  const start = Math.max(0, Math.min(selStart, value.length));
  const end = Math.max(start, Math.min(selEnd, value.length));
  const before = value.slice(0, start);
  const after = value.slice(end);
  const altClean = image.alt.trim().replace(/[|\]]/g, '') || 'Illustration';
  const captionClean = image.caption?.trim().replace(/\]/g, '');
  const altPart = captionClean ? `${altClean}|${captionClean}` : altClean;
  const snippet = `![${altPart}](${image.url.trim()})`;
  const prefix =
    before.length === 0 || before.endsWith('\n\n')
      ? ''
      : before.endsWith('\n')
      ? '\n'
      : '\n\n';
  const suffix =
    after.length === 0 || after.startsWith('\n\n')
      ? ''
      : after.startsWith('\n')
      ? '\n'
      : '\n\n';
  const nextValue = `${before}${prefix}${snippet}${suffix}${after}`;
  const pos = before.length + prefix.length + snippet.length;
  return { nextValue, nextSelectionStart: pos, nextSelectionEnd: pos };
}
