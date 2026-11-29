import assert from 'node:assert/strict';
import { test } from 'node:test';
import type {
  FooterSocialNetwork,
  WebsiteAccountPerk,
  WebsiteAccountPerks,
  WebsiteCosmeticsFaq,
  WebsiteFooterBlock,
  WebsiteShopInfoResponse,
} from '@lucy-spa/contracts';
import {
  footerBlockOf,
  formOfShopInfo,
  isHttpsLink,
  isSiteLink,
  newBlockId,
  newFooterBlock,
  perkProblems,
  shopInfoChanged,
  shopInfoInputOf,
  shopInfoRequest,
  shopInfoServerProblem,
  type ShopInfoForm,
} from './shop-info';

const response: WebsiteShopInfoResponse = {
  taglineVi: 'Thư Giãn Tận Tâm – Nâng Tầm Nhan Sắc',
  taglineEn: 'Heartfelt Relaxation – Elevated Beauty',
  introVi: null,
  introEn: null,
  address: '04 Nguyễn Quang Bích, Đà Nẵng',
  hotline: '0934 936 101',
  mapUrl: null,
  facebookUrl: null,
  zaloContact: null,
  hoursBranchId: null,
  heroMediaId: null,
  factsVisible: true,
  facts: [
    { id: 'hours', kind: 'HOURS', visible: true, icon: null, textVi: null, textEn: null },
    { id: 'address', kind: 'ADDRESS', visible: true, icon: null, textVi: null, textEn: null },
    { id: 'hotline', kind: 'HOTLINE', visible: true, icon: null, textVi: null, textEn: null },
  ],
  featuredGroups: [],
  whyVisible: false,
  whyTitleVi: null,
  whyTitleEn: null,
  whyCards: [],
  footerBlocks: [],
  accountPerks: {
    visible: true,
    titleVi: 'Tiện ích tài khoản',
    titleEn: 'Account features',
    items: [
      {
        id: '3c0f9c1e-6a47-4d52-9a1b-2f8e7d4c0a01',
        visible: true,
        titleVi: 'Quản lý lịch hẹn',
        titleEn: 'Manage appointments',
        bodyVi: 'Xem lịch hẹn.',
        bodyEn: 'See your appointments.',
      },
    ],
  },
  cosmeticsFaq: { visible: false, titleVi: '', titleEn: '', items: [] },
  groupOptions: [],
  rowVersion: 3,
  updatedAt: '2026-10-03T00:00:00.000Z',
  branches: [],
  hoursBranch: null,
  hours: [],
  timezone: null,
};

const base = formOfShopInfo(response);
const problem = (patch: Partial<ShopInfoForm>) => {
  const result = shopInfoInputOf({ ...base, ...patch });
  return 'problem' in result ? result.problem : null;
};

test('the form mirrors the stored profile and sends null for what is empty', () => {
  assert.equal(base.mapUrl, '');
  assert.equal(base.hoursBranchId, '');
  const result = shopInfoInputOf(base);
  assert.ok('body' in result);
  assert.deepEqual(result.body, {
    taglineVi: response.taglineVi,
    taglineEn: response.taglineEn,
    introVi: null,
    introEn: null,
    address: response.address,
    hotline: '0934 936 101',
    mapUrl: null,
    facebookUrl: null,
    zaloContact: null,
    hoursBranchId: null,
    heroMediaId: null,
    factsVisible: true,
    facts: response.facts,
    featuredGroups: [],
    whyVisible: false,
    whyTitleVi: null,
    whyTitleEn: null,
    whyCards: [],
    footerBlocks: [],
    accountPerks: response.accountPerks,
    cosmeticsFaq: response.cosmeticsFaq,
  });
  assert.deepEqual(shopInfoRequest(result.body, 3), { ...result.body, expectedVersion: 3 });
});

const social = (urls: Partial<Record<FooterSocialNetwork, string>>): WebsiteFooterBlock => ({
  id: newBlockId(),
  type: 'SOCIAL',
  visible: true,
  urls: {
    facebook: null,
    zalo: null,
    tiktok: null,
    instagram: null,
    youtube: null,
    messenger: null,
    ...urls,
  },
});

