import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { PublicService, PublicServiceGroup } from '@lucy-spa/contracts';
import {
  groupPicture,
  OVERVIEW_PER_GROUP,
  overviewCodes,
  servicePicture,
} from './service-pictures';
import { GROUP_PICTURE_DATA, SERVICE_PICTURE_DATA } from './service-pictures-data';

// The Owner's service pictures (2026-10-23, docs/redesign/lucy-service-images-for-claude/): matched by the exact service or group code of the Owner's map, never by order or a similar name.
const map = JSON.parse(
  readFileSync(
    new URL(
      '../../../../docs/redesign/lucy-service-images-for-claude/service-image-map.json',
      import.meta.url,
    ),
    'utf8',
  ),
) as {
  services: Record<string, { file: string }>;
  categories: Record<string, { file: string }>;
  pendingServiceCode: { labelVi: string; serviceCode: string | null }[];
};
const publicFile = (url: string) => new URL(`../../public${url}`, import.meta.url);

const service = (code: string, image: PublicService['image'] = null) =>
  ({ code, name: code, image }) as unknown as PublicService;

test('every service and group code of the Owner map has a picture, every address is a file in public/, and nothing else is mapped', () => {
  assert.deepEqual(Object.keys(SERVICE_PICTURE_DATA).sort(), Object.keys(map.services).sort());
  assert.deepEqual(Object.keys(GROUP_PICTURE_DATA).sort(), Object.keys(map.categories).sort());
  for (const data of [
    ...Object.values(SERVICE_PICTURE_DATA),
    ...Object.values(GROUP_PICTURE_DATA),
  ]) {
    assert.ok(data.sources.length > 0);
    for (const source of data.sources) {
      assert.ok(
        source.url.startsWith('/boutique/'),
        'under /boutique/: an AI illustration (drawn with no label, never presented as the shop)',
      );
      assert.ok(existsSync(publicFile(source.url)), `${source.url} exists`);
    }
    const widths = data.sources.map((source) => source.width);
    assert.deepEqual(
      widths,
      [...widths].sort((a, b) => a - b),
      'narrowest first',
    );
  }
});

test('the picture of "Gội dưỡng sinh rút gọn" (no code in the catalog) is not assigned to any service, and the herbs and the scalp massage are never a service picture', () => {
  assert.ok(map.pendingServiceCode.every((entry) => entry.serviceCode === null));
  const used = JSON.stringify(SERVICE_PICTURE_DATA) + JSON.stringify(GROUP_PICTURE_DATA);
  assert.doesNotMatch(used, /rut-gon|editorial|footer/);
});

test('a picture is chosen by the exact code: the Owner’s photo first, then the bundled one, then the stand-in of the care, then none', () => {
  const owner = { alt: 'x', width: 1, height: 1, sources: [{ url: '/m/1', width: 1 }] };
  assert.equal(
    servicePicture(service('GOI_THUONG', owner)),
    owner,
    'an Owner photo is never overridden',
  );
  assert.equal(
    servicePicture(service('GOI_THUONG'))?.sources.at(-1)?.url,
    '/boutique/services/GOI_THUONG.webp',
  );
  // a name that only resembles a mapped service gets no mapped picture
  const similar = { ...service('KHAC_01'), name: 'Massage chân 30 phút' };
  const group: Pick<PublicServiceGroup, 'code' | 'name'> = { code: 'MASSAGE', name: 'Massage' };
  assert.equal(servicePicture(similar, group)?.sources[0]?.url, '/boutique/massage-720.webp');
  assert.equal(servicePicture(service('KHAC_01'), { code: 'KHAC', name: 'Khác' }), null);
  assert.equal(servicePicture(service('KHAC_01')), null);
  const banner = groupPicture({ code: 'GOI_DAU', name: 'x', image: null });
  assert.equal(banner?.sources.at(-1)?.url, '/boutique/services/group-GOI_DAU.webp');
  assert.equal(groupPicture({ code: 'GOI_DAU', name: 'x', image: owner }), owner);
});

// Migration (Owner, 2026-10-24: the demo draws its four head-wash packages four across on "Tất cả").
// Old requirement: "Tất cả" shows the first three services of every group. New requirement: a group of up to four shows all of them, a longer one the first three; the order is the catalog's.
test('"Tất cả" shows a group of up to four whole and the first three of a longer one, in the catalog order', () => {
  assert.equal(OVERVIEW_PER_GROUP, 3);
  assert.deepEqual(overviewCodes(['a', 'b', 'c', 'd']), ['a', 'b', 'c', 'd']);
  assert.deepEqual(overviewCodes(['a', 'b', 'c', 'd', 'e']), ['a', 'b', 'c']);
  assert.deepEqual(overviewCodes(['a', 'b']), ['a', 'b']);
  assert.deepEqual(overviewCodes([]), []);
});
