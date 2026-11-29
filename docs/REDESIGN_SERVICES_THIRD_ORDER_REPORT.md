# Dịch vụ: lệnh lần ba của Chủ tiệm (24/10/2026): hết nháy khi chuyển nhóm, bỏ nhãn ảnh, bỏ gạch chân

Bản build production local `rcsCe0cA2QYLk86eVxClx` (Edge headless), `http://localhost:3100/vi/services` (cờ xem câu nháp bật). Chưa commit, push, deploy; không ghi catalog, giao dịch hay gửi thư. Phạm vi mới thay: nhãn "Ảnh minh họa" chỉ bỏ ở Dịch vụ (lệnh lần một) → nay bỏ trên **mọi trang khách**; dòng "gạch chân tên nhóm khi rê/focus" của lệnh lần hai → bỏ. Hợp đồng: DESIGN.md 18.5.1 ("Changing the group"), CLAUDE.md. Công cụ và nhật ký: `.local/v2/svc3/` (git-ignored).

## 1. Nháy khi chuyển nhóm: nguyên nhân tìm thấy bằng khung hình thật, và đã sửa

Đo bằng vết từng khung (DOM), screencast của trình duyệt (CDP) và so từng điểm ảnh, trên bản production, nguội và ấm, Tất cả → Gội đầu → Chăm sóc da → Nail → Massage → Tất cả. Header, h1, hàng tab và ô tìm kiếm là **cùng nút DOM** trước và sau (không thay); `loading.tsx` không hiện (0 khung khung chờ); cuộn không đổi.

| #   | Nguyên nhân (bằng chứng)                                                                                                                                                                                                                                                                   | Sửa                                                                                                                                                                                        |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Khối nội dung mới vào từ độ mờ **0** mỗi lần chọn: 17–21 khung dưới 100 %, thấp nhất 0 (cả vùng trống rồi hiện lại)                                                                                                                                                                        | `ls-sl-settle`: nửa mờ + thấp 7 px → yên, như `lucy-enter` của demo; không có điểm xuất phát nào khi giảm chuyển động / tắt hiệu ứng (token)                                               |
| 2   | Kết thúc hiệu ứng, trình duyệt bỏ lớp của khối và vẽ lại toàn bộ chữ: 4 500–9 000 điểm ảnh đổi ~40 ms sau khi đã đứng yên                                                                                                                                                                  | fill `both` + khung cuối viết rõ (như demo): điểm đổi cuối còn ~440                                                                                                                        |
| 3   | **Liên kết nhóm khởi động view transition** (cross-fade cả trang + "bay" ảnh dùng chung giữa hai nhóm có cùng dịch vụ); trong lúc đó trình duyệt nhấc ảnh thẻ ra khỏi trang nên thẻ đứng yên thấp 7 px rồi nhảy khi kết thúc: **5/8** lần bấm Gội đầu nguội; `late-count` 2/30 (demo 0/30) | chip, ô nhóm, "Xem tất cả" mang loại `ls-group` (không chuyển tiếp, không morph); thẻ → trang dịch vụ vẫn morph. Sau sửa: 0/8, 0/30 (demo 0/30), 0 view transition cho chip/ô/"Xem tất cả" |
| 4   | Chờ máy chủ sau khi bấm: 255–328 ms (mạng chậm giả lập)                                                                                                                                                                                                                                    | chip `prefetch`: 59–123 ms                                                                                                                                                                 |
| 5   | Ảnh của view khác có thể đến sau khi đổi                                                                                                                                                                                                                                                   | `PicturePreload` (rảnh rỗi, không khi tiết kiệm dữ liệu/mạng chậm; ngay khi rê/focus/chạm liên kết)                                                                                        |
| 6   | Giảm chuyển động / `ls-fx=off` vẫn chạy hiệu ứng 1–2 khung (trình duyệt đặt 1e-5 s): độ mờ 0,5, lệch 7 px                                                                                                                                                                                  | token bằng 0: `conditions.py` 25/25 (bàn phím, giảm chuyển động, tắt hiệu ứng, điện thoại 390 chạm, Back/Forward): độ mờ thấp nhất 1,00 (cho hai chế độ tắt), 0 khung trống, 0 lệch chỗ    |

Phát hiện thêm: **vòng focus bàn phím của ô nhóm không được vẽ** (computed style nói 2 px nhưng ảnh chụp không có vòng, kể cả khi đổi màu lime): ô tự cắt phần tràn của mình. Nay vẽ bằng `::after` (viền 2 px burgundy thụt 4 px, dải trắng 4 px quanh) và kiểm bằng điểm ảnh thật. Việc giải mã trước (`decode()`) trong tải trước đã bỏ vì làm ô mở giật khi rê.

