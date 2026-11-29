import type { PublicServiceGroup, PublicSiteResponse } from '@lucy-spa/contracts';
import type { Locale } from '../i18n/locales';
import { hoursLines } from './hours';
import { serviceEstimate, servicePrice } from './public-site-core';

// The questions under the service list (Owner, 2026-10-24): one set for "Tất cả" and one for each group, never one set for all. Every answer says where it comes from:
//  - `catalog`: built from the live service data (the estimated time and the listed price of each service, so a changed catalog changes the answer) and the
//    Owner's own interface sentences (the price note);
//  - `shop`: the shop profile the Owner keeps (opening hours, address, hotline);
//  - `policy`: the Owner's published policy page, quoted sentence by sentence with a link to the page, which stays the authority (Vietnamese only: the English
//    policy pages are not written yet);
//  - `owner`: a sentence the Owner wrote in an instruction (the pair of premium shampoo and conditioner is not two guests);
//  - `proposal`: a draft with no source. It is NOT shown on a live site: `proposals` stays false unless the local review switch is on (LUCY_SERVICES_FAQ_PREVIEW),
//    so the Owner can read the whole block in the local build and approve or reject each draft in docs/SERVICES_FAQ_APPROVAL.md.
// Nothing here describes a procedure, a product, an effect, a contraindication or a promise that no source states.

export type FaqSource = 'catalog' | 'shop' | 'policy' | 'owner' | 'proposal';

export type FaqBlock = { p: string } | { ul: string[] } | { link: { href: string; label: string } };

export interface FaqEntry {
  /** Stable id (also the row of docs/SERVICES_FAQ_APPROVAL.md). */
  id: string;
  source: FaqSource;
  question: string;
  blocks: FaqBlock[];
}

export interface FaqInput {
  locale: Locale;
  /** Every live group of the catalog. */
  groups: readonly PublicServiceGroup[];
  /** The chosen group code, or '' for "Tất cả". */
  group: string;
  /** The shop profile (hours, address, hotline); null while it could not be read. */
  site: Partial<Pick<PublicSiteResponse, 'hours' | 'address' | 'hotline'>> | null;
  /** The sentences of the service list the Owner already wrote (`getSiteText(locale).services`) and the word for a closed day. */
  text: { perNailNote: string; closed: string; policyLink: string };
}

const POLICY_BOOKING = 'chinh-sach-dat-lich';

const minutes = (locale: Locale, min: number, max: number) =>
  `${min === max ? min : `${min}–${max}`} ${locale === 'vi' ? 'phút' : 'min'}`;

function rangeOf(group: PublicServiceGroup, locale: Locale): string {
  const min = Math.min(...group.services.map((service) => service.estimatedMinMinutes));
  const max = Math.max(...group.services.map((service) => service.estimatedMaxMinutes));
  return minutes(locale, min, max);
}

const durationList = (group: PublicServiceGroup, locale: Locale) =>
  group.services.map((service) => `${service.name}: ${serviceEstimate(service, locale)}`);

const priceList = (group: PublicServiceGroup, locale: Locale) =>
  group.services.map((service) => `${service.name}: ${servicePrice(service, locale)}`);

