import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { BreakableEmail, emailParts } from './breakable-email';

test('an e-mail address is offered break points after the @ and before each dot, and keeps every letter', () => {
  assert.deepEqual(emailParts('khach.step2@example.com'), ['khach', '.step2@', 'example', '.com']);
  assert.deepEqual(emailParts('t***@example.com'), ['t***@', 'example', '.com']);
  assert.deepEqual(emailParts('a@b'), ['a@', 'b']);
  assert.deepEqual(emailParts('no-at'), ['no-at']);
  assert.deepEqual(emailParts(''), []);
  for (const address of ['khach.step2@example.com', 'a.b.c@d.e.f', 'x@y']) {
    assert.equal(emailParts(address).join(''), address);
  }
});

test('the markup holds the whole address once, with <wbr> between the parts and no extra character', () => {
  const html = renderToStaticMarkup(<BreakableEmail address="khach.step2@example.com" />);
  assert.equal(html, 'khach<wbr/>.step2@<wbr/>example<wbr/>.com');
  assert.equal(html.replace(/<wbr\/>/g, ''), 'khach.step2@example.com');
});
