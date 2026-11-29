import {
  LOYALTY_TIERS_V1,
  type CustomerComboUseResponse,
  type CustomerLedgerItemResponse,
  type LoyaltyWalletResponse,
} from '@lucy-spa/contracts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  CustomerLoyaltyScreen,
  PagedSection,
  TiersSection,
  WalletCard,
} from '../../components/customer/screens/loyalty';
import { CustomerContext } from '../../components/customer/session';
import { getCustomerDictionary } from '../../i18n/customer';
import { customerLoyaltyDictionary } from '../../i18n/customer-loyalty';
import type { Locale } from '../../i18n/locales';
import { ApiClient } from '../api/client';
import {
  comboTone,
  formatDay,
  formatSignedPoints,
  giftTone,
  historyText,
  referralTone,
  tierMarks,
  tierRows,
  usedByText,
} from './loyalty';

const vi = customerLoyaltyDictionary('vi');
const en = customerLoyaltyDictionary('en');

const entry = (over: Partial<CustomerLedgerItemResponse>): CustomerLedgerItemResponse => ({
  id: 'e1',
  wallet: 'SPA',
  kind: 'EARNED',
  points: 10,
  createdAt: '2026-10-05T18:30:00.000Z',
  ...over,
});

test('dates are the Vietnam calendar day; points carry a plus or a true minus', () => {
  // 18:30 UTC is already the next day in Vietnam (UTC+7).
  assert.equal(formatDay('2026-10-05T18:30:00.000Z', 'vi'), '06/10/2026');
  assert.equal(formatDay('2026-10-05T10:30:00.000Z', 'en'), '05/10/2026');
  assert.equal(formatSignedPoints(1250, 'vi'), '+1.250');
  assert.equal(formatSignedPoints(-20, 'en'), '−20');
  assert.equal(formatSignedPoints(0, 'en'), '0');
});

test('the points history reads in simple words and never shows a staff reason', () => {
  assert.equal(historyText(entry({}), vi), 'Tích điểm từ hóa đơn');
  assert.equal(
    historyText(entry({ kind: 'TAKEN_BACK', points: -10 }), en),
    'Taken back for an invoice',
  );
  assert.equal(historyText(entry({ kind: 'REFERRAL' }), vi), 'Thưởng giới thiệu');
  assert.equal(historyText(entry({ kind: 'ADJUSTED' }), vi), 'Điều chỉnh bởi Lucy Spa');
  assert.equal(historyText(entry({ kind: 'ADJUSTED' }), en), 'Adjusted by Lucy Spa');
});

test('a combo use shows the owner as "you" and a relative only by a masked name', () => {
  const use = (over: Partial<CustomerComboUseResponse>): CustomerComboUseResponse => ({
    id: 'u',
    usedAt: '2026-10-05T03:00:00.000Z',
    comboNameVi: 'Combo',
    comboNameEn: 'Combo',
    serviceNameVi: 'Massage',
    serviceNameEn: 'Massage',
    sessionKind: 'PAID',
    usedBy: 'OWNER',
    recipientMasked: null,
    branchName: 'Đà Nẵng',
    ...over,
  });
  assert.equal(usedByText(use({}), vi), 'Bạn');
  assert.equal(
    usedByText(use({ usedBy: 'RELATIVE', recipientMasked: 'N••• T••• L•••' }), vi),
    'Người thân: N••• T••• L•••',
  );
  assert.equal(usedByText(use({ usedBy: 'RELATIVE' }), en), 'Relative');
});

test('status tones: only what can be used now is green; a paused combo is a warning', () => {
  assert.equal(comboTone('ACTIVE'), 'success');
  assert.equal(comboTone('PAUSED'), 'warning');
  assert.equal(comboTone('USED_UP'), 'neutral');
  assert.equal(comboTone('EXPIRED'), 'neutral');
  assert.equal(giftTone('ACTIVE'), 'success');
  assert.equal(giftTone('VOIDED'), 'neutral');
  assert.equal(referralTone('REWARDED'), 'success');
  assert.equal(referralTone('WAITING'), 'neutral');
});

