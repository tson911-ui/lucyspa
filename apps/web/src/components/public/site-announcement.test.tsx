import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import type { AnnouncementItem } from '../../lib/announcement-core';
import { SiteAnnouncement } from './site-announcement';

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

test('no message, no bar', () => {
  assert.equal(renderToStaticMarkup(<SiteAnnouncement items={[]} {...words} />), '');
});

test('one message: a named section with the text and no controls; several: ALL messages are in the page (one grid cell), the first is active and the rest are inert and hidden from readers', () => {
  const one = renderToStaticMarkup(
    <SiteAnnouncement items={[item('a', 'Giảm 10% hôm nay')]} {...words} />,
  );
  assert.match(one, /<section class="ls-announce" aria-label="Thông báo của cửa hàng">/);
  assert.match(one, /Giảm 10% hôm nay/);
  assert.doesNotMatch(one, /ls-announce-ctl/);
  assert.doesNotMatch(one, /<a /, 'no link without a link');
  const many = renderToStaticMarkup(
    <SiteAnnouncement items={[item('a', 'Một'), item('b', 'Hai')]} {...words} />,
  );
  assert.match(many, /<p class="ls-announce-item" data-active="true">Một<\/p>/);
  assert.match(many, /<p class="ls-announce-item" aria-hidden="true" inert="">/);
  // The controls are real buttons with names; the status region is polite and empty until a person steps (the automatic change is never announced).
  assert.match(many, /aria-label="Tin tiếp theo"/);
  // Both ways round: "Tin trước" comes before the pause button's place, "Tin tiếp theo" after it.
  assert.match(many, /aria-label="Tin trước"/);
  assert.ok(many.indexOf('aria-label="Tin trước"') < many.indexOf('aria-label="Tin tiếp theo"'));
  assert.match(many, /role="status" aria-live="polite"><\/span>/);
  // Step 7 (A5): the pause button is in the server's markup (motion is assumed allowed; nothing runs until the browser's preference is read). It used to appear only after hydration, which narrowed the message
  // by a button and re-wrapped it: the page jumped a line on a slow phone (CLS 0.05 to 0.23). A visitor who asks for no motion loses the button once the preference is read.
  assert.match(many, /aria-label="Tạm dừng chuyển tin" aria-pressed="false"/);
  assert.ok(
    many.indexOf('aria-label="Tin trước"') < many.indexOf('aria-label="Tạm dừng chuyển tin"') &&
      many.indexOf('aria-label="Tạm dừng chuyển tin"') < many.indexOf('aria-label="Tin tiếp theo"'),
    'previous, pause, next in that order',
  );
});

test('each message has its own link, with the label the Owner typed: internal paths stay in the site, https addresses carry rel=noopener, a message without a link has none', () => {
  const html = renderToStaticMarkup(
    <SiteAnnouncement
      items={[
        item('a', 'Mỹ phẩm mới', ['Xem ngay', '/vi/products']),
        item('b', 'Open daily'),
        item('c', 'Visit', ['Go', 'https://example.com/x']),
      ]}
      {...words}
    />,
  );
  assert.match(html, /<a class="ls-announce-link" href="\/vi\/products">Xem ngay<\/a>/);
  assert.match(
    html,
    /<a class="ls-announce-link" href="https:\/\/example.com\/x" rel="noopener noreferrer">Go<\/a>/,
  );
  assert.equal((html.match(/<a /g) ?? []).length, 2);
});

test('the text is drawn as a text node: markup in a message is escaped, never interpreted', () => {
  const html = renderToStaticMarkup(
    <SiteAnnouncement items={[item('a', '<img src=x onerror=alert(1)>')]} {...words} />,
  );
  assert.doesNotMatch(html, /<img/);
  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/);
});