test('footer blocks: none by default, and a new block of each type starts empty and visible', () => {
  assert.deepEqual(base.footerBlocks, []);
  const types = ['SOCIAL', 'APP', 'TEXT', 'LINKS', 'IMAGE', 'SLOGAN'] as const;
  for (const type of types) {
    const block = newFooterBlock(type);
    assert.equal(block.type, type);
    assert.equal(block.visible, true);
    assert.match(block.id, /^[0-9a-f-]{36}$/);
  }
  // An empty new block is not valid yet (except the slogan, which has nothing to fill): the dialog keeps "Save" honest.
  for (const type of ['SOCIAL', 'APP', 'TEXT', 'LINKS', 'IMAGE'] as const) {
    assert.equal(footerBlockOf(newFooterBlock(type)), null, type);
  }
  assert.deepEqual(footerBlockOf({ id: 'x', type: 'SLOGAN', visible: false }), {
    id: 'x',
    type: 'SLOGAN',
    visible: false,
  });
});

test('footer blocks: https links only, at least one, both languages for text, 12 blocks at most', () => {
  assert.equal(isHttpsLink('https://facebook.com/lucyspa'), true);
  for (const bad of [
    'http://x.example',
    'javascript:alert(1)',
    '//evil.example',
    '/vi/services',
    'https://',
    'https://a b',
    `https://x.example/${'a'.repeat(300)}`,
  ]) {
    assert.equal(isHttpsLink(bad), false, bad);
  }
  assert.equal(isSiteLink('/vi/services'), true);
  assert.equal(isSiteLink('/{locale}/services'), true);
  assert.equal(isSiteLink('/services'), false);
  assert.equal(isSiteLink('//evil.example'), false);
  assert.equal(isSiteLink('data:text/html,x'), false);
  // Social: empty fields are none, at least one https link is needed.
  const cleaned = footerBlockOf(social({ facebook: ' https://facebook.com/lucyspa ', zalo: '  ' }));
  assert.equal(
    cleaned?.type === 'SOCIAL' ? cleaned.urls.facebook : '',
    'https://facebook.com/lucyspa',
  );
  assert.equal(cleaned?.type === 'SOCIAL' ? cleaned.urls.zalo : '', null);
  assert.equal(footerBlockOf(social({})), null);
  assert.equal(footerBlockOf(social({ tiktok: 'http://tiktok.com/x' })), null);
  // App: one https link is enough, the other may stay empty.
  const app = footerBlockOf({
    id: 'a',
    type: 'APP',
    visible: true,
    googlePlayUrl: 'https://play.google.com/x',
    appStoreUrl: '',
  });
  assert.equal(app?.type === 'APP' ? app.appStoreUrl : 'x', null);
  assert.equal(
    footerBlockOf({ id: 'a', type: 'APP', visible: true, googlePlayUrl: 'x', appStoreUrl: null }),
    null,
  );
  // Text: both languages, line breaks kept, 300 characters.
  const text = footerBlockOf({
    id: 't',
    type: 'TEXT',
    visible: true,
    textVi: ' Một  dòng\n\n\n\nHai ',
    textEn: 'One',
  });
  assert.equal(text?.type === 'TEXT' ? text.textVi : '', 'Một dòng\n\nHai');
  assert.equal(
    footerBlockOf({ id: 't', type: 'TEXT', visible: true, textVi: 'Một', textEn: '' }),
    null,
  );
  assert.equal(
    footerBlockOf({ id: 't', type: 'TEXT', visible: true, textVi: 'a'.repeat(301), textEn: 'b' }),
    null,
  );
  // The list: 12 at most.
  const many = Array.from({ length: 13 }, () => ({
    id: newBlockId(),
    type: 'SLOGAN' as const,
    visible: true,
  }));
  assert.equal(problem({ footerBlocks: many }), 'footerBlocks');
  assert.equal(problem({ footerBlocks: many.slice(0, 12) }), null);
});

