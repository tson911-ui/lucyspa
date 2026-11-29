# Lucy Spa — toàn bộ trang khách hàng

<!-- contract-banner -->

> **Trạng thái 20/10/2026.** Hợp đồng thiết kế hiện hành duy nhất: **DESIGN.md mục 18** (D:/lucy-spa/DESIGN.md). Viewport kiểm tra: desktop 1440, điện thoại 390 CSS px (18.3); chiều rộng bitmap PNG không phải viewport.

> **Đính chính 21/10/2026 (Chủ tiệm; hợp đồng: DESIGN.md 18.4 và 18.5.4).** Màu: nền trang **#F5F5F7**, mọi bề mặt (thẻ, form, menu, dropdown, hộp thoại, ngăn kéo, popup, header) **#FFFFFF**, burgundy **#782B37**; thay thế #FAF7F3 và #FFFFF0 ở bất kỳ chỗ nào còn ghi. Chữ: **Newsreader** cho tiêu đề (trang, mục, thẻ, hộp thoại), **Noto Serif** cho mọi chữ còn lại (giao diện khách ngay bây giờ; POS và admin chuyển ở giai đoạn riêng, chưa làm). Header: thanh trắng dính duy nhất, chữ LUCY SPA chính giữa, Dịch vụ + Mỹ phẩm bên trái, EN | VI + Đặt lịch + tài khoản + giỏ bên phải; phía trên là **dải thông báo** màu burgundy chữ trắng do Chủ tiệm quản lý trong admin Website (tab "Dải thông báo"), không dính, ẩn hoàn toàn khi tắt hoặc không có thông báo hợp lệ.