## 2. Nhãn ảnh: bỏ trên toàn bộ giao diện khách

Gỡ `IllustrationTag`, quy tắc CSS, từ khóa i18n `illustration` (VI/EN) và 8 chỗ dùng (hero trang chủ, hàng dịch vụ, banner mỹ phẩm, thư viện ảnh sản phẩm, khung xác thực, 404, PhotoSlot); alt, dữ liệu và tài liệu về ảnh AI giữ nguyên. Không còn nền nhãn, biểu tượng hay khoảng trống (đã mở ảnh trang chủ 1440/390, 404, đăng ký 390, mỹ phẩm). `no-picture-label.test.ts` canh toàn bộ mã. Quét 86 trang/trạng thái (`no-label-sweep.py`: 1440 và 390, VI và EN, đăng nhập và chưa, 6 chip hero, thư viện ảnh): 0 nhãn; máy dò được thử bằng một nhãn đặt cố ý.

## 3. Gạch chân trong ô nhóm

Nguồn: quy tắc của tôi (`.ls-sl-tile-name span` gạch chân khi hover/focus). Trước: 8/24 trạng thái có gạch chân (rê, bấm, focus). Sau: 24/24 không (mọi phần tử con và pseudo, 1440 và 390: thường, rê, nhấn, focus). Nút "Xem tất cả" và gạch mục hiện tại ở header không đổi. Hệ quả: với giảm chuyển động, rê chuột không còn dấu hiệu (như demo).

## Kiểm chứng (bản `rcsCe0cA2QYLk86eVxClx`)

Đơn vị: ui 611/611, web 1303/1303; tsc, eslint, `pnpm format:check` sạch. Trình duyệt: behaviour 42/42, faq 39/39, switch 62/62, a11y 0 lỗi, text 45/45, underline 24/24, no-label 86/86, blank-frames 7/7, nav-stall 30/30, usability 11/11, step6-verify 38/38, flows-b 40/0, defects 41/41 (ba bài cũ đòi nhãn trên 404 / gạch chân đã chuyển cũ → yêu cầu → mới). Số đo cùng chuỗi rê demo/bản dựng ở 1×: 0 khung >25 ms, bước ô lớn nhất 13,0 / 13,6 px.

## Còn lỗi / chưa kiểm / bị chặn

- `tiles-motion.py` bước "rê ô 0 rồi ô 2": 2–3 trong 6 lần báo một bước 30 px / 62 (mất khung). Có/không tải trước đều như nhau; rê riêng một ô 0/36 lần; cùng chuỗi demo/bản dựng 1× giống nhau. Chưa tìm ra nguyên nhân; chưa khẳng định lỗi sản phẩm.
- Quay lại từ trang dịch vụ về danh sách: không ghi nhận morph ngược trong Edge headless (không đổi bởi lượt này; `svc-morph.py` cũ chỉ kiểm chiều đi). Back/Forward giữa hai nhóm vẫn chạy transition `root` của site (tức thời).
- Chưa kiểm: trang chi tiết đặt lịch/hóa đơn/đơn hàng (không có id trong dữ liệu scratch), vé (cần token), trang lỗi runtime (chỉ test đơn vị), ảnh minh họa trong thư viện sản phẩm có ảnh AI (sản phẩm scratch không có ảnh); Safari, Firefox, thiết bị thật, trình đọc màn hình, GPU thật; không khẳng định fps.
- DOM audit `/vi/services` 1440 vẫn 86 (số đo của demo lệch lưới 4 px; chờ Chủ tiệm quyết, không đổi trong lượt này).

## Quyết định tôi tự chọn (Chủ tiệm có thể đổi)

Hiệu ứng vào giữ nửa mờ như `lucy-enter` của demo (nếu "không fade toàn trang" nghĩa chặt hơn thì bỏ hẳn, đổi ngay); `prefetch` 5 chip = 5 yêu cầu RSC mỗi lượt xem; tải trước ~16 ảnh khi rảnh (máy bàn, mạng tốt); loại chuyển tiếp mới `ls-group` và đổi bản đồ `share` của `SharedPhoto` (thành phần dùng chung); fill `both` giữ một biến đổi cố định trên mỗi khối nhóm.

**Lệnh lần bốn (hàng chữ ô nhóm, gạch footer, bộ lọc): xem `docs/REDESIGN_FOURTH_ORDER_REPORT.md`.**