test('footer blocks: a link list needs both title languages or none, and every link both names and an address', () => {
  const link = { labelVi: 'Dịch vụ', labelEn: 'Services', url: '/{locale}/services' };
  const list = (patch: object) => ({
    id: 'l',
    type: 'LINKS' as const,
    visible: true,
    titleVi: null,
    titleEn: null,
    items: [link],
    ...patch,
  });
  assert.notEqual(footerBlockOf(list({})), null);
  assert.notEqual(footerBlockOf(list({ titleVi: 'Khám phá', titleEn: 'Explore' })), null);
  assert.equal(footerBlockOf(list({ titleVi: 'Khám phá' })), null);
  assert.equal(footerBlockOf(list({ items: [] })), null);
  assert.equal(footerBlockOf(list({ items: Array.from({ length: 9 }, () => link) })), null);
  assert.equal(footerBlockOf(list({ items: [{ ...link, labelEn: '' }] })), null);
  assert.equal(footerBlockOf(list({ items: [{ ...link, url: 'http://x.example' }] })), null);
  assert.equal(footerBlockOf(list({ items: [{ ...link, labelVi: 'a'.repeat(41) }] })), null);
  // Image: a picture is required, its link is optional but must be safe.
  assert.equal(
    footerBlockOf({ id: 'i', type: 'IMAGE', visible: true, mediaId: '', linkUrl: null }),
    null,
  );
  assert.equal(
    footerBlockOf({
      id: 'i',
      type: 'IMAGE',
      visible: true,
      mediaId: 'm',
      linkUrl: 'javascript:alert(1)',
    }),
    null,
  );
  const image = footerBlockOf({
    id: 'i',
    type: 'IMAGE',
    visible: true,
    mediaId: 'm',
    linkUrl: ' ',
  });
  assert.equal(image?.type === 'IMAGE' ? image.linkUrl : 'x', null);
});

test('footer blocks: the saved request carries them cleaned, and a change in order or visibility counts as a change', () => {
  const first = social({ facebook: ' https://facebook.com/x ' });
  const second: WebsiteFooterBlock = { id: newBlockId(), type: 'SLOGAN', visible: true };
  const form = { ...base, footerBlocks: [first, second] };
  const result = shopInfoInputOf(form);
  assert.ok('body' in result);
  const sent = result.body.footerBlocks[0];
  assert.equal(sent?.type === 'SOCIAL' ? sent.urls.facebook : '', 'https://facebook.com/x');
  assert.equal(shopInfoChanged(form, base), true);
  assert.equal(shopInfoChanged({ ...form, footerBlocks: [second, first] }, form), true, 'order');
  assert.equal(
    shopInfoChanged({ ...form, footerBlocks: [first, { ...second, visible: false }] }, form),
    true,
    'visibility',
  );
  assert.equal(shopInfoChanged({ ...form, footerBlocks: [first, second] }, form), false);
  // A copy made by the form never shares nested lists with the response.
  const copy = formOfShopInfo({ ...response, footerBlocks: [first] });
  assert.notEqual(copy.footerBlocks[0], first);
  assert.deepEqual(copy.footerBlocks, [first]);
});

test('the server names the footer when it refuses a block, and a picture without alt text is the block or the hero', () => {
  assert.equal(
    shopInfoServerProblem({ code: 'VALIDATION_FAILED', field: 'footerBlocks' }),
    'footerBlocks',
  );
  assert.equal(
    shopInfoServerProblem({ code: 'MEDIA_ALT_REQUIRED', field: 'footerBlocks' }),
    'footerBlocks',
  );
  assert.equal(
    shopInfoServerProblem({ code: 'MEDIA_ALT_REQUIRED', field: 'heroMediaId' }),
    'heroMediaId',
  );
  assert.equal(shopInfoServerProblem({ code: 'MEDIA_ALT_REQUIRED' }), 'heroMediaId');
});