> **Cập nhật 22/10/2026 (Chủ tiệm duyệt phương án v2; hợp đồng: DESIGN.md 18.0).** Phương án v2 (Inter là font duy nhất, nền #F5F5F7, bề mặt #FFFFFF, burgundy #782B37, nút và chip dạng viên thuốc, header chỉ có chữ LUCY SPA căn giữa, hai thẻ hero bằng nhau đổi ảnh bằng chip, không tự chạy) là **chuẩn thị giác hiện hành của giao diện khách hàng**. Trong tài liệu này, mọi điều khoản về font serif (Newsreader, Noto Serif), nút bo 4/8 px, bán kính 12, màu ink/muted/viền ấm, hai carousel hero tự chạy và "ảnh mẫu là thiết kế đích" **bị v2 thay thế ở phần v2 thể hiện**; ảnh mẫu chỉ còn là tham chiếu **nội dung và chức năng** cho phần v2 chưa thay thế. Dữ liệu minh họa của v2 không phải dữ liệu thật. **UI UX Pro Max là skill thiết kế chính của toàn hệ thống** (các skill còn lại hỗ trợ). Bản v2 đã duyệt và nguồn: `docs/redesign/proposal-inter/v2/`.

## Giao bộ này cho Claude

**Yêu cầu độ mượt:** đọc thêm SMOOTHNESS_QA.md. Chuyển trang/tác vụ không được nháy trắng, nhảy bố cục, giật header, mất state hoặc scroll. Chỉ xác nhận sau kiểm tra thực có bằng chứng; không coi animation đẹp hoặc PNG là nghiệm thu hiệu năng.

**Bản cập nhật motion và skill xuyên suốt:** đọc CLAUDE_TASK.md → DESIGN_BRIEF.md → IMPLEMENTATION_NOTES.md → MOTION_SPEC.md → SKILL_COVERAGE.md. Bắt buộc áp dụng skill ở từng giai đoạn trên đủ 44 trang/trạng thái, cả desktop/mobile. Bảng coverage ban đầu chưa đánh dấu đạt; Claude phải ghi bằng chứng khi thực hiện. Tài liệu chỉ là yêu cầu bàn giao, chưa phải xác nhận web đã có animation.

Bắt đầu bằng CLAUDE_TASK.md đã cập nhật: chỉ định ui-ux-pro-max, frontend-design:frontend-design, react-best-practices, web-design-guidelines và webapp-testing theo từng giai đoạn. Claude phải đọc skill thực tế, không chỉ liệt kê tên.

Giữ cấu trúc desktop/, mobile/ và assets/ khi chuyển sang dự án. Có88PNG thiết kế và7PNG tài nguyên rời. massage.png là massage bàn tay; cream/serum/skincare là mỹ phẩm không thương hiệu, không phải SKU bán thật. 7ảnh chưa bao phủ mọi hình trong mockup; sản phẩm thật dùng catalog.

JSON, HTML và prompt là tài liệu tra cứu. Công việc chính là dựng component trong dự án hiện có theo ảnh, brief và ghi chú; không cần code lại công cụ xem ảnh index.html.

Mở `index.html` để xem từng ảnh riêng, chọn trang và chuyển Desktop/Mobile. Đọc `IMPLEMENTATION_NOTES.md` trước khi giao Claude code; `CLAUDE_TASK.md` là yêu cầu bàn giao, `IMAGE_PROMPTS.json` chứa bộ prompt đã dùng với ImageGen tích hợp.

44 trang/trạng thái × desktop và mobile = 88 ảnh riêng. Mỗi ảnh chỉ chứa một trang, không montage. Trang động được thiết kế một mẫu cho loại trang, không tạo riêng từng SKU hoặc mỗi khách hàng. Ngôn ngữ mẫu: tiếng Việt; triển khai vẫn phải hỗ trợ VI/EN. Admin/POS không thuộc phạm vi website khách hàng này.

Các trạng thái của cùng route được tách vì khác bố cục. Đã đối chiếu mã nguồn booking (4 bước), auth, checkout, invoice/order detail và ticket. Ảnh là đề xuất thiết kế, dữ liệu minh họa; không phải screenshot website chạy thật. Không dùng ảnh AI làm bao bì SKU thật hoặc chép chính sách từ ảnh.

| Mã                 | Trang                                 | Route/trạng thái                                      | Desktop                               | Mobile                               |
| ------------------ | ------------------------------------- | ----------------------------------------------------- | ------------------------------------- | ------------------------------------ |
| 01-home            | Trang chủ                             | /vi                                                   | [Ảnh](desktop/01-home.png)            | [Ảnh](mobile/01-home.png)            |
| 02-services        | Danh sách dịch vụ                     | /vi/services                                          | [Ảnh](desktop/02-services.png)        | [Ảnh](mobile/02-services.png)        |
| 03-service-detail  | Chi tiết dịch vụ                      | /vi/services/GOI_DUONG_SINH                           | [Ảnh](desktop/03-service-detail.png)  | [Ảnh](mobile/03-service-detail.png)  |
| 04-products        | Danh sách mỹ phẩm                     | /vi/products                                          | [Ảnh](desktop/04-products.png)        | [Ảnh](mobile/04-products.png)        |
| 05-product-detail  | Chi tiết mỹ phẩm                      | /vi/products/[code]                                   | [Ảnh](desktop/05-product-detail.png)  | [Ảnh](mobile/05-product-detail.png)  |
| 06-login           | Đăng nhập                             | /vi/account/login                                     | [Ảnh](desktop/06-login.png)           | [Ảnh](mobile/06-login.png)           |
| 07-register        | Đăng ký                               | /vi/account/register                                  | [Ảnh](desktop/07-register.png)        | [Ảnh](mobile/07-register.png)        |
| 08-activate        | Xác minh đăng ký                      | /vi/account/register — bước mã xác minh               | [Ảnh](desktop/08-activate.png)        | [Ảnh](mobile/08-activate.png)        |
| 09-forgot          | Quên mật khẩu                         | /vi/account/forgot-password                           | [Ảnh](desktop/09-forgot.png)          | [Ảnh](mobile/09-forgot.png)          |
| 10-reset           | Đặt lại mật khẩu                      | /vi/account/forgot-password — bước mã và mật khẩu mới | [Ảnh](desktop/10-reset.png)           | [Ảnh](mobile/10-reset.png)           |
| 11-account         | Tổng quan tài khoản                   | /vi/account                                           | [Ảnh](desktop/11-account.png)         | [Ảnh](mobile/11-account.png)         |
| 12-bookings        | Lịch hẹn                              | /vi/account/bookings                                  | [Ảnh](desktop/12-bookings.png)        | [Ảnh](mobile/12-bookings.png)        |
| 13-booking-detail  | Chi tiết lịch hẹn                     | /vi/account/bookings/[id]                             | [Ảnh](desktop/13-booking-detail.png)  | [Ảnh](mobile/13-booking-detail.png)  |
| 14-invoices        | Hóa đơn                               | /vi/account/invoices                                  | [Ảnh](desktop/14-invoices.png)        | [Ảnh](mobile/14-invoices.png)        |
| 15-invoice-detail  | Chi tiết hóa đơn                      | /vi/account/invoices/[id]                             | [Ảnh](desktop/15-invoice-detail.png)  | [Ảnh](mobile/15-invoice-detail.png)  |
| 16-loyalty         | Điểm thưởng và ưu đãi                 | /vi/account/loyalty                                   | [Ảnh](desktop/16-loyalty.png)         | [Ảnh](mobile/16-loyalty.png)         |
| 17-orders          | Đơn hàng online                       | /vi/account/orders                                    | [Ảnh](desktop/17-orders.png)          | [Ảnh](mobile/17-orders.png)          |
| 18-order-detail    | Chi tiết đơn hàng                     | /vi/account/orders/[id]                               | [Ảnh](desktop/18-order-detail.png)    | [Ảnh](mobile/18-order-detail.png)    |
| 19-notifications   | Thông báo                             | /vi/account/notifications                             | [Ảnh](desktop/19-notifications.png)   | [Ảnh](mobile/19-notifications.png)   |
| 20-profile         | Hồ sơ                                 | /vi/account/profile                                   | [Ảnh](desktop/20-profile.png)         | [Ảnh](mobile/20-profile.png)         |
| 21-delete-account  | Xóa tài khoản                         | /vi/account/profile/delete                            | [Ảnh](desktop/21-delete-account.png)  | [Ảnh](mobile/21-delete-account.png)  |
| 22-deleted         | Đã xóa tài khoản                      | /vi/account/deleted                                   | [Ảnh](desktop/22-deleted.png)         | [Ảnh](mobile/22-deleted.png)         |
| 23-book-services   | Đặt lịch — chọn dịch vụ               | /vi/booking?step=services                             | [Ảnh](desktop/23-book-services.png)   | [Ảnh](mobile/23-book-services.png)   |
| 24-book-guests     | Đặt lịch — chọn khách                 | /vi/booking?step=guests                               | [Ảnh](desktop/24-book-guests.png)     | [Ảnh](mobile/24-book-guests.png)     |
| 25-book-time       | Đặt lịch — thời gian và kỹ thuật viên | /vi/booking?step=when                                 | [Ảnh](desktop/25-book-time.png)       | [Ảnh](mobile/25-book-time.png)       |
| 26-book-confirm    | Đặt lịch — xác nhận                   | /vi/booking?step=confirm                              | [Ảnh](desktop/26-book-confirm.png)    | [Ảnh](mobile/26-book-confirm.png)    |
| 27-book-success    | Đặt lịch thành công                   | /vi/booking — trạng thái thành công                   | [Ảnh](desktop/27-book-success.png)    | [Ảnh](mobile/27-book-success.png)    |
| 28-cart            | Giỏ hàng có sản phẩm                  | /vi/cart                                              | [Ảnh](desktop/28-cart.png)            | [Ảnh](mobile/28-cart.png)            |
| 29-cart-empty      | Giỏ hàng trống                        | /vi/cart — trống                                      | [Ảnh](desktop/29-cart-empty.png)      | [Ảnh](mobile/29-cart-empty.png)      |
| 30-checkout        | Thanh toán                            | /vi/checkout                                          | [Ảnh](desktop/30-checkout.png)        | [Ảnh](mobile/30-checkout.png)        |
| 31-payment-pending | Chờ thanh toán QR                     | /vi/account/orders/[id] — chờ thanh toán              | [Ảnh](desktop/31-payment-pending.png) | [Ảnh](mobile/31-payment-pending.png) |
| 32-payment-success | Thanh toán thành công                 | /vi/account/orders/[id] — đã thanh toán               | [Ảnh](desktop/32-payment-success.png) | [Ảnh](mobile/32-payment-success.png) |
| 33-contact         | Liên hệ                               | /vi/contact                                           | [Ảnh](desktop/33-contact.png)         | [Ảnh](mobile/33-contact.png)         |
| 34-privacy         | Chính sách bảo mật                    | /vi/chinh-sach-bao-mat                                | [Ảnh](desktop/34-privacy.png)         | [Ảnh](mobile/34-privacy.png)         |
| 35-shipping-policy | Chính sách giao hàng                  | /vi/chinh-sach-giao-hang                              | [Ảnh](desktop/35-shipping-policy.png) | [Ảnh](mobile/35-shipping-policy.png) |
| 36-payment-policy  | Chính sách thanh toán                 | /vi/chinh-sach-thanh-toan                             | [Ảnh](desktop/36-payment-policy.png)  | [Ảnh](mobile/36-payment-policy.png)  |
| 37-member-policy   | Chính sách thành viên                 | /vi/chinh-sach-thanh-vien-diem-thuong                 | [Ảnh](desktop/37-member-policy.png)   | [Ảnh](mobile/37-member-policy.png)   |
| 38-booking-policy  | Chính sách đặt lịch                   | /vi/chinh-sach-dat-lich                               | [Ảnh](desktop/38-booking-policy.png)  | [Ảnh](mobile/38-booking-policy.png)  |
| 39-returns-policy  | Đổi trả và hoàn tiền                  | /vi/chinh-sach-doi-tra-hoan-tien                      | [Ảnh](desktop/39-returns-policy.png)  | [Ảnh](mobile/39-returns-policy.png)  |
| 40-complaints      | Tiếp nhận khiếu nại                   | /vi/tiep-nhan-khieu-nai                               | [Ảnh](desktop/40-complaints.png)      | [Ảnh](mobile/40-complaints.png)      |
| 41-terms           | Điều khoản sử dụng                    | /vi/dieu-khoan-su-dung                                | [Ảnh](desktop/41-terms.png)           | [Ảnh](mobile/41-terms.png)           |
| 42-ticket          | Phiếu nhận hàng                       | /vi/ticket/[token]                                    | [Ảnh](desktop/42-ticket.png)          | [Ảnh](mobile/42-ticket.png)          |
| 43-not-found       | Không tìm thấy trang                  | not-found                                             | [Ảnh](desktop/43-not-found.png)       | [Ảnh](mobile/43-not-found.png)       |
| 44-error           | Lỗi tải trang                         | error                                                 | [Ảnh](desktop/44-error.png)           | [Ảnh](mobile/44-error.png)           |
