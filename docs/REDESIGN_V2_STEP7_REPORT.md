# Step 7: đợt sửa 14 lỗi thật và lượt 2 đóng các mục cuối (23/10/2026)

**Trạng thái:** đã sửa và chạy lại; **chưa commit/push/deploy**; chờ Chủ tiệm duyệt. Bản build cuối **`gR4VGXd3nfI4FrmNG_qQj`** (web 3100; lỗi giả lập 3119: `/vi/chinh-sach-thu-loi-x`). Bản kiểm kê cũ `O1-I5503ns8kwuiAMKpFN` giữ làm "trước". Chi tiết từng mã: `docs/REDESIGN_V2_STEP7_BUGS.md` mục F (đợt 1) và **G (lượt 2)**; bằng chứng theo kỹ năng và trang: `SKILL_COVERAGE.md` mục "Step 7".

## Đã đổi

- `packages/ui/src/customer-boutique.css` (khối "Step 7"): hàng thẻ danh sách tài khoản, chip, dải thông báo, hộp chạm 44 px, lịch, chữ lớn (A1 đến A7); **lượt 2:** bảng hóa đơn (liên kết một dòng, ô mã co được, đệm hẹp 640 đến 1199 px) và hàng cuối danh sách thành viên không còn đệm thừa 16 px.
- `info-toc-spy.tsx`, `inbox.tsx` + `inbox-change.ts`, `site-announcement.tsx`, `site-chrome-client.tsx`, `prepaint-script.tsx`, `account-home.tsx`; **lượt 2:** `(site)/error.tsx` (nút "Tải lại" gọi `retry()` thay `reset()`), `lib/public-metadata.ts` (trang 500 không còn mang tiêu đề 404).
- Test mới/chuyển có ghi chú cũ → yêu cầu → mới: `step7-fixes-css.test.ts` (+2), `step7-fixes.test.tsx`, `inbox-change.test.ts`, `site-announcement.test.tsx`, `info-pages.test.tsx`, `customer-boutique-css.test.ts`, `step6-pages.test.tsx` (`retry`). Rig: `s4-probe.py` hai kỳ vọng cũ đã chuyển (h1 trang đơn; phông Inter). Mới: `docs/uxui-audit-customer-account.json` (baseline 12 trang tài khoản + 3 ngoại lệ). Không migration, quyền, API, dữ liệu.

## Kết quả

- **ĐÃ ĐÓNG (đo lại bản cuối):** A1 đến A7 của đợt 1; lượt 2: nút thử lại 3/3 hồi phục cùng tài liệu (trước 0/3); tiêu đề 500; "Xem chi tiết" một dòng ở mọi chiều rộng 768 đến 1440 px; hàng cuối thẳng hàng; dải thông báo cao không đổi qua đổi font và chuyển tin (CLS 0 ở 360/390, 0,008 ở 430).
- **GIẢI THÍCH:** React #441 (thông báo thay thế của React cho lỗi server component, kèm digest; không tắt log).
- **MỞ, cần Chủ tiệm quyết:** thân trắng trước khi JS chạy ở **cả 404 và 500** (khung Next 16.3.5 sinh vỏ `__next_error__` rỗng, không có API được tài liệu hóa để giữ 404/500 và có chữ trong HTML; chọn A giữ, B 200 mềm, C `proxy.ts`: G1).
- **NGOẠI LỆ ghi tên:** 3 ca `row-height-uneven` 360 px (chữ xuống dòng hợp lệ; G2); lịch từ 1280 px (chuột) ngày 34 px.

## Chạy lại trên bản cuối (Edge headless duy nhất)

`ui` 599/599, `web` 1292/1292, `tsc`, eslint, `pnpm format:check` sạch. `step7-a1a2-final` 60/60 ô, `rows` 12/12, quét chồng chữ 152 ô: 0 chồng (72 cờ giả của đường dẫn), `flows-b` 40/0, `defects` 41/41, `usability` 11/11, `step6-verify` 38/38, `hit` 0 đích dưới 44 px, `nav-stall` 29/29, `svc-fx` ALL PASS. DOM audit tài khoản **292** (289 trước đợt + 3 ngoại lệ; `--compare` 0 chênh), Step 6 **251**, cửa hàng/xác thực/đặt lịch **699** (đo ở đợt 1, không đụng).
**Giỏ (scratch, đã cho phép, bản cuối):** `s4-probe` **246/246**, `motion-cart-probe` **27/27**; bật tạm "Bán online" rồi trả về tắt, chi nhánh rỗng, giỏ 0 dòng. Không trả được: `row_version` 15 → 17 (đầu đợt 13), `updated_at`, `audit_events` +123 lượt này (toàn `SESSION_CREATED`). Không đơn, thanh toán, email, SMS.

## Cần Chủ tiệm quyết

(a) Trang lỗi/404 trắng đến khi JS chạy (A/B/C ở G1). (b) E1 đến E6 (không làm; mục E sổ lỗi). (c) Nội dung (không tự sửa; nguồn và câu chính xác ở G6): chính sách bảo mật dòng 40 nhắc "chế độ sáng/tối"; chính sách đặt lịch nói đổi/hủy "trong tài khoản" nhưng giao diện chỉ có hủy; email hotro@lucyspa.vn trên 5 trang mà Liên hệ không có email; bản dịch EN chính sách **chưa có**. (d) Tùy chọn: CLS đúng 0 ở 430 cần căn chữ dải lên đầu ô.

## Ghi chú UX gate (5 dòng)

Đã mở và xem: `inv-final5-1024`, `exc-12-360-bookings`, `exc-16-360-points`, `exc-16-360-combo`, `ann-fin-stress-360`, `ann-fin-real-390`, PNG 14, 18, 32 và các ảnh đợt 1 (`look-*`, `s7-before` / `s7`). Lỗi thấy qua ảnh: mã hóa đơn ngắt sau gạch nối ở 1024 đến 1042 (chấp nhận, hàng vẫn 56 px). Kiểm 360/390/430/768/1024/1280/1440, chữ 130/200 %, giảm chuyển động, 3G giả lập, JS chậm 4 s và chặn hẳn. **Chưa kiểm:** Safari, Firefox, thiết bị thật, trình đọc màn hình, fps; video chỉ đo khung hình. POS/admin không đổi.
