// Writes docs/SERVICES_FAQ_APPROVAL.md: every question of the service list's FAQ with the answer exactly as it is built from the scratch catalog and shop profile, its source and
// its approval status, so the Owner reads and approves the content row by row (the layout approval is not a content approval).
//   node --import tsx scripts/services-faq-table.mjs [http://localhost:3101]
// Reads the scratch API only (GET /api/v1/public/services and /public/site); writes one file; no database access.
import { writeFileSync } from 'node:fs';
import { buildServicesFaq } from '../apps/web/src/lib/services-faq.ts';

const api = process.argv[2] ?? 'http://localhost:3101';
const get = async (path) => {
  const response = await fetch(`${api}/api/v1${path}`);
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  const body = await response.json();
  return body.data ?? body;
};
const catalog = await get('/public/services?locale=vi');
const site = await get('/public/site?locale=vi');
const text = {
  perNailNote: 'Tính theo số ngón; số ngón và giá cuối cùng được chốt tại tiệm.',
  closed: 'Đóng cửa',
  policyLink: 'Xem chính sách đặt lịch',
};
const STATUS = {
  catalog: 'Dữ liệu catalog (đổi theo catalog). Chờ Chủ tiệm xác nhận cách hỏi và câu chữ.',
  shop: 'Dữ liệu hồ sơ cửa hàng. Chờ Chủ tiệm xác nhận cách hỏi và câu chữ.',
  policy:
    'Trích nguyên câu chính sách đã đăng, kèm liên kết. Chờ Chủ tiệm xác nhận việc ghép câu hỏi.',
  owner: 'Câu do Chủ tiệm viết trong chỉ dẫn (23/10/2026). Chờ Chủ tiệm xác nhận câu chữ.',
  proposal:
    '**ĐỀ XUẤT, không có nguồn, chờ duyệt. KHÔNG hiện trên site thật** (chỉ hiện ở bản xem local).',
};
const SOURCE = {
  catalog:
    'catalog (thời gian dự kiến, giá niêm yết); câu "tính theo số ngón" của Chủ tiệm chỉ nói về các dịch vụ tính theo ngón',
  shop: 'hồ sơ cửa hàng (giờ mở cửa, địa chỉ)',
  policy: 'trang chính sách đặt lịch dịch vụ đã đăng (cập nhật 15/10/2026 trong scratch)',
  owner: 'chỉ dẫn của Chủ tiệm 23/10/2026 và README_CLAUDE.md của bộ ảnh',
  proposal: 'chưa có nguồn: bản soạn của người dựng',
};
const plain = (blocks) =>
  blocks
    .map((block) =>
      'p' in block
        ? block.p
        : 'ul' in block
          ? block.ul.map((line) => `• ${line}`).join('<br>')
          : `[${block.link.label}](${block.link.href})`,
    )
    .join('<br>');
const tabs = [['', 'Tất cả'], ...catalog.groups.map((group) => [group.code, group.name])];
const rows = [];
for (const [code, label] of tabs) {
  for (const entry of buildServicesFaq({
    locale: 'vi',
    groups: catalog.groups,
    group: code,
    site,
    text,
  })) {
    rows.push(
      `| ${label} | \`${entry.id}\` | ${entry.question} | ${plain(entry.blocks)} | ${SOURCE[entry.source]} | ${STATUS[entry.source]} |`,
    );
  }
}
const live = rows.filter((row) => !row.includes('ĐỀ XUẤT')).length;
const out = `# Bảng duyệt nội dung FAQ trang Dịch vụ

Tạo bởi \`scripts/services-faq-table.mjs\` từ catalog và hồ sơ cửa hàng của **scratch** (số liệu production chưa đối chiếu). Việc Chủ tiệm duyệt **bố cục** không phải là duyệt từng câu trả lời: mỗi dòng dưới đây còn **chờ duyệt**. Nhãn trạng thái chỉ nằm ở tài liệu này, không hiện trên giao diện khách.

- **Hiện trên site thật (mặc định):** ${live} dòng có nguồn (catalog, hồ sơ cửa hàng, chính sách đã đăng, câu của Chủ tiệm). Câu hỏi và cách ghép là của người dựng; câu trả lời là dữ liệu hoặc nguyên văn nguồn, có liên kết tới chính sách.
- **Chỉ hiện ở bản xem local (cờ \`LUCY_SERVICES_FAQ_PREVIEW=1\`):** ${rows.length - live} dòng **đề xuất** chưa có nguồn. Sẽ không hiện ở production cho đến khi Chủ tiệm duyệt từng câu; khi duyệt, đổi nguồn của dòng đó trong \`apps/web/src/lib/services-faq.ts\`.
- Sửa 24/10/2026 theo yêu cầu: câu "Thời gian là dự kiến; giá cuối cùng được chốt tại tiệm." không còn chèn vào câu trả lời về thời lượng hay giá; câu "Tính theo số ngón…" chỉ đi kèm tên các dịch vụ tính theo ngón, không áp cho cả danh sách. "Có nguồn" nghĩa là dữ liệu hoặc nguyên văn nguồn, **không** nghĩa là Chủ tiệm đã duyệt cách hỏi và cách ghép: mọi dòng đều chờ duyệt.
- Thời gian và giá luôn đọc từ catalog theo **từng dịch vụ**, không dùng một con số chung cho cả nhóm. Tiếng Anh chỉ có các câu từ catalog và hồ sơ cửa hàng (trang chính sách tiếng Anh chưa có).
- Lưu ý liên quan nội dung đã nêu từ Step 7: trang chính sách đặt lịch nói đổi hoặc hủy "trong tài khoản hoặc qua hotline", nhưng giao diện tài khoản chỉ có hủy: FAQ **không** trích câu đổi/hủy cho đến khi Chủ tiệm quyết.

## Các câu hỏi, theo từng tab

| Tab | Mã | Câu hỏi | Câu trả lời (như hiển thị) | Nguồn | Trạng thái |
| --- | --- | --- | --- | --- | --- |
${rows.join('\n')}

## Câu còn thiếu nguồn (không soạn, cần Chủ tiệm cung cấp)

Các câu trong demo mà catalog và chính sách không trả lời được; không có trong giao diện, chỉ ghi lại để Chủ tiệm quyết có thêm nội dung hay không:

- Gội dưỡng sinh gồm những bước/thành phần nào, khác gì gội thường ngoài thời gian và giá; tần suất nên gội đầu.
- Chăm sóc da: từng liệu trình gồm những bước nào, dùng sản phẩm gì, cần lưu ý gì trước/sau.
- Nail: quy trình tại tiệm, chuẩn bị gì, có chọn màu/mẫu trước không (đang là đề xuất \`nail-color\`).
- Massage: có chọn mức lực không (đề xuất \`massage-pressure\`), chống chỉ định cụ thể ngoài câu chính sách về sức khỏe.
`;
writeFileSync(new URL('../docs/SERVICES_FAQ_APPROVAL.md', import.meta.url), out);
console.log(`rows ${rows.length}, live ${live}`);
