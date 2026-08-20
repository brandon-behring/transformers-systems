import assert from 'node:assert/strict';
import test from 'node:test';

import { namespacePrintHeadingIds } from '../src/lib/print-html.mjs';

test('scopes generated headings and their local references only', () => {
  const raw = `
    <h2 id="roofline">Roofline</h2>
    <a href="#roofline" aria-describedby="roofline semantic-note">Return</a>
    <div id="rv-invariant">Invariant</div>
    <a href="#rv-invariant">Invariant link</a>
  `;

  const got = namespacePrintHeadingIds(raw, 'chapter-01');
  assert.match(got, /<h2 id="chapter-01--roofline">/);
  assert.match(got, /href="#chapter-01--roofline"/);
  assert.match(got, /aria-describedby="chapter-01--roofline semantic-note"/);
  // Non-heading semantic IDs are left untouched.
  assert.match(got, /id="rv-invariant"/);
  assert.match(got, /href="#rv-invariant"/);
});

test('identical heading slugs become unique across print chapters', () => {
  const first = namespacePrintHeadingIds('<h2 id="overview">Overview</h2>', 'chapter-01');
  const second = namespacePrintHeadingIds('<h2 id="overview">Overview</h2>', 'chapter-02');
  const ids = [...`${first}${second}`.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);

  assert.deepEqual(ids, ['chapter-01--overview', 'chapter-02--overview']);
  assert.equal(new Set(ids).size, ids.length);
});
