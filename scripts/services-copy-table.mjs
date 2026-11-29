// Writes docs/SERVICES_COPY_APPROVAL.md: every sentence of the service list that is a DRAFT (the line over each group tile, the sentence under a group's title, the sentence beside a group's picture, the
// description of each card) next to the Owner's own words where the catalog or the shop profile already has them. A draft is drawn only in the local review build (LUCY_SERVICES_FAQ_PREVIEW=1); it is never
// written to the catalog or the shop profile, and it stays out of a live site until the Owner approves it row by row.
//   node --import tsx scripts/services-copy-table.mjs [http://localhost:3101]
// Reads the scratch API only (GET /api/v1/public/services and /public/site); writes one file; no database access.
import { writeFileSync } from 'node:fs';
import { GROUP_COPY_DRAFTS, SERVICE_COPY_DRAFTS } from '../apps/web/src/lib/services-copy.ts';

const api = process.argv[2] ?? 'http://localhost:3101';
const get = async (path) => {
  const response = await fetch(`${api}/api/v1${path}`);
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  const body = await response.json();
  return body.data ?? body;
};
const catalog = await get('/public/services?locale=vi');
const site = await get('/public/site?locale=vi');
const cell = (text) => (text ? String(text).replace(/\|/g, '\\|') : '—');
const PENDING = '**ĐỀ XUẤT, chờ Chủ tiệm duyệt.** Chỉ hiện ở bản xem local.';
const groupRows = [];
for (const group of catalog.groups) {
  const own = site.featuredGroups?.find((entry) => entry.code === group.code)?.description ?? null;
  const draft = GROUP_COPY_DRAFTS[group.code];
  for (const [slot, where] of [
    ['tile', 'Dòng trên ô nhóm ở "Tất cả"'],
    ['intro', 'Câu dưới tên nhóm ở "Tất cả"'],
    ['hero', 'Câu cạnh ảnh đầu trang nhóm'],
  ]) {
    groupRows.push(
      `| ${group.name} | \`${group.code}\` | ${where} | ${cell(own)} | ${cell(draft?.[slot])} | ${own ? 'Có lời của Chủ tiệm (câu thẻ trang chủ): nó thắng, bản nháp không hiện.' : PENDING} |`,
    );
  }
}
const serviceRows = [];
for (const group of catalog.groups) {
  for (const service of group.services) {
    const own = service.description?.trim() || null;
    const draft = SERVICE_COPY_DRAFTS[service.code];
    serviceRows.push(
      `| ${group.name} | \`${service.code}\` | ${service.name} | ${cell(own)} | ${cell(draft)} | ${own ? 'Có mô tả của Chủ tiệm (trang quản trị): nó thắng.' : draft ? PENDING : 'Chưa có câu nào: thẻ không có dòng mô tả.'} |`,
    );
  }
}
const out = `# Bảng duyệt câu chữ trang Dịch vụ (mô tả thẻ và câu của nhóm)

Tạo bởi \`scripts/services-copy-table.mjs\` từ catalog và hồ sơ cửa hàng của **scratch** (số liệu production chưa đối chiếu). Bố cục các vị trí này đã chốt theo demo; **câu chữ thì chưa**: mỗi dòng "Bản nháp" dưới đây còn **chờ duyệt**.

- Chỗ nào Chủ tiệm đã viết (mô tả dịch vụ trong trang quản trị; câu thẻ nhóm ở trang chủ) thì dùng đúng lời đó; bản nháp không hiện.
- Bản nháp chỉ hiện ở bản xem local (cờ \`LUCY_SERVICES_FAQ_PREVIEW=1\`, cùng cờ với các câu hỏi chưa có nguồn). Production không hiện bản nháp, không ghi vào catalog hay hồ sơ cửa hàng. Khi duyệt, Chủ tiệm nhập câu vào trang quản trị (hoặc nói câu cần đổi); không có gì tự ghi.
- Bản nháp chỉ gọi tên dịch vụ hoặc nhóm. Không có quy trình, sản phẩm, hiệu quả, cam kết hay giá nào mà nguồn không nói. Câu "Gội bằng cặp dầu gội và dầu xả cao cấp." là lời của Chủ tiệm (README bộ ảnh).
- Các câu trong demo (ví dụ "Làm sạch bụi bẩn, bã nhờn…") là minh họa thiết kế, không được dùng làm nội dung.

## Nhóm

| Nhóm | Mã | Vị trí | Lời hiện có của Chủ tiệm | Bản nháp | Trạng thái |
| --- | --- | --- | --- | --- | --- |
${groupRows.join('\n')}

## Mô tả thẻ (theo mã dịch vụ)

| Nhóm | Mã | Dịch vụ | Mô tả hiện có của Chủ tiệm | Bản nháp | Trạng thái |
| --- | --- | --- | --- | --- | --- |
${serviceRows.join('\n')}

## Chưa có

- **Gội dưỡng sinh rút gọn:** chưa có dòng trong catalog, nên chưa có thẻ và chưa có câu (xem \`docs/SERVICES_RUT_GON_PROPOSAL.md\`).
- Dòng giới thiệu và câu tiêu đề phần câu hỏi của demo ("Những điều bạn có thể quan tâm.") là bản nháp trong mã (\`apps/web/src/components/public/services-faq.tsx\`), chỉ hiện ở bản xem local; chờ Chủ tiệm duyệt như các câu trên.
`;
writeFileSync(new URL('../docs/SERVICES_COPY_APPROVAL.md', import.meta.url), out);
console.log(`group rows ${groupRows.length}, service rows ${serviceRows.length}`);
