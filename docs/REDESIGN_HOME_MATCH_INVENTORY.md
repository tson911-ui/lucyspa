# 01-home: kiểm kê tài nguyên, viewport của mẫu và xung đột (2026-10-20, theo yêu cầu "khớp 100 %")

Trạng thái (cập nhật 20/10/2026, vòng 7): **Chủ tiệm đã chốt A–D** (DESIGN.md 18.8) và 01-home đã dựng lại theo đó (1440/390, nội dung tối đa 1200 px, Newsreader, #782B37, bỏ bảng giá/sản phẩm nổi bật/slider khỏi trang chủ, 7 ảnh minh họa); phần dưới giữ nguyên làm hồ sơ kiểm kê. Báo cáo: docs/REDESIGN_BOUTIQUE_STEP1_REPORT.md (vòng 7). Chưa commit, push, deploy.

_Trạng thái cũ (trước khi chốt):_ chưa đạt, dừng code để Chủ tiệm quyết các mục cuối tài liệu; bản dựng khi đó chỉnh trên khung 1024/480 px do tôi tự chọn, không phải viewport của tài liệu.

## 1. Tài nguyên trong ảnh 01-home và bản gốc

Bộ bàn giao chỉ có 7 PNG rời (`assets/`): hairwash, facial, nails, massage, cream, serum, skincare (1448×1086). Đã so từng ảnh: **không ảnh nào trong hai PNG trang chủ là một trong 7 file đó** (ví dụ hairwash.png là chậu đen, ảnh trong mẫu là chậu trắng; cream.png là hũ trên đá, ảnh trong mẫu là hũ xanh nhạt). Các ảnh trong mẫu do AI vẽ lại cùng với cả trang, không có file gốc.

| Tài nguyên trong ảnh (desktop / mobile)                                                                                                                      | Bản gốc                                                                                                                                                                                                                                                  |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ảnh hero dịch vụ (gội đầu, chậu trắng) / hero mỹ phẩm (tuýp, chai xanh, hũ, serum, hoa cúc) / hero mobile mỹ phẩm (chai hổ phách, hũ có chữ L, khăn, hoa sứ) | **Thiếu**                                                                                                                                                                                                                                                |
| 4 ảnh tròn dịch vụ, 4 ô sản phẩm 5:7, ảnh khối giới thiệu (bình hoa, khăn, xà phòng)                                                                         | **Thiếu**                                                                                                                                                                                                                                                |
| 4 ô dịch vụ mobile, 4 ô nhóm mỹ phẩm mobile (có chai chữ L, lược, hộp quà nơ)                                                                                | **Thiếu**; bao bì có nhãn "L LUCY SPA" do AI vẽ, IMPLEMENTATION_NOTES cấm dùng làm SKU thật                                                                                                                                                              |
| Logo: chữ L thư pháp + chữ "LUCY SPA" (desktop), chỉ chữ L (mobile)                                                                                          | Chỉ có dấu L hiện hành; **thiếu** bản có chữ "LUCY SPA"                                                                                                                                                                                                  |
| Tên thương hiệu: THE WHOO, OHUI, CNP, BELIF (desktop); innisfree, LA ROCHE-POSAY, L'ORÉAL, AHC (mobile)                                                      | **Thiếu** file logo; chữ do AI gõ. Hai mẫu khác nhau; innisfree, La Roche-Posay, L'Oréal, AHC **không có** trong catalog                                                                                                                                 |
| Biểu tượng chuông, người, túi, ghim, đồng hồ, mũi tên, tạm dừng, Facebook, Instagram, YouTube                                                                | Vẽ trong ảnh, không có file; bộ biểu tượng của kit khác nét; kit không có Instagram, YouTube                                                                                                                                                             |
| Font serif tiêu đề; font sans nội dung                                                                                                                       | **Không có file font, không ghi tên font** ở bất kỳ tài liệu nào. Đã đo 28 họ serif có tiếng Việt với chữ trong ảnh: tốt nhất Newsreader (điểm 0,49 trên thang 0 đến 1), không họ nào khớp (`.local/boutique/fontmatch.py`). Chữ AI không phải font thật |
| Màu                                                                                                                                                          | Ảnh: nút đỏ rượu khoảng RGB (130–137, 31–36, 43–47); tài liệu và token: #782b37 (120, 43, 55). Hai giá trị khác nhau                                                                                                                                     |

## 2. Viewport của mẫu (tra tài liệu)

`manifest.json`, `README.md`: **không ghi viewport**. `IMAGE_PROMPTS.json`: mọi mobile "narrow **390 CSS px**"; desktop 01-home "canvas around **1440×2160**"; các desktop khác ghi "440 CSS" ở chỗ khác (không phải khổ trang). `index.html` (bộ xem) hiển thị desktop rộng **1440 px**, mobile rộng **430 px**. Vậy: desktop 1440; mobile 390 (prompt) hay 430 (bộ xem): **tài liệu tự mâu thuẫn, cần Chủ tiệm chốt**.

Số điểm ảnh thật của PNG lại không bằng các số đó và **không đồng nhất giữa các trang** (desktop 1024 đến 1536 px rộng, mobile 725 đến 1024 px): 01-home desktop 1024×1536 (tỉ lệ 0,711 so với 1440), 01-home mobile 725×2169 (1,859 so với 390), 02-services mobile 948 (2,43). Một cỡ chữ CSS cố định vì vậy không thể khớp mọi ảnh.

Hệ quả, tính từ ảnh 01-home ở viewport của tài liệu (ước lượng từ chiều cao nét chữ):

|                                             | Trong ảnh                     | Ở 1440 / 390 px CSS              | Quy tắc dự án                                                                |
| ------------------------------------------- | ----------------------------- | -------------------------------- | ---------------------------------------------------------------------------- |
| desktop: menu / câu phụ / tiêu đề hero / h1 | 12 / 15 / 32 / 44 px ảnh      | khoảng 17 / 21 / 45 / 62 px      | brief: h1 40–48                                                              |
| desktop: thanh đầu, khung nội dung          | cao 85, rộng 964 px ảnh       | cao 120, rộng 1356 px            | brief: container tối đa 1200                                                 |
| mobile: câu phụ / tên ô / nút cao           | 21 / 21 px chữ, 63 px nút ảnh | khoảng 11 / 11 px chữ, 34 px nút | brief và repo: thân chữ 16 px, vùng chạm 44 px; chính prompt ghi "body 16px" |

Để "đúng 100 % ở viewport tài liệu" thì mobile phải có chữ khoảng 11 px và nút 34 px, desktop phải rộng 1356 px không giới hạn 1200. Đó là xung đột với accessibility và với brief đã duyệt; tôi không tự chọn.

## 3. Xung đột nội dung (liệt kê chính xác, chưa đổi gì)

Nội dung tĩnh trình bày tôi sẽ dùng đúng chữ trong ảnh sau khi bạn chốt; các mục sau là dữ liệu hoặc khẳng định, không ghi đè khi chưa có lệnh:

1. **h1 và câu phụ.** Hiện lấy từ Shop info của Chủ tiệm: "Thư Giãn Tận Tâm – Nâng Tầm Nhan Sắc" / "Chọn dịch vụ, chọn giờ còn trống…". Ảnh desktop: "Chăm sóc tại tiệm. Nâng niu mỗi ngày." / "Dịch vụ thư giãn và mỹ phẩm chăm sóc tại nhà". Ảnh mobile: cùng h1, câu phụ khác "Làm đẹp là dành thời gian yêu thương chính mình." (hai ảnh mâu thuẫn nhau).
2. **Nhãn trên ảnh hero**: ảnh "Gội đầu dưỡng sinh", "Chăm sóc da mỗi ngày" (mobile không có nhãn); bản dựng lấy tên nhóm/danh mục thật.
3. **Dòng dưới tiêu đề hero**: ảnh desktop "Gội đầu · Chăm sóc da · Nail · Massage", mobile "Gội đầu · Da mặt · Nail · Massage"; thật là các nhóm dịch vụ trong dữ liệu ("Chăm sóc da mặt"). Hero mỹ phẩm: desktop có "Khám phá sản phẩm phù hợp với bạn", mobile không có dòng này.
4. **Tiêu đề khối khám phá**: desktop "Một chút thư giãn" / "Chăm sóc tại nhà" kèm "Những dịch vụ được yêu thích tại Lucy Spa." và "Lựa chọn mỹ phẩm phù hợp với làn da của bạn." (hai câu là khẳng định "được yêu thích", "phù hợp"); mobile "Dịch vụ nổi bật" / "Nhóm mỹ phẩm", không có dòng dẫn.
5. **Tên ô**: desktop dịch vụ Gội đầu / Chăm sóc da / Nail / Massage, mỹ phẩm Kem dưỡng / Serum / Làm sạch / Chống nắng; mobile Gội đầu thư giãn / Chăm sóc da mặt / Nail chuyên nghiệp / Massage thư giãn và Chăm sóc da / Chăm sóc tóc / Chăm sóc cơ thể / Quà tặng. Thật: nhóm dịch vụ trong catalog và 3 danh mục mỹ phẩm cấp một (Kem dưỡng, Chăm sóc da, Nước hoa hồng); ảnh có 4 ô, dữ liệu có 3.
6. **Dải thương hiệu**: ảnh 4 tên (hai bộ khác nhau, xem 1); thật: các thương hiệu Chủ tiệm bật trên trang chủ (scratch: 7). Tiêu đề dải: desktop "THƯƠNG HIỆU ĐƯỢC TIN CHỌN", mobile "Thương hiệu đồng hành" (khẳng định "được tin chọn", "đồng hành").
7. **Khối giới thiệu**: "Một tiệm nhỏ, dành thời gian cho bạn.", "Địa chỉ: 04 Nguyễn Quang Bích, Đà Nẵng", "09:00 – 21:00", nút "Ghé Lucy Spa", ảnh bên trái (thiếu). Thật: địa chỉ và giờ đúng như ảnh; Shop info còn có số điện thoại, ghi chú "Mỗi ngày", liên kết "Chỉ đường" (ảnh không có). Mobile: chỉ hai thông tin, không câu giới thiệu, không nút.
8. **Chân trang**: ảnh desktop có khẩu hiệu "Chăm sóc tại tiệm. Nâng niu mỗi ngày.", biểu tượng Facebook/Instagram/YouTube, cột Dịch vụ (4 nhóm) / Mỹ phẩm (4 danh mục) / Thông tin (Về Lucy Spa, Liên hệ, Chính sách, Câu hỏi thường gặp), "© 2024 Lucy Spa. All rights reserved." và hai liên kết pháp lý. Thật: cột Liên hệ / Liên kết / Chính sách (8 trang chính sách Chủ tiệm đã đăng, quyết định 2026-10-15), chỉ Facebook và Zalo, năm hiện tại; trang "Về Lucy Spa", "Câu hỏi thường gặp" không có trong 44 trang. Mobile ảnh: chỉ dòng "© 2026…" và ghi chú "Thiết kế đề xuất · Ảnh minh họa." (chú thích mẫu, không phải giao diện).
9. **Header**: ảnh vẽ chuông và túi cho khách chưa đăng nhập (thật: chỉ hiện khi có phiên/giỏ hàng); ảnh desktop có chữ "LUCY SPA"; ảnh mobile không có "VI | EN" (thật: cần chuyển ngôn ngữ).
10. **Thanh tab mobile**: ảnh bốn tab bằng nhau, biểu tượng nhà, tài liệu, túi, lịch; thật: đĩa "Đặt lịch" nổi (Chủ tiệm đã quyết trước đây), biểu tượng khác; ảnh 02 dùng biểu tượng hoa sen cho Dịch vụ (hai ảnh mâu thuẫn).
11. **Khối có thật nhưng ảnh không vẽ**: bảng giá dịch vụ, sản phẩm nổi bật, slider ưu đãi, "vì sao chọn", popup, nút liên hệ nổi, trang trí mùa. Quy tắc mới "không thêm khối" đòi bỏ hoặc dời; đó là chức năng đã duyệt.
12. **Cuộn**: thanh đầu dính, hành vi cuộn, hover, chuyển động không có trong ảnh; theo MOTION_SPEC.

## 4. Đã làm, giữ nguyên (không reset)

Mọi thay đổi từ các vòng trước còn nguyên; vòng này thêm: cỡ và vị trí theo đo trên ảnh ở khung 1024/480 (header, h1, hai panel hero, ô khám phá, dải thương hiệu, dải cửa hàng có ô ảnh, chân trang), điều khiển carousel, thang px token `--ls-px-*`, tiêu đề mobile riêng cho khối khám phá, biểu tượng túi cho nút giỏ hàng, font Newsreader tạm. Công cụ đo: `.local/boutique/measure.py` (khung ảnh gốc so từng khối, lệch dưới 3 px ở phần lớn khối desktop và mobile khi dùng dữ liệu như ảnh), `overlay.py`, `compare-sheet2.py`.

## 5. Cần Chủ tiệm quyết trước khi code tiếp

A. Viewport mobile 390 hay 430; chấp nhận hệ quả cỡ chữ và nút ở mục 2 (chữ khoảng 11 px, nút 34 px, desktop 1356 px), hay giữ quy tắc accessibility/brief và cho biết giá trị thay thế.
B. Font: chấp nhận Newsreader là gần nhất (không khớp), hay cung cấp font; màu: giữ #782b37 hay lấy màu lấy mẫu từ ảnh.
C. Mục 3.1 đến 3.11: từng mục dùng chữ trong ảnh, giữ dữ liệu thật, hay cách khác. Riêng 3.1 (h1 do Chủ tiệm nhập), 3.4, 3.6, 3.7 (khẳng định), 3.8 (cột chân trang, chính sách), 3.11 (khối chức năng).
D. Ảnh: dùng 7 ảnh rời làm ảnh minh họa như hiện nay (khác ảnh trong mẫu), hay cung cấp ảnh gốc của các mẫu.