test('text is trimmed and collapsed, the optional link and branch are sent when set', () => {
  const result = shopInfoInputOf({
    ...base,
    taglineVi: '  Thư   Giãn ',
    mapUrl: ' https://maps.example.com/?q=Lucy+Spa ',
    hoursBranchId: 'b1',
    heroMediaId: 'm1',
  });
  assert.ok('body' in result);
  assert.equal(result.body.taglineVi, 'Thư Giãn');
  assert.equal(result.body.mapUrl, 'https://maps.example.com/?q=Lucy+Spa');
  assert.equal(result.body.hoursBranchId, 'b1');
  assert.equal(result.body.heroMediaId, 'm1');
});

test('the introduction is optional: empty is sent as null, text is cleaned, over 200 characters is named', () => {
  assert.equal(base.introVi, '');
  const set = shopInfoInputOf({ ...base, introVi: '  Mở   cửa mỗi ngày ', introEn: 'Welcome' });
  assert.ok('body' in set);
  assert.equal(set.body.introVi, 'Mở cửa mỗi ngày');
  assert.equal(set.body.introEn, 'Welcome');
  assert.equal(formOfShopInfo({ ...response, introEn: 'Welcome' }).introEn, 'Welcome');
  assert.equal(problem({ introVi: 'x'.repeat(200) }), null);
  assert.equal(problem({ introVi: 'x'.repeat(201) }), 'introVi');
  assert.equal(problem({ introEn: 'x'.repeat(201) }), 'introEn');
});

test('the first invalid field is named', () => {
  assert.equal(problem({ taglineVi: '  ' }), 'taglineVi');
  assert.equal(problem({ taglineEn: 'x'.repeat(121) }), 'taglineEn');
  assert.equal(problem({ address: '' }), 'address');
  assert.equal(problem({ hotline: 'call us' }), 'hotline');
  assert.equal(problem({ hotline: '12345' }), 'hotline');
  assert.equal(problem({ mapUrl: 'http://maps.example.com' }), 'mapUrl');
  assert.equal(problem({ mapUrl: 'https://' }), 'mapUrl');
  assert.equal(problem({ taglineVi: '', address: '' }), 'taglineVi');
});

test('the Facebook page and Zalo contact are optional: empty is sent as null, a malformed one is named', () => {
  const result = shopInfoInputOf({
    ...base,
    facebookUrl: '  https://www.facebook.com/lucyspa.danang ',
    zaloContact: ' 0934   936 101 ',
  });
  assert.ok('body' in result);
  assert.equal(result.body.facebookUrl, 'https://www.facebook.com/lucyspa.danang');
  assert.equal(result.body.zaloContact, '0934 936 101');
  const empty = shopInfoInputOf({ ...base, facebookUrl: '  ', zaloContact: '' });
  assert.ok('body' in empty);
  assert.equal(empty.body.facebookUrl, null);
  assert.equal(empty.body.zaloContact, null);
  assert.equal(problem({ facebookUrl: 'https://example.com/lucyspa' }), 'facebookUrl');
  assert.equal(problem({ facebookUrl: 'facebook.com/lucyspa.danang' }), 'facebookUrl');
  assert.equal(problem({ zaloContact: 'zalo' }), 'zaloContact');
  assert.equal(problem({ zaloContact: 'http://zalo.me/0934936101' }), 'zaloContact');
});

test('changed ignores whitespace-only edits', () => {
  assert.equal(shopInfoChanged(base, { ...base, address: `  ${base.address}  ` }), false);
  assert.equal(shopInfoChanged(base, { ...base, hotline: '0934 936 102' }), true);
  assert.equal(shopInfoChanged(base, { ...base, heroMediaId: 'm1' }), true);
});

test('server refusals map to a field', () => {
  assert.equal(shopInfoServerProblem({ code: 'VALIDATION_FAILED', field: 'hotline' }), 'hotline');
  assert.equal(
    shopInfoServerProblem({ code: 'MEDIA_ALT_REQUIRED', field: 'heroMediaId' }),
    'heroMediaId',
  );
  assert.equal(
    shopInfoServerProblem({ code: 'VALIDATION_FAILED', field: 'expectedVersion' }),
    null,
  );
  assert.equal(shopInfoServerProblem({ code: 'CONFLICT' }), null);
  assert.equal(shopInfoServerProblem(new Error('x')), null);
  assert.equal(shopInfoServerProblem(null), null);
});

