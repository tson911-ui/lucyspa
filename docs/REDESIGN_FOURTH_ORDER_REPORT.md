# Lệnh lần bốn của Chủ tiệm (24/10/2026): hàng chữ ô nhóm, gạch hover footer, kiểu bộ lọc mới cho toàn giao diện khách

Bản build production local `urNnVknQ6xrU0XSRHRQ_W` (Edge headless), `http://localhost:3100/vi/services` và `/vi/products`. Chưa commit, push, deploy; không ghi catalog, giao dịch, lịch hay thư (mọi ghi bị chặn trong lúc thử). Hợp đồng: DESIGN.md 18.4 (footer), 18.5.1 (ô nhóm, Mỹ phẩm), 18.5.5 ("Filters and choose-one controls"). Công cụ và nhật ký: `.local/v2/svc4/` (git-ignored).

## 1. Hàng chữ trong banner bốn nhóm: đã sửa

Nguyên nhân: câu và hàng tên là hai khối căn đáy riêng của từng ô, nên câu dài ("Chăm sóc da") hoặc tên xuống dòng đẩy mũi tên lệch. Sửa: vùng câu và hàng tên cao bằng nội dung cao nhất ở độ rộng đó; mọi câu/tên của bốn nhóm có một bản sao vô hình (`aria-hidden`, cùng ô lưới) trong từng ô nên không đoán theo độ dài chuỗi (chuỗi dài nhất không phải lúc nào cũng cao nhất: đo ở 480 và 560 px). Mũi tên đứng ở dòng đầu của tên. Không đổi/co/cắt/ngắt chữ.
Đo (`align-measure.py`, 14 độ rộng × cỡ chữ gồm 200%): trước 7/14 lệch (dòng đầu lệch tới 79 px, mũi tên tới 18 px); sau 14/14 thẳng, 0 từ bị ngắt. Rê nhanh 33 bước × 6 cỡ: 0 lần lệch hàng. Đã mở ảnh: ô 1024 (nghỉ, rê ô 3), 560, 390 chữ 200%.

## 2. Gạch hover footer: đã sửa

Ba nguồn (tìm bằng CDP `getMatchedStylesForNode` + dải điểm ảnh dưới từng liên kết): đường kẻ trượt `::after` (`foundation-v2.css`), quy tắc chung `a:not([class]):hover` gạch chân lọt tới hàng pháp lý vì danh sách loại trừ thiếu `.ls-site-footer-legal`, và `text-decoration` của nút "Chính sách". Mỗi nguồn đóng tại chỗ, không reset chung. Giữ: đổi màu nhẹ, vòng focus, vạch dọc giữa hai liên kết, vùng bấm 44 px của nút ngôn ngữ (đã kiểm), dấu trang hiện tại ở header.
Đo: 140/140 trạng thái (VI/EN, 1440/390, nghỉ/rê/nhấn/focus) không đường kẻ; 22/22 liên kết dải điểm ảnh dưới chữ không đổi khi rê và nhấn. Đã mở ảnh: hàng pháp lý VI (rê, focus), EN (nhấn).

## 3. Kiểu bộ lọc đã duyệt cho toàn giao diện khách: đã làm

Một thành phần `PillSelect` (+ `PillChips`) trên Popover có sẵn; kiểu của demo (nút pill, bảng trắng bo 18 px, radio thật, hàng chọn có nền nhạt và dấu tích, "Đặt lại", "Xong", chip lựa chọn đang áp dụng); token `--ls-ps-*`. Bảng route/thành phần/kiểu: xem DESIGN.md 18.5.5. Tóm tắt: Mỹ phẩm (sắp xếp, thương hiệu, danh mục, khoảng giá, cỡ trang), thông báo (xem), biến thể trên năm, đặt lịch (chi nhánh, người nhận, quan hệ), điểm nhân viên. **Giữ select gốc:** tỉnh/thành ở thanh toán (autofill, danh sách dài), ô chọn mục tài khoản trên điện thoại (điều hướng). **Giữ thanh bên desktop Mỹ phẩm** (cây danh mục có số đếm, liên kết; PNG 04 cũng có).

