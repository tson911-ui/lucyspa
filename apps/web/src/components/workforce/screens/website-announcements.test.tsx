import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getWorkforceDictionary } from '../../../i18n/workforce';
import { ApiError } from '../../../lib/workforce/api';
import { normalizeMediaList } from '../../../lib/workforce/media';
import { errorMessage } from '../../../lib/workforce/workflows';
import { employee, owner, render } from '../../../test/support';
import { AnnouncementsPanel } from './website-announcements';
import { MediaLibraryScreen } from './media-library';

const vi = getWorkforceDictionary('vi');
const en = getWorkforceDictionary('en');

test('the tab exists for the website content permission (global only) and the address bar keeps it', () => {
  assert.equal(normalizeMediaList({ q: '', page: 1, tab: 'announce' }).tab, 'announce');
  assert.equal(normalizeMediaList({ q: '', page: 1, tab: 'nope' }).tab, 'media');
  const page = render(<MediaLibraryScreen />, owner);
  assert.ok(page.includes(vi.website.announce));
  // A branch-only grant never opens the page.
  const branchOnly = render(<MediaLibraryScreen />, employee([['MANAGE_WEBSITE_CONTENT', 'A']]));
  assert.ok(!branchOnly.includes(vi.website.announce));
});

test('the panel starts in the loading state, never an empty-list message that might be wrong', () => {
  const panel = render(
    <AnnouncementsPanel editing={null} onEditing={() => undefined} />,
    owner,
    'en',
  );
  assert.ok(panel.includes(en.common.loading));
  assert.ok(!panel.includes(en.announcements.empty));
});

test('the drawer for a new announcement opens on its own: both languages for the text and the link label, the address, the status and a live preview in each language', () => {
  const adding = render(
    <AnnouncementsPanel editing={{ id: null }} onEditing={() => undefined} />,
    owner,
    'en',
  );
  const text = en.announcements;
  for (const needle of [
    text.createTitle,
    text.form.textVi,
    text.form.textEn,
    text.form.linkLabelVi,
    text.form.linkLabelEn,
    text.form.linkUrl,
    text.form.enabled,
    text.form.save,
    text.preview.section,
    text.preview.vi,
    text.preview.en,
  ]) {
    assert.ok(adding.includes(needle), needle);
  }
});

test('the copy exists in both languages and keeps the Owner wording rules (no "khám" for spa activities)', () => {
  const keys = (value: unknown): string[] =>
    typeof value === 'object' && value !== null
      ? Object.entries(value).flatMap(([key, inner]) => keys(inner).map((rest) => `${key}.${rest}`))
      : [''];
  assert.deepEqual(keys(vi.announcements).sort(), keys(en.announcements).sort());
  assert.ok(!JSON.stringify(vi.announcements).toLowerCase().includes('khám'));
  assert.equal(vi.website.announce, 'Dải thông báo');
});

test('the limit of 20 has its own message', () => {
  const error = new ApiError(409, 'ANNOUNCEMENT_LIMIT');
  assert.equal(errorMessage(error, vi), vi.errors.announcementLimit);
  assert.equal(errorMessage(error, en), en.errors.announcementLimit);
});