const customFact = (patch: object = {}) => ({
  id: '8f6f2a4e-5b0c-4a53-9f4e-2f9a4a1c7d10',
  kind: 'CUSTOM' as const,
  visible: true,
  icon: 'sparkles' as const,
  textVi: 'Thông tin bổ sung',
  textEn: 'Additional information',
  ...patch,
});

test('facts strip: a custom line needs both languages within 80 characters; built-ins carry no text', () => {
  assert.equal(problem({ facts: [...base.facts, customFact()] }), null);
  assert.equal(problem({ facts: [...base.facts, customFact({ textEn: ' ' })] }), 'facts');
  assert.equal(
    problem({ facts: [...base.facts, customFact({ textVi: 'x'.repeat(81) })] }),
    'facts',
  );
  assert.equal(problem({ facts: [...base.facts, customFact({ icon: null })] }), 'facts');
  const sent = shopInfoInputOf({
    ...base,
    factsVisible: false,
    facts: [customFact({ textVi: '  Thông  tin  bổ sung ' }), ...base.facts],
  });
  assert.ok('body' in sent);
  assert.equal(sent.body.factsVisible, false);
  assert.equal(sent.body.facts[0]?.textVi, 'Thông tin bổ sung');
  assert.equal(sent.body.facts.length, 4);
});

test('featured groups: descriptions are optional, cleaned, and at most 120 characters', () => {
  const group = (patch: object = {}) => ({
    code: 'NAIL',
    descriptionVi: '  Móng   gọn gàng ',
    descriptionEn: '',
    ...patch,
  });
  const sent = shopInfoInputOf({ ...base, featuredGroups: [group()] });
  assert.ok('body' in sent);
  assert.deepEqual(sent.body.featuredGroups, [
    { code: 'NAIL', descriptionVi: 'Móng gọn gàng', descriptionEn: null },
  ]);
  assert.equal(
    problem({ featuredGroups: [group({ descriptionVi: 'x'.repeat(121) })] }),
    'featuredGroups',
  );
});

test('why section: off and empty is sent as is; turning it on needs both titles and a card with all four texts', () => {
  const card = (patch: object = {}) => ({
    id: '3b1d6c0a-7a5e-4e55-8a0b-0c4b0b6b9a11',
    icon: 'leaf' as const,
    headingVi: 'Dụng cụ sạch',
    headingEn: 'Clean tools',
    descriptionVi: 'Mỗi khách một bộ.',
    descriptionEn: 'One set per guest.',
    ...patch,
  });
  assert.equal(base.whyVisible, false);
  assert.equal(base.whyTitleVi, '');
  assert.equal(problem({ whyVisible: true }), 'whyTitleVi');
  assert.equal(problem({ whyVisible: true, whyTitleVi: 'Vì sao' }), 'whyTitleEn');
  assert.equal(problem({ whyVisible: true, whyTitleVi: 'Vì sao', whyTitleEn: 'Why' }), 'whyCards');
  assert.equal(
    problem({ whyVisible: true, whyTitleVi: 'Vì sao', whyTitleEn: 'Why', whyCards: [card()] }),
    null,
  );
  // Off, a half-written section may be saved (a draft), but a card that is filled in must still be valid.
  assert.equal(problem({ whyCards: [card({ descriptionEn: '' })] }), 'whyCards');
  assert.equal(problem({ whyCards: [card({ headingVi: 'x'.repeat(61) })] }), 'whyCards');
  assert.equal(problem({ whyCards: [card({ descriptionVi: 'x'.repeat(201) })] }), 'whyCards');
  assert.equal(problem({ whyTitleVi: 'x'.repeat(81) }), 'whyTitleVi');
});

test('changes in the lists count as unsaved changes, and only real ones', () => {
  assert.equal(shopInfoChanged(base, formOfShopInfo(response)), false);
  assert.equal(shopInfoChanged(base, { ...base, factsVisible: false }), true);
  assert.equal(shopInfoChanged(base, { ...base, facts: [...base.facts].reverse() }), true);
  assert.equal(shopInfoChanged(base, { ...base, whyVisible: true }), true);
  assert.equal(shopInfoChanged(base, { ...base, whyTitleVi: '  ' }), false);
});

