function safeId(value) {
  return String(value || 'chapter').replace(/[^a-zA-Z0-9_-]/g, '-');
}

/**
 * ChapterHeader already renders the chapter <h1> (title + metadata). The systems
 * MDX chapters additionally open with a leading `# Title`, which duplicates it —
 * and the print rule `h1 { break-before: page }` then strands the header on its
 * own page. Remove that first content heading (the h1 immediately after the
 * chapter-header) from the HTML *source* so it is neither re-printed nor counted
 * toward the tagged-PDF outline. A chapter that doesn't repeat its title is left
 * unchanged (the leading element simply isn't an h1).
 */
export function stripRedundantChapterTitle(html) {
  if (typeof html !== 'string') return html;
  const marker = '</header>';
  const headerEnd = html.indexOf(marker);
  if (headerEnd === -1) return html;
  const cut = headerEnd + marker.length;
  const head = html.slice(0, cut);
  const rest = html.slice(cut).replace(/^\s*<h1\b[^>]*>[\s\S]*?<\/h1>/i, '');
  return head + rest;
}

/**
 * Scope Markdown-generated heading IDs inside the combined print document.
 * Semantic component IDs are deliberately left untouched; only h1–h6 IDs and
 * their local references are rewritten, so 32 concatenated chapters cannot
 * collide on shared heading slugs (or cross-link to the wrong chapter).
 */
export function namespacePrintHeadingIds(raw, prefix) {
  if (typeof raw !== 'string') return raw;

  const scopedPrefix = `${safeId(prefix)}--`;
  const headingIds = new Map();
  const headingRe = /<h([1-6])\b([^>]*?)\sid\s*=\s*(['"])([^'"]+)\3([^>]*)>/gi;

  let html = raw.replace(
    headingRe,
    (openTag, level, before, quote, id, after) => {
      const scoped = id.startsWith(scopedPrefix) ? id : `${scopedPrefix}${id}`;
      headingIds.set(id, scoped);
      return `<h${level}${before} id=${quote}${scoped}${quote}${after}>`;
    },
  );

  if (headingIds.size === 0) return html;

  html = html.replace(
    /(\shref\s*=\s*)(['"])#([^'"]+)\2/gi,
    (attribute, lead, quote, id) => {
      const scoped = headingIds.get(id);
      return scoped ? `${lead}${quote}#${scoped}${quote}` : attribute;
    },
  );

  html = html.replace(
    /(\saria-(?:labelledby|describedby)\s*=\s*)(['"])([^'"]*)\2/gi,
    (attribute, lead, quote, ids) => {
      const scoped = ids
        .split(/\s+/)
        .filter(Boolean)
        .map((id) => headingIds.get(id) ?? id)
        .join(' ');
      return `${lead}${quote}${scoped}${quote}`;
    },
  );

  return html;
}
