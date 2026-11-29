import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { PublicPopupResponse } from '@lucy-spa/contracts';
import {
  asPublicPopup,
  hiddenToday,
  hideToday,
  isTypingTarget,
  loadPublicPopup,
  localDay,
  markSessionSeen,
  popupHiddenKey,
  popupMayOpen,
  popupSeenKey,
  POPUP_SCROLL_SHARE,
  POPUP_WAIT_MS,
  publicPopupContent,
  publicPopupUrl,
  scrollShare,
  sessionSeen,
  validPopupUrl,
  type PopupFetchResponse,
  type PopupMoment,
} from './popup-core';

const popup: PublicPopupResponse = {
  id: 'p-1',
  rowVersion: 3,
  title: 'Khuyến mãi Tết',
  body: 'Giảm 20%',
  ctaLabel: 'Đặt lịch',
  ctaUrl: '/vi/account/book',
  image: {
    alt: 'Ảnh khuyến mãi',
    width: 1920,
    height: 800,
    sources: [
      { url: '/api/v1/public/media/m-1/md', width: 960 },
      { url: '/api/v1/public/media/m-1/lg', width: 1920 },
    ],
  },
};

const answer = (status: number, body: unknown = null): PopupFetchResponse => ({
  status,
  ok: status >= 200 && status < 300,
  json: () => Promise.resolve(body),
});

test('popup link rule: internal locale paths and https only, the same as the server', () => {
  for (const ok of [
    '/vi',
    '/en/account/book?x=1',
    '/{locale}/account/book',
    'https://example.com/a',
  ]) {
    assert.equal(validPopupUrl(ok), true, ok);
  }
  for (const bad of [
    '',
    'javascript:alert(1)',
    'data:text/html,x',
    'http://example.com',
    '//evil.example',
    '/vimeo',
    '/vi/a b',
    'https://user:pw@example.com',
    `https://example.com/${'a'.repeat(500)}`,
  ]) {
    assert.equal(validPopupUrl(bad), false, bad);
  }
});

test('the "seen" key names the popup and its version, so an edit shows it again (Q-CM4)', () => {
  assert.equal(popupSeenKey(popup), 'ls-popup-seen:p-1:3');
  assert.notEqual(popupSeenKey(popup), popupSeenKey({ ...popup, rowVersion: 4 }));
  assert.equal(publicPopupUrl('en'), '/api/v1/public/website/popup?locale=en');
});

test('popup card: the image carries its size and a srcset of the public renditions', () => {
  const card = publicPopupContent(popup);
  assert.equal(card.title, 'Khuyến mãi Tết');
  assert.deepEqual(card.cta, { label: 'Đặt lịch', href: '/vi/account/book' });
  assert.equal(card.image?.src, '/api/v1/public/media/m-1/md');
  assert.equal(
    card.image?.srcSet,
    '/api/v1/public/media/m-1/md 960w, /api/v1/public/media/m-1/lg 1920w',
  );
  assert.ok(card.image?.sizes);
  assert.deepEqual([card.image?.width, card.image?.height], [1920, 800]);
  // One rendition: no srcset, no sizes.
  const single = publicPopupContent({
    ...popup,
    image: { ...popup.image!, sources: [{ url: '/api/v1/public/media/m-1/md', width: 8 }] },
  });
  assert.equal(single.image?.srcSet, undefined);
  assert.equal(single.image?.sizes, undefined);
  // A text-only popup has no image and no button without a link.
  const text = publicPopupContent({ ...popup, image: null, ctaLabel: null, ctaUrl: null });
  assert.equal(text.image, null);
  assert.equal(text.cta, null);
});

test('an untrusted answer becomes a popup only if it is shaped like one and points at our own routes', () => {
  assert.deepEqual(asPublicPopup(JSON.parse(JSON.stringify(popup))), popup);
  for (const bad of [null, 'x', 5, [], {}, { id: 'p' }, { id: 'p', rowVersion: 1.5 }]) {
    assert.equal(asPublicPopup(bad), null, JSON.stringify(bad));
  }
  // Neither image nor title: nothing to show.
  assert.equal(asPublicPopup({ id: 'p', rowVersion: 1, title: null, image: null }), null);
  // An image on another origin or route is dropped, not shown.
  const foreign = asPublicPopup({
    ...popup,
    image: { ...popup.image, sources: [{ url: 'https://evil.example/x.png', width: 960 }] },
  });
  assert.equal(foreign?.image, null);
  // A link that breaks the rule is dropped together with its label.
  const link = asPublicPopup({ ...popup, ctaUrl: 'javascript:alert(1)' });
  assert.deepEqual([link?.ctaUrl, link?.ctaLabel], [null, null]);
  assert.equal(asPublicPopup({ ...popup, ctaLabel: null })?.ctaUrl, null);
  // Only strings are text.
  assert.equal(asPublicPopup({ ...popup, title: 5, image: null }), null);
});

test('loading: 204, errors, a bad body and an already-seen popup all mean "no popup"', async () => {
  const seen = new Set<string>();
  const calls: { url: string; credentials: string }[] = [];
  const load = (response: PopupFetchResponse | Error) =>
    loadPublicPopup(
      (url, init) => {
        calls.push({ url, credentials: init.credentials });
        return response instanceof Error ? Promise.reject(response) : Promise.resolve(response);
      },
      'vi',
      (key) => seen.has(key),
    );
  assert.deepEqual(await load(answer(200, popup)), popup);
  assert.deepEqual(calls[0], {
    url: '/api/v1/public/website/popup?locale=vi',
    credentials: 'omit',
  });
  assert.equal(await load(answer(204)), null);
  assert.equal(await load(answer(500)), null);
  assert.equal(await load(answer(200, { nonsense: true })), null);
  assert.equal(await load(new Error('offline')), null);
  assert.equal(
    await load({ status: 200, ok: true, json: () => Promise.reject(new Error('not json')) }),
    null,
  );
  seen.add(popupSeenKey(popup));
  assert.equal(await load(answer(200, popup)), null, 'seen in this browser session');
  seen.clear();
  seen.add(popupSeenKey({ ...popup, rowVersion: 2 }));
  assert.deepEqual(
    await load(answer(200, popup)),
    popup,
    'an older version was seen, not this one',
  );
});