test('both languages carry every text and neither says "khám"', () => {
  const keys = (value: unknown, prefix = ''): string[] =>
    value && typeof value === 'object'
      ? Object.entries(value).flatMap(([key, inner]) => keys(inner, `${prefix}${key}.`))
      : [prefix];
  assert.deepEqual(keys(vi), keys(en));
  assert.doesNotMatch(JSON.stringify(vi), /khám/i);
});

function render(locale: Locale) {
  const t = getCustomerDictionary(locale);
  return renderToStaticMarkup(
    <AppRouterContext.Provider value={{ push: () => undefined } as never}>
      <CustomerContext.Provider
        value={{
          locale,
          t,
          api: new ApiClient({ onUnauthenticated: () => undefined }),
          base: `/${locale}/account`,
          sessionLost: false,
        }}
      >
        <CustomerLoyaltyScreen />
      </CustomerContext.Provider>
    </AppRouterContext.Provider>,
  );
}

test('the page opens with its single heading, then loads; nothing is shown before the server answers', () => {
  const html = render('vi');
  assert.equal(html.match(/<h1/g)?.length, 1);
  assert.match(html, /Điểm thưởng và ưu đãi/);
  assert.doesNotMatch(html, /Lịch sử điểm|Combo của tôi|Quà tặng của tôi/);
  assert.match(render('en'), /Points and rewards/);
});

test('the tier table is the shared version 1 table, five tiers with a discount, never typed in the page', () => {
  const rows = tierRows();
  assert.deepEqual(
    rows.map((row) => [row.tier, row.fromPoints, row.discountPercent]),
    [
      ['SILVER', 500, 3],
      ['GOLD', 1000, 4],
      ['PLATINUM', 3000, 5],
      ['DIAMOND', 5000, 7],
      ['RUBY', 10000, 9],
    ],
  );
  // Every row comes from the contract table: a change there changes the page.
  assert.equal(rows.length, LOYALTY_TIERS_V1.filter((entry) => entry.tier !== 'NONE').length);
  assert.ok(
    rows.every((row, index) => index === 0 || row.fromPoints > rows[index - 1]!.fromPoints),
  );
});

function renderCard(locale: Locale, wallet: LoyaltyWalletResponse) {
  return renderToStaticMarkup(
    <CustomerContext.Provider
      value={{
        locale,
        t: getCustomerDictionary(locale),
        api: new ApiClient({ onUnauthenticated: () => undefined }),
        base: `/${locale}/account`,
        sessionLost: false,
      }}
    >
      <WalletCard wallet={wallet} />
    </CustomerContext.Provider>,
  );
}

test('the Beauty card shows the real tier percent of the Beauty wallet, like the Spa card (P6-11)', () => {
  const beauty: LoyaltyWalletResponse = {
    wallet: 'BEAUTY',
    balancePoints: 1200,
    tier: 'GOLD',
    memberDiscountBp: 400,
    nextTier: 'PLATINUM',
    pointsToNextTier: 1800,
  };
  for (const locale of ['vi', 'en'] as const) {
    const html = renderCard(locale, beauty);
    assert.match(html, /4%/, locale);
    assert.doesNotMatch(html, /mở bán|Beauty opens/);
  }
  // No tier yet: the same wording as the Spa card, not a "coming soon" notice.
  const none = renderCard('vi', {
    ...beauty,
    balancePoints: 40,
    tier: 'NONE',
    memberDiscountBp: 0,
    nextTier: 'SILVER',
    pointsToNextTier: 460,
  });
  assert.match(none, /Chưa có/);
  assert.doesNotMatch(none, /mở bán/);
  assert.match(renderCard('vi', { ...beauty, wallet: 'SPA' }), /4%/);
});

