import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import type { AnnouncementItem } from '../../lib/announcement-core';
import { PrepaintScript } from '../navigation/prepaint-script';
import { SiteAnnouncement } from './site-announcement';

// Step 7 fix wave (docs/REDESIGN_V2_STEP7_BUGS.md, Owner 2026-10-23).
const words = {
  label: 'Thông báo của cửa hàng',
  pauseLabel: 'Tạm dừng chuyển tin',
  playLabel: 'Tiếp tục chuyển tin',
  nextLabel: 'Tin tiếp theo',
  previousLabel: 'Tin trước',
  intervalSeconds: 6,
};
const item = (key: string, text: string, link?: [string, string]): AnnouncementItem => ({
  key,
  text,
  linkLabel: link ? link[0] : null,
  href: link ? link[1] : null,
});
const source = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('A5: each announcement message has an invisible twin in the same cell (room for the wrap in either font); the twin carries no link, is hidden from readers and cannot take focus', () => {
  const html = renderToStaticMarkup(
    <SiteAnnouncement
      items={[
        item('a', 'Giảm 10% hôm nay', ['Xem ngay', '/vi/products']),
        item('b', 'Mở cửa muộn'),
      ]}
      {...words}
    />,
  );
  const rooms =
    html.match(/<p class="ls-announce-room" aria-hidden="true" inert="">[\s\S]*?<\/p>/g) ?? [];
  assert.equal(rooms.length, 2, 'one twin per message');
  assert.match(rooms[0]!, /Giảm 10% hôm nay <span class="ls-announce-room-link">Xem ngay<\/span>/);
  assert.match(rooms[1]!, />Mở cửa muộn<\/p>/);
  assert.ok(
    rooms.every((room) => !room.includes('<a ')),
    'a twin is text only',
  );
  assert.equal((html.match(/<a /g) ?? []).length, 1, 'still one real link');
  assert.equal(
    renderToStaticMarkup(<SiteAnnouncement items={[]} {...words} />),
    '',
    'no message, no bar, no room',
  );
});

test('A4: the table of contents glides for a mouse or a tap only; a key press (click with detail 0) keeps the browser jump, and reduced motion keeps it too', () => {
  const spy = source('./info-toc-spy.tsx');
  assert.match(spy, /event\.detail === 0/);
  assert.match(spy, /scrollIntoView\(\{ behavior: 'smooth', block: 'start' \}\)/);
  assert.match(spy, /prefers-reduced-motion: reduce/);
  assert.match(spy, /data-ls-motion'\) === 'reduced'/);
  assert.match(spy, /data-ls-fx'\) === 'off'/);
  assert.match(spy, /history\.pushState\(null, '', link\.hash\)/);
  // the section the visitor chose stays marked while it is on screen (a short last section cannot reach the line; the end-of-page rule lit the LAST link), until a wheel, a drag or a scrolling key
  assert.match(spy, /let pinned: string \| null = null/);
  assert.match(spy, /nav\?\.addEventListener\('click', pin as EventListener, true\)/);
  assert.match(spy, /window\.addEventListener\('wheel', letGo/);
  // the pin holds while the jump or glide is under way (scrollend, or a 1.5 s fallback), not for a fixed time: a jump to the end of the page right after a click must mark the last section
  assert.match(spy, /window\.addEventListener\('scrollend', arrived\)/);
  assert.match(spy, /window\.setTimeout\(arrived, 1500\)/);
  assert.doesNotMatch(spy, /settleUntil/);
  assert.match(spy, /\['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '\]/);
});

test('#441: the pre-paint script reaches the browser in the server HTML; the layout draws it through PrepaintScript, never as a raw script element', () => {
  const html = renderToStaticMarkup(<PrepaintScript code="window.__marked = true;" />);
  assert.equal(html, '<script>window.__marked = true;</script>');
  const layout = source('../../app/[locale]/layout.tsx');
  assert.match(layout, /<PrepaintScript code=\{MOTION_PREPAINT_SCRIPT\} \/>/);
  assert.doesNotMatch(
    layout,
    /<script\b/,
    'a script element rendered by React is created again by the browser when Next renders the document there, and React cannot run it',
  );
});
