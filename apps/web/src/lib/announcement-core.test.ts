import assert from 'node:assert/strict';
import { test } from 'node:test';
import { asPublicAnnouncements, intervalOf, NO_ANNOUNCEMENTS } from './announcement-core';

// Migrated (Owner, 2026-10-21): the bar's messages are no longer the shop facts (hours, address, hotline); they are the ones written in the Website admin.
// The old "draws only the shop's own facts" tests are replaced by the rules of the new source: what the page does with the API's answer.
test('a valid answer: the messages in the API order, each with its own link only when it has a label and a safe address', () => {
  const bar = asPublicAnnouncements({
    intervalSeconds: 9,
    items: [
      { id: 'a', text: ' Giảm 10% hôm nay ', linkLabel: 'Xem ngay', linkUrl: '/vi/products' },
      { id: 'b', text: 'Mở cửa mỗi ngày', linkLabel: null, linkUrl: null },
      { id: 'c', text: 'Open daily', linkLabel: 'Go', linkUrl: 'https://example.com/x' },
    ],
  });
  assert.equal(bar.intervalSeconds, 9);
  assert.deepEqual(bar.items, [
    { key: 'a', text: 'Giảm 10% hôm nay', linkLabel: 'Xem ngay', href: '/vi/products' },
    { key: 'b', text: 'Mở cửa mỗi ngày', linkLabel: null, href: null },
    { key: 'c', text: 'Open daily', linkLabel: 'Go', href: 'https://example.com/x' },
  ]);
});

test('a link without a label, a label without a link, or an unsafe address is no link; the text stays (a bad row never puts an unsafe link on the page)', () => {
  const bar = asPublicAnnouncements({
    intervalSeconds: 6,
    items: [
      { id: 'a', text: 'A', linkLabel: null, linkUrl: '/vi/products' },
      { id: 'b', text: 'B', linkLabel: 'Xem', linkUrl: null },
      { id: 'c', text: 'C', linkLabel: 'Xem', linkUrl: 'javascript:alert(1)' },
      { id: 'd', text: 'D', linkLabel: 'Xem', linkUrl: 'http://example.com' },
      { id: 'e', text: 'E', linkLabel: 'Xem', linkUrl: '//example.com' },
      { id: 'f', text: 'F', linkLabel: 'Xem', linkUrl: 'data:text/html,x' },
    ],
  });
  assert.equal(bar.items.length, 6);
  for (const item of bar.items) {
    assert.equal(item.href, null, item.key);
    assert.equal(item.linkLabel, null, item.key);
  }
});

test('no message, no bar: a malformed body, a missing list, blank text or a row without an id leave nothing to draw', () => {
  for (const bad of [null, undefined, 'x', 5, [], {}, { items: 'a' }, { intervalSeconds: 6 }]) {
    assert.deepEqual(asPublicAnnouncements(bad), NO_ANNOUNCEMENTS);
  }
  const bar = asPublicAnnouncements({
    intervalSeconds: 6,
    items: [
      { id: 'a', text: '   ' },
      { id: 'b' },
      { text: 'No id' },
      null,
      'x',
      { id: 'c', text: 'Kept' },
    ],
  });
  assert.deepEqual(
    bar.items.map((item) => item.key),
    ['c'],
  );
});

test('the seconds between two messages stay inside the admin range; anything else is the default of 6', () => {
  assert.equal(intervalOf(3), 3);
  assert.equal(intervalOf(30), 30);
  for (const bad of [2, 31, 0, -4, 5.5, '8', null, undefined, Number.NaN]) {
    assert.equal(intervalOf(bad), 6);
  }
});

test('the text is kept as text: markup in a message is data, never interpreted (the component draws it as a text node)', () => {
  const bar = asPublicAnnouncements({
    intervalSeconds: 6,
    items: [{ id: 'a', text: '<img src=x onerror=alert(1)>' }],
  });
  assert.equal(bar.items[0]?.text, '<img src=x onerror=alert(1)>');
});