test('session memory: works, and a blocked or full storage never breaks the page', () => {
  const store = new Map<string, string>();
  const storage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
  };
  assert.equal(sessionSeen(storage)('k'), false);
  markSessionSeen(storage, 'k');
  assert.equal(sessionSeen(storage)('k'), true);
  const blocked = {
    getItem: () => {
      throw new Error('blocked');
    },
    setItem: () => {
      throw new Error('full');
    },
  };
  assert.equal(sessionSeen(blocked)('k'), false, 'unreadable storage: show the popup');
  assert.doesNotThrow(() => markSessionSeen(blocked, 'k'));
  assert.equal(sessionSeen(null)('k'), false);
  assert.doesNotThrow(() => markSessionSeen(null, 'k'));
});

const quiet: PopupMoment = {
  waited: true,
  share: 0.25,
  visible: true,
  typing: false,
  modalOpen: false,
};

test('MOTION_SPEC.md 6: the popup opens only after 12 s AND a quarter scrolled, on a visible tab, with nobody typing and no other modal', () => {
  assert.equal(POPUP_WAIT_MS, 12_000);
  assert.equal(POPUP_SCROLL_SHARE, 0.25);
  assert.equal(popupMayOpen(quiet), true);
  for (const patch of [
    { waited: false },
    { share: 0.24 },
    { share: 0 },
    { visible: false },
    { typing: true },
    { modalOpen: true },
  ]) {
    assert.equal(popupMayOpen({ ...quiet, ...patch }), false, JSON.stringify(patch));
  }
});

test('scroll share: how far down a scroller is; a page with nothing to scroll is 0 and never opens the popup', () => {
  assert.equal(scrollShare({ scrollTop: 0, scrollHeight: 2000, clientHeight: 1000 }), 0);
  assert.equal(scrollShare({ scrollTop: 250, scrollHeight: 2000, clientHeight: 1000 }), 0.25);
  assert.equal(scrollShare({ scrollTop: 1000, scrollHeight: 2000, clientHeight: 1000 }), 1);
  assert.equal(scrollShare({ scrollTop: 5000, scrollHeight: 2000, clientHeight: 1000 }), 1);
  assert.equal(scrollShare({ scrollTop: 0, scrollHeight: 800, clientHeight: 800 }), 0);
  assert.equal(scrollShare({ scrollTop: 40, scrollHeight: 700, clientHeight: 800 }), 0);
});

test('typing target: text fields, select, textarea and editable content; buttons and checkboxes are not typing', () => {
  // A plain stand-in for the three things the rule reads (no DOM in this runner).
  const element = (tag: string, type?: string, editable = false) =>
    ({
      tagName: tag.toUpperCase(),
      getAttribute: (name: string) => (name === 'type' ? (type ?? null) : null),
      isContentEditable: editable,
      outerHTML: `<${tag} type=${type ?? ''}>`,
    }) as unknown as Element;
  assert.equal(isTypingTarget(null), false);
  for (const typing of [
    element('input'),
    element('input', 'email'),
    element('input', 'search'),
    element('textarea'),
    element('select'),
    element('div', undefined, true),
  ]) {
    assert.equal(isTypingTarget(typing), true, typing.outerHTML);
  }
  for (const idle of [
    element('button'),
    element('a'),
    element('div'),
    element('input', 'checkbox'),
    element('input', 'submit'),
  ]) {
    assert.equal(isTypingTarget(idle), false, idle.outerHTML);
  }
});

test('"do not show again today": by campaign version and local day; a new day, a new version or a blocked storage shows it again', () => {
  const store = new Map<string, string>();
  const storage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
  };
  const key = popupHiddenKey(popup);
  assert.equal(key, 'ls-popup-hidden:v1:p-1:3');
  assert.notEqual(
    key,
    popupHiddenKey({ id: 'p-1', rowVersion: 4 }),
    'an edited popup is a new version',
  );
  assert.equal(
    localDay(new Date(2026, 9, 5, 23, 59)),
    '2026-10-05',
    "the visitor's local calendar day, zero padded",
  );
  assert.equal(hiddenToday(storage, key, '2026-10-20'), false);
  hideToday(storage, key, '2026-10-20');
  assert.equal(hiddenToday(storage, key, '2026-10-20'), true);
  assert.equal(hiddenToday(storage, key, '2026-10-21'), false, 'tomorrow it may open again');
  assert.equal(
    hiddenToday(storage, popupHiddenKey({ id: 'p-1', rowVersion: 4 }), '2026-10-20'),
    false,
  );
  const blocked = {
    getItem: () => {
      throw new Error('blocked');
    },
    setItem: () => {
      throw new Error('full');
    },
  };
  assert.equal(hiddenToday(blocked, key, '2026-10-20'), false);
  assert.doesNotThrow(() => hideToday(blocked, key, '2026-10-20'));
  assert.equal(hiddenToday(null, key, '2026-10-20'), false);
  assert.doesNotThrow(() => hideToday(null, key, '2026-10-20'));
  assert.deepEqual([...store.values()], ['2026-10-20'], 'only the day is stored: no personal data');
});