export function buildServicesFaq(input: FaqInput): FaqEntry[] {
  const { locale, groups, group, site, text } = input;
  const vi = locale === 'vi';
  const policy = (slug: string) => ({
    link: { href: `/${locale}/${slug}`, label: text.policyLink },
  });
  const hotline = site?.hotline ?? null;
  const entries: FaqEntry[] = [];
  const chosen = group === '' ? null : (groups.find((entry) => entry.code === group) ?? null);

  // ---- the questions that read the catalog (both languages) -------------------------------------------------------------------------------------------------
  const durationOf = (target: PublicServiceGroup, id: string, question: string): FaqEntry => ({
    id,
    source: 'catalog',
    question,
    blocks: [
      {
        p: vi
          ? 'Mỗi dịch vụ có thời gian dự kiến riêng:'
          : 'Each service has its own estimated time:',
      },
      { ul: durationList(target, locale) },
    ],
  });
  const priceOf = (target: PublicServiceGroup, id: string, question: string): FaqEntry => ({
    id,
    source: 'catalog',
    question,
    blocks: [
      { p: vi ? 'Giá niêm yết hiện hành:' : 'The listed prices:' },
      { ul: priceList(target, locale) },
      ...perNailBlock([target]),
    ],
  });
  // The Owner's per-nail sentence belongs to the services priced by the nail, not to a list that also holds fixed prices: it is named by those services.
  const perNailBlock = (targets: readonly PublicServiceGroup[]): FaqBlock[] => {
    const names = targets.flatMap((target) =>
      target.services.filter((service) => service.pricingUnit === 'PER_NAIL').map((s) => s.name),
    );
    return names.length > 0 ? [{ p: `${names.join(', ')}: ${text.perNailNote}` }] : [];
  };
  const bookingEntries = (prefix: string): FaqEntry[] =>
    vi
      ? [
          {
            id: `${prefix}-booking`,
            source: 'policy',
            question: 'Có cần đặt lịch trước không?',
            blocks: [
              {
                p: 'Đặt lịch online cần tài khoản. Khách chọn dịch vụ, số khách, kỹ thuật viên (nếu muốn) và giờ còn trống.',
              },
              {
                p: `Khách cũng có thể đặt qua hotline${hotline ? ` ${hotline}` : ''}, Facebook hoặc đến trực tiếp; khách đến không hẹn trước được phục vụ khi còn chỗ.`,
              },
              policy(POLICY_BOOKING),
            ],
          },
        ]
      : [];
  const lateEntry = (prefix: string): FaqEntry[] =>
    vi
      ? [
          {
            id: `${prefix}-late`,
            source: 'policy',
            question: 'Nếu đến trễ thì sao?',
            blocks: [
              {
                ul: [
                  'Lucy Spa giữ lịch 15 phút.',
                  'Trễ dưới 15 phút: dịch vụ có thể rút ngắn để không ảnh hưởng khách sau, giá giữ nguyên.',
                  'Trễ quá 15 phút: lịch có thể phải xếp sang giờ trống khác trong ngày hoặc đặt lại.',
                ],
              },
              policy(POLICY_BOOKING),
            ],
          },
        ]
      : [];
  const healthEntry = (prefix: string, question: string): FaqEntry[] =>
    vi
      ? [
          {
            id: `${prefix}-health`,
            source: 'policy',
            question,
            blocks: [
              {
                p: 'Khách báo trước với kỹ thuật viên nếu đang mang thai, có da nhạy cảm, dị ứng, vết thương hoặc vấn đề sức khỏe ảnh hưởng tới dịch vụ. Kỹ thuật viên có thể đề nghị đổi hoặc hoãn dịch vụ khi thấy không phù hợp.',
              },
              policy(POLICY_BOOKING),
            ],
          },
        ]
      : [];

  if (chosen === null) {
    const perGroup = groups.map((entry) => `${entry.name}: ${rangeOf(entry, locale)}`);
    entries.push(
      {
        id: 'all-duration',
        source: 'catalog',
        question: vi ? 'Mỗi dịch vụ mất bao lâu?' : 'How long does each service take?',
        blocks: [
          {
            p: vi
              ? 'Mỗi dịch vụ có thời gian dự kiến riêng; theo từng nhóm, từ ngắn nhất đến dài nhất:'
              : 'Each service has its own estimated time; by group, from the shortest to the longest:',
          },
          { ul: perGroup },
        ],
      },
      {
        id: 'all-price',
        source: 'catalog',
        question: vi ? 'Giá được tính thế nào?' : 'How are the prices worked out?',
        blocks: [
          {
            p: vi
              ? 'Mỗi dịch vụ có giá niêm yết ghi trên thẻ và trên trang chi tiết.'
              : 'Every service has a listed price on its card and on its page.',
          },
          ...perNailBlock(groups),
        ],
      },
      ...bookingEntries('all'),
    );
    if (site?.hours && site.hours.length > 0 && site.address) {
      const lines = hoursLines(site.hours, locale, text.closed).map(
        (line) => `${line.label}: ${line.value}`,
      );
      entries.push({
        id: 'all-hours',
        source: 'shop',
        question: vi ? 'Lucy Spa mở cửa lúc nào?' : 'When is Lucy Spa open?',
        blocks: [{ ul: lines }, { p: `${vi ? 'Địa chỉ' : 'Address'}: ${site.address}` }],
      });
    }
    if (vi) {
      entries.push({
        id: 'all-choose',
        source: 'proposal',
        question: 'Nên chọn dịch vụ nào?',
        blocks: [
          {
            p: `Bạn có thể xem từng nhóm ở trên, đối chiếu giá và thời gian dự kiến của từng dịch vụ rồi chọn. Nếu cần hỏi thêm, hãy hỏi qua hotline${hotline ? ` ${hotline}` : ''} hoặc tại tiệm.`,
          },
        ],
      });
    }
    return entries;
  }

  const code = chosen.code;
  const prefix = code.toLowerCase();
  const name = (target: string) => chosen.services.find((service) => service.code === target);
  const asks: Record<string, [string, string]> = {
    GOI_DAU: ['Mỗi gói gội đầu mất bao lâu?', 'Các gói gội đầu giá bao nhiêu?'],
    CHAM_SOC_DA_MAT: ['Chăm sóc da mất bao lâu?', 'Chăm sóc da giá bao nhiêu?'],
    NAIL: ['Làm nail mất bao lâu?', 'Giá làm nail tính thế nào?'],
    MASSAGE: ['Massage mất bao lâu?', 'Massage giá bao nhiêu?'],
  };
  const [askTime, askPrice] = asks[code] ?? [
    `Dịch vụ ${chosen.name} mất bao lâu?`,
    `Dịch vụ ${chosen.name} giá bao nhiêu?`,
  ];
  entries.push(
    durationOf(chosen, `${prefix}-duration`, vi ? askTime : `How long does ${chosen.name} take?`),
    priceOf(chosen, `${prefix}-price`, vi ? askPrice : `How much does ${chosen.name} cost?`),
  );

  if (code === 'GOI_DAU') {
    const pair = name('GOI_CAO_CAP');
    if (vi && pair) {
      entries.push({
        id: 'goi_dau-pair',
        source: 'owner',
        question: `${pair.name} là gì?`,
        blocks: [
          { p: 'Gội cặp là gội bằng cặp dầu gội và dầu xả cao cấp, không phải gội cho hai người.' },
        ],
      });
    }
    const plain = name('GOI_THUONG');
    const deep = name('GOI_DUONG_SINH');
    if (plain && deep) {
      entries.push({
        id: 'goi_dau-diff',
        source: 'catalog',
        question: vi
          ? `${plain.name} và ${deep.name} khác nhau thế nào?`
          : `How do ${plain.name} and ${deep.name} differ?`,
        blocks: [
          {
            p: vi
              ? 'Theo bảng giá hiện hành, hai gói khác nhau về thời gian dự kiến và giá:'
              : 'In the current price list the two differ in estimated time and price:',
          },
          {
            ul: [plain, deep].map(
              (service) =>
                `${service.name}: ${serviceEstimate(service, locale)}, ${servicePrice(service, locale)}`,
            ),
          },
        ],
      });
    }
    entries.push(...lateEntry(prefix));
    if (vi) {
      entries.push({
        id: 'goi_dau-choose',
        source: 'proposal',
        question: 'Nên chọn gói gội đầu nào?',
        blocks: [
          {
            p: `Bạn có thể so sánh thời gian dự kiến và giá của từng gói ở trên rồi chọn. Nếu cần hỏi thêm, hãy hỏi qua hotline${hotline ? ` ${hotline}` : ''} hoặc tại tiệm.`,
          },
        ],
      });
    }
  } else if (code === 'CHAM_SOC_DA_MAT') {
    entries.push(...healthEntry(prefix, 'Cần báo gì trước khi chăm da?'));
    if (vi) {
      entries.push({
        id: 'cham_soc_da_mat-choose',
        source: 'proposal',
        question: 'Nên chọn dịch vụ da nào?',
        blocks: [
          {
            p: 'Bạn có thể bắt đầu từ dịch vụ có thời gian và giá phù hợp ở danh sách trên. Nếu da đang nhạy cảm hoặc có vấn đề cần lưu ý, hãy báo trước với kỹ thuật viên.',
          },
        ],
      });
    }
  } else if (code === 'NAIL') {
    entries.push(...healthEntry(prefix, 'Cần báo gì trước khi làm nail?'), ...lateEntry(prefix));
    if (vi) {
      entries.push({
        id: 'nail-color',
        source: 'proposal',
        question: 'Có chọn màu móng trước không?',
        blocks: [{ p: 'Bạn có thể cùng kỹ thuật viên chọn màu và mẫu móng tại tiệm.' }],
      });
    }
  } else if (code === 'MASSAGE') {
    entries.push(...healthEntry(prefix, 'Cần báo gì trước khi massage?'), ...lateEntry(prefix));
    if (vi) {
      entries.push({
        id: 'massage-pressure',
        source: 'proposal',
        question: 'Có chỉnh mức lực được không?',
        blocks: [
          {
            p: 'Bạn có thể trao đổi với kỹ thuật viên về mức lực mong muốn trong lúc làm dịch vụ.',
          },
        ],
      });
    }
  } else if (vi) {
    // A group the Owner added later: only what the data and the policy say.
    entries.push(...lateEntry(prefix), {
      id: `${prefix}-ask`,
      source: 'proposal',
      question: `Hỏi thêm về ${chosen.name}?`,
      blocks: [{ p: `Bạn có thể hỏi qua hotline${hotline ? ` ${hotline}` : ''} hoặc tại tiệm.` }],
    });
  }
  return entries;
}

/** The entries a visitor sees: every sourced entry, and the proposals only while the local review switch is on. */
export const visibleFaq = (entries: readonly FaqEntry[], proposals: boolean): FaqEntry[] =>
  entries.filter((entry) => proposals || entry.source !== 'proposal');
