# Lệnh lần năm của Chủ tiệm (24/10/2026): bỏ mọi đường gạch trang trí dưới chữ trên giao diện khách

Bản build local `DnvU4JF9GOrzUDoC4vEnc` (Edge headless), `http://localhost:3100`. Chưa commit, push, deploy; không ghi DB hay giao dịch. Hợp đồng: DESIGN.md 18.4 "No decorative line under words on the customer site". Công cụ và nhật ký: `.local/v2/svc5/` (git-ignored).

## Nguồn gạch tìm được và cách đóng (một token, một lưới chặn, không vá từng liên kết)

- Token `--ls-link-decoration` (tokens.css): `underline` cho POS/admin (chưa đụng), `none` cho gốc, thân và khung giao diện khách. Mọi quy tắc dùng chung từng gạch chân liên kết (kit `.ls-link`, `.ls-prose a`, quy tắc liên kết trần `a:not([class])` làm gạch tên sản phẩm/dịch vụ và lựa chọn thanh bên, tiêu đề media/hàng, liên kết bỏ qua, liên kết chiến dịch, ngày hôm nay của lịch) nay đọc token.
- 4 file CSS chỉ của khách không còn khai báo gạch nào (56 khai báo gỡ: "Xem tất cả", "Chỉ đường", số điện thoại, "Quên mật khẩu?", liên kết chuyển/quay lại, hàng/thẻ tài khoản, FAQ, thương hiệu, breadcrumb, liên kết thông báo). Thanh gạch hover mọc dưới logo thương hiệu (`::after`) đã bỏ.
- Một quy tắc chặn cuối `customer-boutique.css`: `a, button, summary` không gạch ở mọi trạng thái (kể cả visited). Test `no-underline-css.test.ts` canh.
- Dấu hiệu thay: màu burgundy, burgundy đậm + nền nhạt khi rê/nhấn, chữ đậm hơn cho liên kết trong đoạn văn, tên chuyển burgundy, phản hồi của thẻ. Giữ: vòng focus, dấu chọn, viền nút/thẻ/ô nhập, vạch header/tab đã duyệt, nét của ₫.

## Kiểm chứng

`underline-scan.py` (mọi liên kết và phần tử con, VI/EN, 1440 rê/nhấn/focus và 390, trang công khai và đăng nhập): trước 12-13 nhóm gạch (liên kết bỏ qua, thông báo, hàng tài khoản, "Xem tất cả", thương hiệu, "Chỉ đường", FAQ, điện thoại, ...); sau **0**. `hover-pixels.py` (điểm ảnh các liên kết anh nêu: danh mục + số đếm thanh bên, tên sản phẩm, tên sản phẩm/dịch vụ trang chủ, thương hiệu, "Chỉ đường", sản phẩm liên quan, liên hệ, chính sách, footer): 18/18 không đường kẻ. Vòng focus bàn phím bằng phím Tab thật: 19/19 (thẻ có vòng ở thẻ). Đã mở ảnh trang chủ 1440, chính sách 390, sản phẩm EN, các dải thường/rê/nhấn/focus.

## Chưa kiểm / ngoại lệ

Liên kết đã thăm (`:visited`): không quy tắc nào vẽ, lưới chặn phủ; không đo được trong Edge headless. POS/admin giữ gạch chân (token mặc định). Không có ảnh "trước" của hover cũ (bản cũ đã thay): chỉ số đo CSS.