## Kiểm chứng (bản `urNnVknQ6xrU0XSRHRQ_W`)

Đơn vị: ui 630/630, web 1304/1304 (bài mới: `pill-select` 10, `pill-select-css` 6, hàng ô nhóm, footer, biến thể trên năm, `placePanel`; các bài cũ ghim `<select>`/gạch hover chuyển cũ → yêu cầu → mới trong `products-view`, `review-card`, `public-pages`); tsc, eslint, prettier sạch; `next-env.d.ts` không đổi.
Trình duyệt (Edge headless, 390 chạm và 1440 chuột): Mỹ phẩm 34/34 (mở, chọn bằng chạm/chuột/bàn phím, địa chỉ, chip, Đặt lại, Xong, Escape trả focus, bấm ngoài, tải lại, Back, chọn nhanh, bảng không đẩy lưới), thông báo 26/26, đặt lịch 18/18 (quan hệ, người nhận; ghi bị chặn: 0 ghi), chuyển động và chữ 200% 34/34 (từng khung: bảng không bao giờ nhấp nháy, giảm chuyển động và tắt hiệu ứng không có trạng thái đầu; trình duyệt đặt tối vẫn sáng; bảng nằm gọn trong màn hình ở 200%).
Hồi quy trên cùng bản: behaviour 42/42, faq 39/39, switch 62/62, tiles-motion 39/39, a11y 0 lỗi, text 45/45, underline 24/24, blank-frames 7/7, conditions 25/25, late-count 0/30, no-label 86/86, usability 11/11, step6-verify 38/38, flows-b 40/0 (D4 chuyển sang điều khiển mới), defects 41/41, nav-stall 29/29. `uxui-screens` trang Mỹ phẩm: 360, 1440 sáng và tối ổn; 768 còn CHECK cũ (hai mục menu header cao 40 px, không thuộc trang này).
Đã mở ảnh: ô nhóm (1024 nghỉ/rê, 560, 390 chữ 200%), footer (VI rê/focus, EN nhấn), Mỹ phẩm 390 (đóng, mở thương hiệu, chip, sắp xếp) và 1440 (sắp xếp mở), thông báo 390/1440 (mở), đặt lịch quan hệ 390/1440, chữ 200% 390, Mỹ phẩm 768 toàn trang, và demo của Chủ tiệm (1440 sắp xếp mở, 390 thương hiệu mở) để đối chiếu: nút pill, bảng trắng bo 18 px, hàng chọn, Xong, chip khớp mẫu.

## Chưa làm / chưa kiểm / bị chặn

- Không có trong dữ liệu scratch nên chưa thử trên trình duyệt: chọn chi nhánh khi có hơn một chi nhánh, sản phẩm có hơn năm biến thể, thẻ đánh giá nhân viên (chỉ test đơn vị); trang hóa đơn/đơn hàng/đặt lịch chi tiết và vé (không có id/token).
- Chưa dùng: Safari, Firefox, thiết bị thật, trình đọc màn hình, GPU thật; không khẳng định fps. Ảnh "trước" của hover footer không chụp được (bản cũ đã bị thay): trạng thái cũ chỉ có số đo CSS (`footer-before.json`).
- Bảng lọc trên điện thoại là bottom sheet có sẵn của Popover (khung đầu của chế độ giảm chuyển động nằm dưới màn hình, không thấy).
- POS/admin: **bắt buộc** áp dụng ở giai đoạn của chúng (Select, FacetedFilter, thanh công cụ danh sách); chưa làm.
- Quyết định tôi tự chọn: giữ thanh bên desktop; ô tìm kiếm trên điện thoại của Mỹ phẩm thành pill cho hợp bộ lọc; ô chọn trong form giữ hộp của form (chỉ bảng và màu hover là kiểu mới); nút đổi ngôn ngữ/ô chọn mục tài khoản/tỉnh thành giữ select gốc.
- Còn chờ Chủ tiệm (không đổi): câu nháp, mã "Gội dưỡng sinh rút gọn", DOM audit 86, bề rộng 1296 px, ảnh Massage, nút đặt lịch trên thẻ, các mục mở của Step 7.
