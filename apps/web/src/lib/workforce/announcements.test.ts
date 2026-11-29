import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  announcementInputOf,
  announcementName,
  announcementPreview,
  emptyAnnouncementForm,
  formOfAnnouncement,
  formOfSettings,
  intervalOf,
  problemField,
  settingsChanged,
  shownCount,
  type AnnouncementForm,
} from './announcements';

const form = (patch: Partial<AnnouncementForm> = {}): AnnouncementForm => ({
  ...emptyAnnouncementForm(),
  textVi: 'Mở cửa mỗi ngày',
  ...patch,
});

const problem = (patch: Partial<AnnouncementForm>) => {
  const request = announcementInputOf(form(patch));
  return 'problem' in request ? request.problem : null;
};

test('a new announcement is off; its request carries trimmed plain text and nulls for what is empty', () => {
  assert.equal(emptyAnnouncementForm().isEnabled, false);
  const request = announcementInputOf(form({ textVi: '  Mở   cửa  ', isEnabled: true }));
  assert.ok('body' in request);
  assert.deepEqual(request.body, {
    textVi: 'Mở cửa',
    textEn: null,
    linkUrl: null,
    linkLabelVi: null,
    linkLabelEn: null,
    isEnabled: true,
  });
});

test('text: some words in one language, 80 characters, no markup', () => {
  assert.equal(problem({ textVi: '   ', textEn: '' }), 'text');
  assert.equal(problem({ textVi: '', textEn: 'Open daily' }), null);
  assert.equal(problem({ textVi: 'x'.repeat(81) }), 'textVi');
  assert.equal(problem({ textVi: 'x'.repeat(80) }), null);
  assert.equal(problem({ textEn: 'y'.repeat(81) }), 'textEn');
  assert.equal(problem({ textVi: '<b>Giảm</b>' }), 'markupVi');
  assert.equal(problem({ textEn: 'a > b' }), 'markupEn');
});

test('link: an internal path or an https address with a label; a link needs a label and a label needs a link; unsafe addresses are refused', () => {
  assert.equal(problem({ linkUrl: '/{locale}/products', linkLabelVi: 'Xem ngay' }), null);
  assert.equal(problem({ linkUrl: 'https://example.com/x', linkLabelEn: 'Go' }), null);
  assert.equal(problem({ linkUrl: '/vi/products' }), 'linkLabel');
  assert.equal(problem({ linkLabelVi: 'Xem ngay' }), 'linkUrl');
  for (const bad of ['javascript:alert(1)', 'http://example.com', '//example.com', 'data:x,1']) {
    assert.equal(problem({ linkUrl: bad, linkLabelVi: 'Xem' }), 'linkUrl', bad);
  }
  assert.equal(problem({ linkUrl: '/vi/products', linkLabelVi: 'x'.repeat(41) }), 'linkLabelVi');
  assert.equal(problem({ linkUrl: '/vi/products', linkLabelEn: '<i>Go</i>' }), 'linkLabelEn');
  // A blank address and no label is simply no link.
  assert.equal(problem({ linkUrl: '   ' }), null);
});

test('the problem points at the first control to fix', () => {
  assert.equal(problemField('text'), 'textVi');
  assert.equal(problemField('markupEn'), 'textEn');
  assert.equal(problemField('linkLabel'), 'linkLabelVi');
  assert.equal(problemField('linkUrl'), 'linkUrl');
});

test('an announcement round-trips through the form', () => {
  const item = {
    id: 'a',
    textVi: 'Một',
    textEn: null,
    linkUrl: '/vi/products',
    linkLabelVi: 'Xem',
    linkLabelEn: null,
    isEnabled: true,
    position: 1,
    rowVersion: 3,
    createdAt: '',
    updatedAt: '',
  };
  const request = announcementInputOf(formOfAnnouncement(item));
  assert.ok('body' in request);
  assert.equal(request.body.textVi, 'Một');
  assert.equal(request.body.linkUrl, '/vi/products');
  assert.equal(request.body.isEnabled, true);
});

test('the preview follows the customer rule: the language wins, the other fills in, a link only with its label and a safe address', () => {
  const both = form({
    textVi: 'Giảm 10%',
    textEn: 'Ten percent off',
    linkUrl: '/{locale}/products',
    linkLabelVi: 'Xem ngay',
    linkLabelEn: 'See now',
  });
  assert.deepEqual(announcementPreview(both, 'vi'), { text: 'Giảm 10%', linkLabel: 'Xem ngay' });
  assert.deepEqual(announcementPreview(both, 'en'), {
    text: 'Ten percent off',
    linkLabel: 'See now',
  });
  // English text missing: the Vietnamese fills in; the label is Vietnamese only.
  const viOnly = form({
    textVi: 'Giảm 10%',
    linkUrl: '/vi/products',
    linkLabelVi: 'Xem ngay',
  });
  assert.deepEqual(announcementPreview(viOnly, 'en'), { text: 'Giảm 10%', linkLabel: 'Xem ngay' });
  // An unsafe address draws the text without a link; no words, no preview.
  assert.deepEqual(
    announcementPreview(form({ linkUrl: 'javascript:alert(1)', linkLabelVi: 'Xem' }), 'vi'),
    { text: 'Mở cửa mỗi ngày', linkLabel: null },
  );
  assert.equal(announcementPreview(form({ textVi: '', textEn: '' }), 'vi'), null);
});

test('settings: the seconds are a whole number from 3 to 30', () => {
  assert.equal(intervalOf('6'), 6);
  assert.equal(intervalOf(' 30 '), 30);
  assert.equal(intervalOf('3'), 3);
  for (const bad of ['2', '31', '', '5.5', '-4', 'abc', '1e1', '006x']) {
    assert.equal(intervalOf(bad), null, bad);
  }
  const base = formOfSettings({ enabled: true, intervalSeconds: 8, rowVersion: 2 });
  assert.deepEqual(base, { enabled: true, interval: '8' });
  assert.equal(settingsChanged(base, { ...base }), false);
  assert.equal(settingsChanged(base, { ...base, enabled: false }), true);
  assert.equal(settingsChanged(base, { ...base, interval: '9' }), true);
});

test('the shown count is zero while the whole bar is off, else the enabled ones', () => {
  const items = [{ isEnabled: true }, { isEnabled: false }, { isEnabled: true }];
  assert.equal(shownCount(items, true), 2);
  assert.equal(shownCount(items, false), 0);
});

test('the list name is the text in the viewer language with the other as fallback', () => {
  const item = { textVi: 'Một', textEn: null };
  assert.equal(announcementName(item, 'vi', '—'), 'Một');
  assert.equal(announcementName(item, 'en', '—'), 'Một');
  assert.equal(announcementName({ textVi: null, textEn: null }, 'vi', '—'), '—');
});
