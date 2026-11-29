# Bộ ảnh dịch vụ Lucy Spa — giao Claude

Đây là bộ ảnh minh họa thiết kế đã chia theo danh mục và mã dịch vụ. Không phải ảnh cơ sở thật.

## Cách dùng
1. Đọc `service-image-map.json`. Khóa của `services` là mã dịch vụ chính xác. Chỉ gán theo `service.code`, không dựa vào số thứ tự, không suy từ tên gần giống.
2. `file` tính từ thư mục gói này. Có thể copy nguyên `images/` sang thư mục tài nguyên công khai được dự án chọn rồi thêm tiền tố URL tương ứng. Không dùng đường dẫn ổ C trong web production.
3. `categories` chỉ dành cho banner nhóm và ô nhóm ở tab Tất cả. `supporting` chỉ dành cho khối bổ sung gội đầu và dải ảnh cuối trang. Không gán các ảnh này bừa vào thẻ dịch vụ.
4. Ảnh từng dịch vụ dùng cùng mã ở trang danh sách và chi tiết. Dùng object-fit: cover; kiểm khung cắt trên điện thoại và desktop.
5. Giữ tên, giá, thời lượng, API, quyền và đường dẫn thật. `labelVi` chỉ giúp nhận diện ảnh, không phải lệnh đổi catalog. Ưu tiên ảnh Chủ tiệm đã duyệt nếu có; không ghi đè âm thầm.
6. Không phục hồi khối không gian/nội thất. Anh đã yêu cầu bỏ vì không phải cơ sở Lucy.

## Hai điểm quan trọng
- GOI_CAO_CAP = Gội cặp (dầu cao cấp): cặp dầu gội/xả, KHÔNG phải hai người. Ảnh cũ hai khách đã thay.
- MASSAGE_CHAN_30 và MASSAGE_CHAN_60 có ảnh chân khác nhau. MASSAGE_CO_VAI_GAY có ảnh cổ vai gáy. Cả khách và kỹ thuật viên trong bộ Massage mới là người châu Á.

## Kiểm tra nguồn mã
Đã đối chiếu đủ 23 mã với bản kiểm kê có sẵn tại D:/lucy-spa/.local/v2/step7/inventory.json. API local không truy cập được từ phiên này, nên chưa xác nhận catalog trực tiếp hiện tại. Claude phải kiểm lại mã còn tồn tại khi gán, không tự tạo dịch vụ nếu thiếu mã.

## File
- index.html: xem ảnh kèm mã/tên.
- service-image-map.json: ánh xạ chính, có kích thước và mã băm.
- service-image-map.csv: bảng dễ đọc trong Excel.
- images/: 30 file ảnh đang được dùng, không kèm ảnh không gian và ảnh người phương Tây cũ.

Ảnh được tạo bằng công cụ image generation tích hợp. Bản nguồn Massage mới: exec-b99c847f-5f81-43e6-a0cc-a961c4ef6ca1.png. Gội cao cấp mới: exec-783c976e-a071-4566-bc00-cd9b31232e6a.png. Ảnh theo từng ô được xuất từ bộ nguồn; nền chân trang giữ nguyên.
Không sửa D:/lucy-spa, không ghi DB, không commit/push/deploy.

## Chốt mới — chỉ Massage không lộ mặt
Anh hủy yêu cầu tạo lại mọi danh mục. Giữ nguyên Gội đầu, Chăm sóc da, Nail và ảnh cuối trang. Chỉ thay MASSAGE_CHAN_30, MASSAGE_CHAN_60, MASSAGE_CO_VAI_GAY và CATEGORY_MASSAGE bằng ảnh không thấy mặt khách lẫn kỹ thuật viên. Bộ hiện hành không có mặt trong ảnh Massage. Không khôi phục ảnh chân dung Massage từ gói cũ.

Ảnh MASSAGE_CO_VAI_GAY đã đổi riêng sang cận cảnh chếch sau với thao tác day bóp rõ. Giữ banner Massage và các ảnh khác.

DINH_DA_CHARM đã sửa: đá phải nằm trên bề mặt móng sơn, không nằm trên da. Dùng file hiện hành trong gói; không dùng ảnh atlas Nail cũ cho mục này.






PHA_GEL HIỆN HÀNH — CHỦ TIỆM ĐÃ CHỌN: dùng đúng ảnh đính kèm cd222d1f-5252-4b13-9166-0035f5086e9d.png, hai bàn tay với giấy bạc dài trên khăn. Giữ nguyên góc chụp, có phần tay áo phía sau theo ảnh anh chọn. Quyết định này thay các yêu cầu cận một bàn tay/nền không quần áo trước đó. Không tự tạo lại hay cắt đổi bố cục. File dùng: images/nail/PHA_GEL.webp.

## Gội đầu — sửa theo ảnh Chủ tiệm mới nhất
Có 4 gói: Gội thường, Gội cặp (dầu cao cấp), Gội dưỡng sinh rút gọn, Gội dưỡng sinh. Đã tạo 4 ảnh thao tác riêng. Mã gói rút gọn CHƯA XÁC NHẬN: xem pendingServiceCode trong JSON, không tự đặt mã hay route. Ảnh goi-duong-sinh-rut-gon.webp chỉ đặt tên nhận diện theo tên gói. Claude đọc catalog thật rồi bổ sung mã chính xác.
Thư mục images/goi-dau chỉ chứa 4 ảnh gói. Banner gội chuyển sang images/category-banners. SCALP_MASSAGE và HERBAL_STILL_LIFE chuyển sang images/editorial, tuyệt đối không gán ảnh bát thảo mộc cho bất kỳ gói dịch vụ. Không đổi tên/giá/nghiệp vụ dựa vào nội dung minh họa.

Ảnh Gội đầu đã tạo lại thành 5 ảnh độc lập, không cắt từ cùng một ảnh ghép: 4 gói dùng các góc khác nhau và banner CATEGORY_GOI_DAU tỷ lệ rộng riêng. Xem goi-dau.html để đối chiếu. Chỉ là hình minh họa, không dùng chi tiết hình để tự thêm quy trình/thành phần vào catalog. Gói rút gọn vẫn chờ mã thật.

Banner GOI_DAU tỷ lệ 3:1: trong ô nhóm dọc và ô hero đã cắt khung, dùng object-fit:cover; object-position:24% center để giữ khách/tay gội. Không căn 50% vì sẽ chỉ thấy cảnh nền và mất chủ thể. Xem display trong categories.GOI_DAU của JSON.