// New (Owner, 2026-10-31, ninth pasted message): the account section is managed with the shop profile.
const perk = (patch: Partial<WebsiteAccountPerk> = {}): WebsiteAccountPerk => ({
  id: newBlockId(),
  visible: true,
  titleVi: 'Cần hỗ trợ?',
  titleEn: 'Need help?',
  bodyVi: 'Liên hệ với chúng tôi. [Liên hệ](/{locale}/contact)',
  bodyEn: 'Contact us. [Contact](/{locale}/contact)',
  ...patch,
});
const perksOf = (items: WebsiteAccountPerk[], patch: Partial<WebsiteAccountPerks> = {}) => ({
  ...base.accountPerks,
  items,
  ...patch,
});

test('account section: a shown row needs both languages and valid text; a hidden row may be a draft; the section on needs both titles', () => {
  assert.equal(problem({}), null);
  assert.equal(problem({ accountPerks: perksOf([perk()]) }), null);
  // a shown row missing a language, a title or a text is refused (named "accountPerks"), and perkProblems says which field
  const noEnglish = perk({ titleEn: '', bodyEn: '' });
  assert.deepEqual(perkProblems(noEnglish), ['titleEn', 'bodyEn']);
  assert.equal(problem({ accountPerks: perksOf([noEnglish]) }), 'accountPerks');
  // hidden: the same half-written row is kept as a draft
  assert.equal(problem({ accountPerks: perksOf([{ ...noEnglish, visible: false }]) }), null);
  // what a row holds must still be allowed: too long, raw HTML, a heading, a bad link
  assert.equal(
    problem({ accountPerks: perksOf([perk({ bodyVi: 'x'.repeat(601) })]) }),
    'accountPerks',
  );
  assert.equal(
    problem({ accountPerks: perksOf([perk({ bodyVi: 'Có <b>HTML</b>' })]) }),
    'accountPerks',
  );
  assert.equal(
    problem({ accountPerks: perksOf([perk({ bodyEn: '## Heading' })]) }),
    'accountPerks',
  );
  assert.equal(
    problem({ accountPerks: perksOf([perk({ bodyEn: '[x](javascript:alert(1))' })]) }),
    'accountPerks',
  );
  assert.equal(
    problem({ accountPerks: perksOf([{ ...perk({ bodyEn: '## Heading' }), visible: false }]) }),
    'accountPerks',
  );
  // the section on: both titles; off: a draft without titles is fine
  assert.equal(problem({ accountPerks: perksOf([perk()], { titleEn: '' }) }), 'accountPerks');
  assert.equal(problem({ accountPerks: perksOf([perk()], { titleEn: '', visible: false }) }), null);
  assert.equal(
    problem({ accountPerks: perksOf([perk()], { titleVi: 'x'.repeat(81) }) }),
    'accountPerks',
  );
  // at most twelve rows
  const many = Array.from({ length: 13 }, () => perk());
  assert.equal(problem({ accountPerks: perksOf(many) }), 'accountPerks');
  assert.equal(problem({ accountPerks: perksOf(many.slice(0, 12)) }), null);
});

