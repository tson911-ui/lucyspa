# Gội dưỡng sinh rút gọn: kiểm tra dữ liệu và đề xuất bổ sung (chờ Chủ tiệm duyệt, chưa ghi DB)

**Trạng thái: MỞ.** Chủ tiệm xác nhận (24/10/2026) danh mục mong muốn có bốn gói Gội đầu, trong đó "Gội dưỡng sinh rút gọn" 100.000 ₫, 60 phút. Gói này **chưa có trong catalog** nên chưa có thẻ, chưa có trang, chưa đặt lịch được. Không có mã, route, bản ghi, thẻ giả hay nút đặt lịch nào được tạo.

## Đã kiểm tra (chỉ đọc, scratch `lucy_spa_uxaudit_20261001`; production chưa đối chiếu)

- Bảng `services`: nhóm `GOI_DAU` chỉ có 3 dòng (`GOI_THUONG` 40.000, `GOI_CAO_CAP` 55.000, `GOI_DUONG_SINH` 120.000), kể cả dòng không hoạt động. Không dòng nào có tên chứa "rút", không có dịch vụ 100.000 ₫ ngoài các dịch vụ thử POS (`P9_*`, không hoạt động, nhóm khác). Không bảng nào có cột tên chứa "rút gọn".
- **Không phải do bộ lọc:** API công khai chỉ ẩn dịch vụ không hoạt động, nhóm không hoạt động hoặc không chi nhánh nào cung cấp (`visibleService`, `public-catalog.core.ts`). Ở đây dòng dữ liệu **không tồn tại**, không phải bị ẩn.
- Catalog scratch được nhập từ bản xuất production ngày 04/10/2026 (23 dịch vụ, khớp 23 dịch vụ hiện có); tệp xuất đó không còn trên máy. Production hiện nay có thể đã khác: **cần Chủ tiệm hoặc quản trị xem trang Dịch vụ của admin production**.
- Không có seed, migration hay tệp nhập nào trong kho mã chứa dịch vụ này; bộ ảnh ghi `pendingServiceCode: null` đúng như vậy.

## Đề xuất bản ghi (tạo bằng trang quản lý Dịch vụ của admin, `POST /api/v1/services`; cần quyền GLOBAL MANAGE_SERVICES và MANAGE_SERVICE_PRICES; không cần migration)

| Trường                                        | Đề xuất                             | Ghi chú                                                                                                  |
| --------------------------------------------- | ----------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `code`                                        | `GOI_DUONG_SINH_RUT_GON`            | **Chủ tiệm duyệt mã.** Không đổi được sau khi tạo; cùng kiểu với các mã khác; hệ thống bắt buộc duy nhất |
| `categoryId`                                  | nhóm `GOI_DAU`                      | tra id trong admin production                                                                            |
| `nameVi`                                      | Gội dưỡng sinh rút gọn              | đúng tên Chủ tiệm gửi                                                                                    |
| `nameEn` (bắt buộc)                           | Short Herbal Wellness Hair Wash     | **đề xuất, cần duyệt**; gói liền kề là "Herbal Wellness Hair Wash"                                       |
| `descriptionVi/En`                            | bỏ trống                            | không có mô tả nguồn; không bịa                                                                          |
| `priceVnd`                                    | `100000`                            | giá cố định (`priceMaxVnd` mặc định bằng nhau)                                                           |
| `pricingUnit`                                 | `PER_SERVICE`                       | `maxQuantity` = 1                                                                                        |
| `durationMinutes`                             | `60`                                | thời lượng nội bộ để giữ lịch, không bao giờ nhỏ hơn mức dự kiến lớn nhất                                |
| `estimatedMinMinutes` / `estimatedMaxMinutes` | `60` / `60`                         | "60 phút" theo Chủ tiệm. **Cần xác nhận:** Gội dưỡng sinh đang ghi 60 đến 80 phút (nội bộ 80)            |
| Chi nhánh                                     | bật tại chi nhánh đang bán (LUCY01) | dịch vụ mới **không hiển thị ở đâu** cho đến khi bật tại một chi nhánh                                   |
| Kỹ năng đủ điều kiện                          | cùng kỹ năng với `GOI_DUONG_SINH`   | thiếu kỹ năng thì luồng đặt lịch không tìm được nhân viên                                                |
| Ảnh                                           | không cần nhập vào thư viện         | ảnh minh họa có sẵn được gán tự động theo mã (bước dưới)                                                 |

## Sau khi Chủ tiệm duyệt và dịch vụ đã tồn tại

1. Điền `serviceCode` thật vào mục `pendingServiceCode` của `docs/redesign/lucy-service-images-for-claude/service-image-map.json` rồi chạy `node scripts/service-assets.mjs` (kịch bản đã hỗ trợ: chỉ dựng ảnh khi mã được điền). Ảnh `goi-duong-sinh-rut-gon.webp` khi đó gán đúng mã, ở cả danh sách và trang chi tiết.
2. Thứ tự tự đúng ý Chủ tiệm: menu công khai sắp theo **giá tăng dần rồi tên**, nên 100.000 ₫ nằm thứ ba (Gội thường, Gội cặp, rút gọn, dưỡng sinh). Nhóm có đúng bốn dịch vụ nên lưới bốn cột từ 62 rem; "Tất cả" vẫn chỉ lấy ba đầu và liên kết sang nhóm.
3. FAQ Gội đầu tự đọc thời gian và giá của gói mới (đọc catalog). Liên kết "Đặt lịch" mang đúng mã.
4. Kiểm lại: trang `/services/<mã>`, `/account/book?service=<mã>` (không đặt lịch thật), danh sách, FAQ.

**Chưa làm và vì sao:** ghi DB (chờ duyệt riêng theo yêu cầu); thẻ tạm cho gói (sẽ là dịch vụ không tồn tại).
