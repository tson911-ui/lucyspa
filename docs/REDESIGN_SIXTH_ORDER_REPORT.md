# Lệnh lần sáu của Chủ tiệm (24/10/2026): ba trạng thái tab, header, thẻ mỹ phẩm hover, hero nhóm bo bốn góc

Bản build local `DnvU4JF9GOrzUDoC4vEnc` (Edge headless), `http://localhost:3100/vi/services?group=NAIL`, `/vi/products`. Chưa commit, push, deploy. Hợp đồng: DESIGN.md 18.4 ("Tabs, chips and menu entries: three states", nút "Đặt lịch"), 18.5.1 (hero nhóm, thẻ sản phẩm). Công cụ: `.local/v2/svc5/` (`tabs-header.py`, `cards-hero.py`, `chip-shots.py`).

## Thành phần đã sửa

| Việc                                                                                                   | Thành phần                                                                                                                                                              | Quy tắc cũ bị thay                                                                      |
| ------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Ba trạng thái (thường / hover hồng nhạt + viền burgundy / chọn burgundy chữ trắng), token `--ls-tab-*` | chip nhóm Dịch vụ (`ChipRail`, giữ dấu chọn trượt, nay burgundy nằm dưới chữ), menu header, chip trạng thái đơn hàng (`.ls-ac-chip`), hàng tab tài khoản (`.ls-subnav`) | pill nhạt + hover xám của chip; chữ burgundy + gạch 2 px cho route; pill xám "hiện tại" |
| Header                                                                                                 | route hiện tại = pill burgundy chữ trắng (từ `aria-current`, đúng sau tải lại và Back/Forward); "Đặt lịch" hover riêng: nền burgundy chữ trắng                          | gạch chân 2 px; hover hồng nhạt của nút                                                 |
| Thẻ sản phẩm                                                                                           | một thành phần `ProductCard` (trang chủ, danh sách, liên quan, gợi ý giỏ): hover đọc trên mục danh sách, nâng 5 px, viền burgundy nhạt, ảnh thật phóng 1.035            | phóng 1.02 + viền xám                                                                   |
| Hero nhóm                                                                                              | `.ls-sl-hero`: thẻ trắng bo 24, ảnh lùi 12 px (10 px xếp dọc) bo 16 bốn góc, khung 300 / 235 px, chữ căn giữa                                                           | ảnh sát mép, hai góc vuông phía chữ, khung 16,25 / 20 rem                               |

Không đổi (lý do): thanh tab điện thoại (không được yêu cầu), sidebar tài khoản, tab nội dung trang sản phẩm (gạch trượt đã duyệt, chọn nội dung), biến thể/ngôi sao (vai trò khác), banner bốn ô "Tất cả".

## Kiểm chứng (bản `DnvU4JF9GOrzUDoC4vEnc`)

Đơn vị: ui 639, web 1304 qua; bài cũ ghim giao diện cũ chuyển cũ → yêu cầu → mới; tsc, eslint, prettier sạch. Trình duyệt: tabs-header 51/51 (mọi trạng thái bằng chuột/phím thật, kích thước không đổi khi rê, pill đúng sau tải lại và Back, vết khung hình khi đổi chip: 0 khung chữ trắng trên nền trống, đếm điểm ảnh chữ trắng trên burgundy), cards-hero 45/45 (nâng -5 px, viền, ảnh 1.035, 0 nháy sát mép, quét nhanh 8 thẻ 0 kẹt, không cắt bởi hàng cuộn, chạm không hiệu ứng, reduced-motion chỉ đổi màu viền, 4 hero bằng nhau ở 1440/1024/768/560/390 và chữ 200%), hồi quy: behaviour 42, faq 39, switch 62, tiles-motion 39, a11y 0 lỗi, text 45, blank-frames 7, conditions 25, late-count 0/30, no-label 86, usability 11, step6-verify 38, flows-b 40/0, defects 41, nav-stall 30, bộ lọc 34+26+18+34, quét gạch 0.
Đã mở ảnh: mẫu hero (1200) và bốn hero thật (1440 Gội đầu, Chăm sóc da; 390 Nail; 1440/390 chữ 200%), chip rê / rê mục đang chọn / focus (1440, 390), header rê, nút Đặt lịch hover, thẻ hover (danh sách), orders chips, tab tài khoản.

## Lỗi thật tìm được khi kiểm

Chip đang chọn trống chữ: quy tắc pill chung cô lập từng liên kết (`isolation: isolate`), dấu chọn phủ lên chữ; số đo màu không thấy, ảnh chụp và đếm điểm ảnh thấy. Đã sửa (`isolation: auto`) và thêm kiểm điểm ảnh. Hero các nhóm chạy cao theo tỷ lệ ảnh (417-443 px): ảnh nay đặt tuyệt đối trong khung, 4 hero cùng chiều cao.

## Chưa làm / chưa kiểm / ngoại lệ

Ảnh sản phẩm thật (dữ liệu scratch không có: đo trên ảnh chèn thử); Safari, Firefox, thiết bị thật, trình đọc màn hình; không khẳng định fps. Bo góc dùng rem nên ở chữ 200% là 48/32 px (theo cỡ chữ). Đang chờ Chủ tiệm như trước: câu nháp, mã "Gội dưỡng sinh rút gọn", DOM audit 86, bề rộng 1296 px, ảnh Massage, Step 7. POS/admin áp dụng chuẩn này ở giai đoạn của chúng.
