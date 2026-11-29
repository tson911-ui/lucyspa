# Lucy Spa — bản cập nhật quy tắc dự án

Hai file hoàn chỉnh: CLAUDE.md và DESIGN.md. originals/ giữ bản trước khi sửa, lấy từ dự án tại thời điểm thực hiện.

Cập nhật bổ sung: có LUCY_SPA_PRD.md (chỉ sửa mục4 Branding/Public Website) và LUCYSPA_HANDOFF.md (chỉ thêm một tiêu đề và5dòng bàn giao mới). Thời lượng nội bộ vẫn không công khai; đính chính này đã đồng bộ vào bộ redesign. Lịch sử cũ và các phần PRD ngoài mục4 giữ nguyên. Đây là file thay thế để giao lại, chưa ghi đè vào D:/lucy-spa.

## Thay đổi

- CLAUDE.md làm rõ thẩm quyền, Step được giao và việc duyệt của chủ tiệm; bắt buộc skill trên từng trang, từ phân tích đến kiểm thử.
- Giữ nguyên nội dung Repo map, Validation per Step, Reporting và Hard rules.
- Gỡ các đoạn chỉ dẫn UI lịch sử trùng/mâu thuẫn khỏi CLAUDE.md; chỉ dẫn về thẩm mỹ hiện hành nằm ở DESIGN.md.
- DESIGN.md thêm thông báo đầu file và mục18 quy định ngoại lệ boutique cho website khách hàng. Giữ lịch sử cũ nhưng không cho nó thắng mục mới.
- Cân bằng dịch vụ/mỹ phẩm, palette/radius customer có scope riêng, giữ logo L hiện tại, light-only, không đổi admin/POS.
- Đặc tả motion mới thay quy tắc cũ cấm reveal/stagger/arrow và hero dịch vụ; giữ wrapper motion hiện có nếu đáp ứng, không ép cài thêm Motion/GSAP.
- Chuyển trang/tác vụ phải kiểm tra không nháy/giật, mất scroll/form; chưa đo không được báo đạt.
- Họ serif cụ thể vẫn cần xác định, không tự chọn tên font hoặc ghi mọi câu hỏi cũ thành approved.

## Vị trí trong dự án

CLAUDE.md và DESIGN.md đặt ở gốc D:/lucy-spa.
Bộ lucyspa-all-pages đặt tại D:/lucy-spa/docs/redesign, giữ nguyên desktop/, mobile/, assets/ và các tài liệu đi kèm.

Các file này sửa chỉ dẫn và thẩm quyền thiết kế; không triển khai giao diện, không chứng minh test ứng dụng đã pass hoặc đã deploy. Không sửa backend, database, secret hay code.
