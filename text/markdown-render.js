import { getDefaults, lexer } from './markdown.js';

const namedEntities = new Map([
  ['amp', '&'], ['apos', "'"], ['quot', '"'], ['lt', '<'], ['gt', '>'],
  ['nbsp', '\u00A0'], ['ensp', '\u2002'], ['emsp', '\u2003'],
  ['copy', '©'], ['reg', '®'], ['trade', '™'],
  ['ndash', '–'], ['mdash', '—'], ['hellip', '…'],
  ['lsquo', '‘'], ['rsquo', '’'], ['ldquo', '“'], ['rdquo', '”'],
]);

// Marked 4 escapes some token text for its HTML renderer. Undo that layer once
// for text children, without passing user content through an HTML parser.
function textValue(value, { code = false } = {}) {
  return value.replace(/&(#(?:x[\da-f]{1,6}|\d{1,7})|[a-z][a-z0-9]*);/gi, (match, entity) => {
    const name = entity.toLowerCase();
    if (code) return ['amp', 'lt', 'gt', 'quot', '#39'].includes(name)
      ? (name === '#39' ? "'" : namedEntities.get(name)) : match;
    if (!name.startsWith('#')) return namedEntities.get(name) ?? match;
    const hex = name[1] === 'x';
    const point = parseInt(name.slice(hex ? 2 : 1), hex ? 16 : 10);
    return point === 0 || point > 0x10ffff || (point >= 0xd800 && point <= 0xdfff)
      ? '\uFFFD' : String.fromCodePoint(point);
  });
}

function httpLink(value) {
  const destination = textValue(value);
  if (!/^https?:\/\/[^/\\\s]/i.test(destination)) return null;
  try {
    const url = new URL(destination);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
}

/**
 * Render Markdown as text and allowlisted elements via h(tag, props, ...children).
 * The factory must treat strings as text (for example, Preact's h).
 * Raw HTML stays text; Markdown images are click-only links, not network loads.
 * For the legacy HTML output, use parse() from markdown.js instead.
 */
export function renderMarkdown(source, h) {
  if (typeof source !== 'string' || !source) return [];
  // Reuse Marked's parser without inheriting global extensions or renderer options.
  // A pathological input should still be readable as plain text.
  if (source.length > 100_000) return [source];
  let tokens;
  try {
    tokens = lexer(source, getDefaults());
  } catch {
    return [source];
  }

  const render = (nodes, depth = 0, inline = false, linked = false) => nodes.flatMap(token => {
    if (depth >= 64) return token.raw ?? token.text ?? '';
    const child = (items, isInline = inline, insideLink = linked) =>
      render(items ?? [], depth + 1, isInline, insideLink);
    const align = index => {
      const value = token.align?.[index];
      return value === 'left' || value === 'center' || value === 'right'
        ? { style: { textAlign: value } } : null;
    };
    switch (token.type) {
      case 'space': return [];
      case 'hr':
      case 'br': return h(token.type, null);
      case 'heading': return h('h' + token.depth, null, ...child(token.tokens, true));
      case 'paragraph': return h('p', null, ...child(token.tokens, true));
      case 'blockquote': return h('blockquote', null, ...child(token.tokens, false));
      case 'html': return inline ? token.raw : h('p', null, token.raw);
      case 'text':
        return token.tokens ? child(token.tokens, true) : textValue(token.text);
      case 'escape': return textValue(token.text, { code: true });
      case 'strong':
      case 'em':
      case 'del': return h(token.type, null, ...child(token.tokens, true));
      case 'codespan': return h('code', null, textValue(token.text, { code: true }));
      case 'code': {
        const lang = token.lang?.trim().split(/\s+/, 1)[0];
        const props = lang && /^[a-z0-9_+#.-]{1,40}$/i.test(lang)
          ? { class: 'language-' + lang } : null;
        return h('pre', null, h('code', props, token.text));
      }
      case 'link':
      case 'image': {
        const image = token.type === 'image';
        const label = image ? [textValue(token.text) || 'Image'] : child(token.tokens, true, true);
        const href = linked ? null : httpLink(token.href);
        return href ? h('a', { href, target: '_blank', rel: 'noopener noreferrer' }, ...label) : label;
      }
      case 'list':
        return h(token.ordered ? 'ol' : 'ul', token.ordered && token.start !== 1 ? { start: token.start } : null,
          ...token.items.map(item => h('li', null,
            ...(item.task ? [h('input', { type: 'checkbox', disabled: true, checked: !!item.checked }), ' '] : []),
            ...child(item.tokens, false))));
      case 'table':
        return h('table', null,
          h('thead', null, h('tr', null, ...token.header.map((cell, i) => h('th', { ...align(i), scope: 'col' }, ...child(cell.tokens, true))))),
          h('tbody', null, ...token.rows.map(row => h('tr', null, ...row.map((cell, i) => h('td', align(i), ...child(cell.tokens, true)))))));
      default: return token.raw ?? token.text ?? [];
    }
  });

  return render(tokens);
}