// Migration (Owner, 2026-11-01, second message): the account section has no place any more (the home page's alone, the cosmetics list has its own questions and banner); the old assertions pinned HOME / COSMETICS / BOTH and `perksForPage`. The requirement that replaced them: the home page draws the section whatever an old stored place said, the cosmetics list never draws it, and a `placement` key is not read.
test('account section: a row is saved as typed after cleaning, in the order kept, with no place; changes count as unsaved', () => {
  const rows = [perk({ titleVi: '  Một   ', bodyVi: '  Dòng.  ' }), perk({ titleVi: 'Hai' })];
  const result = shopInfoInputOf({
    ...base,
    accountPerks: perksOf(rows),
  });
  assert.ok('body' in result);
  if (!('body' in result)) return;
  assert.equal('placement' in result.body.accountPerks, false);
  assert.deepEqual(
    result.body.accountPerks.items.map((row) => [row.titleVi, row.bodyVi]),
    [
      ['Một', 'Dòng.'],
      ['Hai', rows[1]!.bodyVi],
    ],
  );
  assert.equal(
    shopInfoChanged(base, { ...base, accountPerks: perksOf([], { visible: false }) }),
    true,
  );
  assert.equal(
    shopInfoChanged(base, {
      ...base,
      accountPerks: { ...base.accountPerks, items: [...base.accountPerks.items].reverse() },
    }),
    false,
    'one row: the same order',
  );
  assert.equal(
    shopInfoChanged(base, {
      ...base,
      accountPerks: { ...base.accountPerks, titleVi: 'Tiêu đề khác' },
    }),
    true,
  );
  // a server refusal naming the field is shown under the section
  assert.equal(
    shopInfoServerProblem({ code: 'VALIDATION_FAILED', field: 'accountPerks' }),
    'accountPerks',
  );
  // the copy of the form is deep: editing a row of the copy never changes the loaded record
  const copy = formOfShopInfo(response);
  copy.accountPerks.items[0]!.titleVi = 'Đã sửa';
  assert.equal(response.accountPerks.items[0]!.titleVi, 'Quản lý lịch hẹn');
});

// New (Owner, 2026-11-01): the cosmetics list's questions are the same kind of section, without a place and with their own field name.
const faqOf = (items: WebsiteAccountPerk[], patch: Partial<WebsiteCosmeticsFaq> = {}) => ({
  ...base.cosmeticsFaq,
  items,
  ...patch,
});

test('cosmetics questions: the same rules as the account section, named cosmeticsFaq, with no place', () => {
  assert.equal(
    problem({
      cosmeticsFaq: faqOf([perk()], {
        visible: true,
        titleVi: 'Câu hỏi thường gặp',
        titleEn: 'FAQ',
      }),
    }),
    null,
  );
  // on without a title in both languages, or with a shown question missing a language, is refused
  assert.equal(problem({ cosmeticsFaq: faqOf([perk()], { visible: true }) }), 'cosmeticsFaq');
  assert.equal(
    problem({
      cosmeticsFaq: faqOf([perk({ bodyEn: '' })], {
        visible: true,
        titleVi: 'Câu hỏi',
        titleEn: 'FAQ',
      }),
    }),
    'cosmeticsFaq',
  );
  // a hidden row may be a draft (a shown one never may, whatever the section does)
  assert.equal(problem({ cosmeticsFaq: faqOf([perk({ bodyEn: '', visible: false })]) }), null);
  // the request carries the section, cleaned, and no place
  const result = shopInfoInputOf({
    ...base,
    cosmeticsFaq: faqOf([perk({ titleVi: '  Giao hàng  thế nào?  ' })], {
      visible: true,
      titleVi: ' Câu hỏi ',
      titleEn: 'FAQ',
    }),
  });
  assert.ok(!('problem' in result));
  if ('body' in result) {
    assert.equal(result.body.cosmeticsFaq.items[0]?.titleVi, 'Giao hàng thế nào?');
    assert.equal(result.body.cosmeticsFaq.titleVi, 'Câu hỏi');
    assert.equal('placement' in result.body.cosmeticsFaq, false);
  }
  // a change is noticed, a server refusal naming the field is shown under the section, the copy is deep
  assert.equal(shopInfoChanged(base, { ...base, cosmeticsFaq: faqOf([perk()]) }), true);
  assert.equal(
    shopInfoServerProblem({ code: 'VALIDATION_FAILED', field: 'cosmeticsFaq' }),
    'cosmeticsFaq',
  );
  const withRow = formOfShopInfo({ ...response, cosmeticsFaq: faqOf([perk()]) });
  const copy = formOfShopInfo({ ...response, cosmeticsFaq: withRow.cosmeticsFaq });
  copy.cosmeticsFaq.items[0]!.titleVi = 'Đã sửa';
  assert.notEqual(withRow.cosmeticsFaq.items[0]!.titleVi, 'Đã sửa');
});
