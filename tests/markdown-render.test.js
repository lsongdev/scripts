import assert from 'node:assert/strict';
import test from 'node:test';
import { h } from 'preact';
import { renderMarkdown } from '../text/markdown-render.js';
import { parse } from '../text/markdown.js';

const walk = nodes => nodes.flatMap(node => node && typeof node === 'object'
  ? [node, ...walk([node.props.children].flat())] : []);
const content = nodes => nodes.map(node => node && typeof node === 'object'
  ? content([node.props.children].flat()) : node ?? '').join('');

test('renders standard Markdown, code language, and GFM without altering the HTML API', () => {
  const nodes = renderMarkdown('# Title\n\n**bold** and *italic*, ~~old~~.\n\n> Quote\n\n3. One\n4. Two\n\n- [x] Task\n\n```swift\nlet value = 1\n```\n\n| A | B |\n| :--- | ---: |\n| 1 | 2 |', h);
  const elements = walk(nodes);
  assert.deepEqual(elements.map(node => node.type), [
    'h1', 'p', 'strong', 'em', 'del', 'blockquote', 'p', 'ol', 'li', 'li', 'ul', 'li', 'input',
    'pre', 'code', 'table', 'thead', 'tr', 'th', 'th', 'tbody', 'tr', 'td', 'td',
  ]);
  assert.equal(elements.find(node => node.type === 'ol').props.start, 3);
  assert.equal(elements.find(node => node.type === 'input').props.disabled, true);
  assert.equal(elements.find(node => node.type === 'input').props.checked, true);
  assert.equal(elements.find(node => node.type === 'code').props.class, 'language-swift');
  assert.equal(elements.find(node => node.type === 'code').props.children, 'let value = 1');
  assert.deepEqual(elements.filter(node => node.type === 'td').map(node => node.props.style.textAlign), ['left', 'right']);
  assert.equal(parse('**bold**'), '<p><strong>bold</strong></p>\n');
});

test('treats raw HTML as literal text and never renders Markdown images as resources', () => {
  const nodes = renderMarkdown('<aside>raw &amp;</aside>\n\nInline <b>raw</b>. ![photo](https://example.org/photo.png) [docs](http://example.org/docs?q=1&amp;v=2)', h);
  const elements = walk(nodes);
  assert.deepEqual(elements.map(node => node.type), ['p', 'p', 'a', 'a']);
  assert.match(content(nodes), /<aside>raw &amp;<\/aside>/);
  assert.match(content(nodes), /<b>raw<\/b>/);
  assert.deepEqual(elements.filter(node => node.type === 'a').map(node => node.props.href), [
    'https://example.org/photo.png', 'http://example.org/docs?q=1&v=2',
  ]);
  assert.ok(elements.every(node => node.props.src === undefined));
});

test('limits links to absolute HTTP(S) and does not create nested anchors', () => {
  const nodes = renderMarkdown('[local](/help) [relative](//example.org) [ftp](ftp://example.org) [mail](mailto:hello@example.org) [![image](https://example.org/p.png)](https://example.org/page)', h);
  const anchors = walk(nodes).filter(node => node.type === 'a');
  assert.equal(anchors.length, 1);
  assert.equal(anchors[0].props.href, 'https://example.org/page');
  assert.equal(anchors[0].props.rel, 'noopener noreferrer');
  assert.equal(content(nodes), 'local relative ftp mail image');
});

test('decodes entities once and keeps code and incomplete source readable', () => {
  const nodes = renderMarkdown('&copy; &amp;lt; &#x1f680; `&amp; < > "` **pending', h);
  assert.equal(content(nodes), '© &lt; 🚀 &amp; < > " **pending');
  assert.equal(content(renderMarkdown('```js\nconst value = "<div>";\n```', h)), 'const value = "<div>";');
  assert.deepEqual(renderMarkdown('', h), []);
  const long = 'a'.repeat(100_001);
  assert.deepEqual(renderMarkdown(long, h), [long]);
});
