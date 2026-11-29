import type { PublicService, PublicServiceGroup } from '@lucy-spa/contracts';

// The sentences of the service list that the demo has a place for: the line over each group tile, the sentence under a group's title, the sentence beside a group's picture, and the
// short description on each card. The Owner's real words always win: the home card's sentence of a group (the shop profile) and the description of a service (the admin). Where there is none, a
// DRAFT stands in, and a draft is drawn only while the local review switch is on (`LUCY_SERVICES_FAQ_PREVIEW=1`, the same switch as the questions: never on a live site, never written to the catalog), so the
// Owner reads the whole page in the local build and approves each sentence in docs/SERVICES_COPY_APPROVAL.md. A draft names the service or the group and says nothing a source does not:
// no procedure, product, effect, promise or price (the demo's sample sentences are illustration, not content).

export interface GroupCopy {
  /** The line over the group's tile on "Tất cả". */
  tile: string;
  /** The sentence under the group's title on "Tất cả". */
  intro: string;
  /** The sentence beside the group's picture on its own page. */
  hero: string;
}

/** Drafts by the exact group code. */
export const GROUP_COPY_DRAFTS: Readonly<Record<string, GroupCopy>> = {
  GOI_DAU: {
    tile: 'Các gói gội đầu tại Lucy Spa.',
    intro: 'Chọn gói gội đầu theo thời gian và nhu cầu của bạn.',
    hero: 'Các gói gội đầu tại Lucy Spa. Xem thời gian dự kiến và giá của từng gói rồi chọn gói phù hợp.',
  },
  CHAM_SOC_DA_MAT: {
    tile: 'Các dịch vụ chăm sóc da mặt.',
    intro: 'Chọn dịch vụ chăm sóc da mặt theo thời gian và nhu cầu của bạn.',
    hero: 'Các dịch vụ chăm sóc da mặt tại Lucy Spa. Xem thời gian dự kiến và giá của từng dịch vụ rồi chọn.',
  },
  NAIL: {
    tile: 'Các dịch vụ làm móng.',
    intro: 'Chọn dịch vụ làm móng theo mẫu và nhu cầu của bạn.',
    hero: 'Các dịch vụ làm móng tại Lucy Spa. Xem thời gian dự kiến và giá của từng dịch vụ rồi chọn.',
  },
  MASSAGE: {
    tile: 'Các dịch vụ massage.',
    intro: 'Chọn dịch vụ massage theo thời gian và nhu cầu của bạn.',
    hero: 'Các dịch vụ massage tại Lucy Spa. Xem thời gian dự kiến và giá của từng dịch vụ rồi chọn.',
  },
};

/** Drafts by the exact service code (never by order or by a similar name). */
export const SERVICE_COPY_DRAFTS: Readonly<Record<string, string>> = {
  GOI_THUONG: 'Gói gội đầu cơ bản.',
  GOI_CAO_CAP: 'Gội bằng cặp dầu gội và dầu xả cao cấp.',
  GOI_DUONG_SINH: 'Gói gội đầu dưỡng sinh.',
  RUA_MAT_SACH_SAU: 'Rửa mặt sạch sâu cho da mặt.',
  TAY_TE_BAO_CHET: 'Tẩy tế bào chết cho da mặt.',
  MAT_NA_DUONG_CHAT: 'Đắp mặt nạ dưỡng chất cho da mặt.',
  MASSAGE_MAT_THU_GIAN: 'Massage thư giãn cho vùng mặt.',
  CHAM_DA_CO_BAN: 'Gói chăm sóc da cơ bản.',
  LAY_NHAN_MUN: 'Dịch vụ lấy nhân mụn.',
  DINH_DA_CHARM: 'Đính đá hoặc charm lên móng.',
  LOANG_XA_CU: 'Hiệu ứng loang hoặc xà cừ trên móng.',
  STICKER_NAIL: 'Dán sticker trang trí lên móng.',
  TRANG_GUONG_OMBRE_MAT_MEO: 'Tráng gương, ombre hoặc mắt mèo.',
  FRENCH_DAU_MONG: 'Kiểu French ở đầu móng.',
  PHA_GEL: 'Tháo lớp gel khỏi móng.',
  CAT_DA_SUA_FORM_MONG: 'Cắt da và sửa form móng.',
  PHA_MONG_UP: 'Tháo móng úp.',
  CUNG_MONG_TAO_CAU: 'Làm cứng móng và tạo cầu móng.',
  COMBO_CAT_DA_SON_GEL: 'Gói cắt da và sơn gel.',
  COMBO_CAT_DA_UP_MONG_SON_GEL: 'Gói cắt da, úp móng và sơn gel.',
  MASSAGE_CHAN_30: 'Massage chân trong 30 phút.',
  MASSAGE_CHAN_60: 'Massage chân trong 60 phút.',
  MASSAGE_CO_VAI_GAY: 'Massage vùng cổ, vai và gáy.',
};

/** The groups whose cards carry a small number (the demo numbers the head-wash and skin-care pages only), counted in the group's own order. */
export const NUMBERED_GROUPS: readonly string[] = ['GOI_DAU', 'CHAM_SOC_DA_MAT'];

/** The line over a group's tile: the Owner's home-card sentence, else the draft while the review switch is on, else none. */
export function tileLine(
  group: Pick<PublicServiceGroup, 'code'>,
  tagline: string | null,
  proposals: boolean,
): string | null {
  return tagline ?? (proposals ? (GROUP_COPY_DRAFTS[group.code]?.tile ?? null) : null);
}

/** The sentence under a group's title on "Tất cả". */
export function introLine(
  group: Pick<PublicServiceGroup, 'code'>,
  tagline: string | null,
  proposals: boolean,
): string | null {
  return tagline ?? (proposals ? (GROUP_COPY_DRAFTS[group.code]?.intro ?? null) : null);
}

/** The sentence beside a group's picture on its own page. */
export function heroLine(
  group: Pick<PublicServiceGroup, 'code'>,
  tagline: string | null,
  proposals: boolean,
): string | null {
  return tagline ?? (proposals ? (GROUP_COPY_DRAFTS[group.code]?.hero ?? null) : null);
}

/** The description on a card: the Owner's own (the admin), else the draft for that exact code while the review switch is on, else none. */
export function cardDescription(
  service: Pick<PublicService, 'code' | 'description'>,
  proposals: boolean,
): string | null {
  const own = service.description?.trim();
  if (own) return own;
  return proposals ? (SERVICE_COPY_DRAFTS[service.code] ?? null) : null;
}
