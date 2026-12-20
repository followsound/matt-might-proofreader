import test from 'node:test';
import assert from 'node:assert/strict';
import {scan, defaults} from '../src/scanner.ts';
const kinds = (text, options=defaults) => scan(text, options).map(x => x.kind);
test('passive, vague wording and duplicates', () => {
  assert.deepEqual(kinds('The result was reported very very clearly.'), ['passive','weasel','duplicate','weasel','weasel']);
  assert.ok(kinds('The package was delivered.').includes('passive'));
  assert.deepEqual(kinds('The team delivered the package.'), []);
});
test('Oxford commas are flagged only on safe simple lists', () => {
  assert.ok(kinds('We bought apples, oranges and pears.').includes('oxford-comma'));
  assert.ok(kinds('We bought screws, brackets and washers.').includes('oxford-comma'));
  assert.ok(!kinds('We bought apples, oranges, and pears.').includes('oxford-comma'));
  assert.ok(!kinds('I went to town, bought bread and left.').includes('oxford-comma'));
});
test('semicolons for ambiguous comma-containing items', () => {
  assert.ok(kinds('They visited Paris, France, Berlin, Germany, and Rome, Italy.').includes('semicolon-list'));
  assert.ok(!kinds('They visited Paris, France; Berlin, Germany; and Rome, Italy.').includes('semicolon-list'));
});
test('ignores frontmatter, fenced and inline code, links, headers', () => {
  const text = '---\ntitle: very very\n---\n# very very\n```js\nwas delivered very\n```\n`was delivered` [[very very]] [very very](https://example.com)\nThe letter was delivered.';
  assert.deepEqual(kinds(text), ['passive']);
});
test('each check is independently switchable; offsets refer to original text', () => {
  const text = 'Very very tall';
  const f = scan(text, {...defaults, weasel: false, duplicate: true});
  assert.deepEqual(f.map(x => [x.kind,text.slice(x.from,x.to)]), [['duplicate','Very very']]);
  assert.deepEqual(kinds(text, {...defaults, weasel:false, duplicate:false}), []);
});