test('the tier table marks the customer tier of each wallet: one badge when equal, one per wallet when they differ', () => {
  const wallets = { SPA: 'Lucy Spa', BEAUTY: 'Lucy Beauty' } as const;
  const marks = (row: string, spa: string, beauty: string) =>
    tierMarks(row, spa, beauty, vi.tiers, wallets);
  assert.deepEqual(marks('GOLD', 'GOLD', 'GOLD'), ['Hạng của bạn']);
  assert.deepEqual(marks('GOLD', 'GOLD', 'SILVER'), ['Hạng của bạn ở Lucy Spa']);
  assert.deepEqual(marks('SILVER', 'GOLD', 'SILVER'), ['Hạng của bạn ở Lucy Beauty']);
  assert.deepEqual(marks('RUBY', 'GOLD', 'SILVER'), []);
  assert.deepEqual(marks('NONE', 'NONE', 'NONE'), []);
  assert.deepEqual(tierMarks('GOLD', 'GOLD', 'SILVER', en.tiers, wallets), [
    'Your tier in Lucy Spa',
  ]);
  const render = (spa: LoyaltyWalletResponse['tier'], beauty: LoyaltyWalletResponse['tier']) =>
    renderToStaticMarkup(
      <CustomerContext.Provider
        value={{
          locale: 'vi',
          t: getCustomerDictionary('vi'),
          api: new ApiClient({ onUnauthenticated: () => undefined }),
          base: '/vi/account',
          sessionLost: false,
        }}
      >
        <TiersSection spa={spa} beauty={beauty} />
      </CustomerContext.Provider>,
    );
  const different = render('GOLD', 'SILVER');
  assert.match(different, /Hạng của bạn ở Lucy Spa/);
  assert.match(different, /Hạng của bạn ở Lucy Beauty/);
  const same = render('GOLD', 'GOLD');
  // The table renders the row once for wide screens and once as a phone card: the same count for each mark.
  assert.equal(same.match(/Hạng của bạn/g)?.length, different.match(/ở Lucy Spa/g)?.length);
  assert.doesNotMatch(same, /ở Lucy/);
  assert.doesNotMatch(render('NONE', 'NONE'), /của bạn/);
});

test('a paged block is drawn at the size of its empty line while its first read is out, never as a table placeholder', () => {
  // Five tall placeholders collapsing one by one to a line each made the page 6948 px tall for about 150 ms on a phone (2516 px at rest) and
  // moved whatever a reader on a slow link had scrolled into (layout shifts 0.66 to 0.84): the first paint of a block is heading, hint, one line.
  const html = renderToStaticMarkup(
    <CustomerContext.Provider
      value={{
        locale: 'vi',
        t: getCustomerDictionary('vi'),
        api: new ApiClient({ onUnauthenticated: () => undefined }),
        base: '/vi/account',
        sessionLost: false,
      }}
    >
      <PagedSection
        title="Combo của tôi"
        hint="Lời giải thích"
        icon="sparkles"
        path="/api/v1/me/loyalty/combos"
        pageParam="combosPage"
        columns={[]}
        empty="Bạn chưa có combo nào."
      />
    </CustomerContext.Provider>,
  );
  assert.match(html, /Combo của tôi/);
  assert.match(html, /Lời giải thích/);
  assert.match(html, /<p class="ls-empty-line" role="status">Đang tải/);
  assert.doesNotMatch(html, /<table|ls-skeleton|aria-busy/);
  assert.doesNotMatch(html, /Bạn chưa có combo nào/, 'it is not yet known to be empty');
});

test('the tier section says how points are earned, in both languages', () => {
  assert.equal(
    vi.tiers.rule,
    '{amount} thanh toán = 1 điểm. Điểm không hết hạn. Hạng mới áp dụng từ lần thanh toán sau.',
  );
  // The amount is a formatted price (Intl, "₫"), filled in by the page; never typed into the copy.
  assert.match(en.tiers.rule, /\{amount\} paid = 1 point/);
  assert.match(en.tiers.rule, /never expire/);
  assert.match(en.tiers.rule, /next payment/);
});
