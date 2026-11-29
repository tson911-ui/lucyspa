# Lucy Spa — brief thiết kế website khách hàng

<!-- contract-banner -->

> **Trạng thái 20/10/2026.** Brief này là phương án ban đầu ("đề xuất, chưa ghi đè DESIGN.md"); hợp đồng hiện hành là **DESIGN.md mục 18**. Đã được chốt: nền ngà #FAF7F3, burgundy #782B37, Newsreader cho tiêu đề marketing, radius 12, cặp hero 50–50. Bị thay thế: mục 3 (điều hướng, footer) và mục 4 "Thứ tự" trang chủ → DESIGN.md 18.4 và 18.5 (bảng giá, sản phẩm nổi bật, slider ưu đãi, ưu đãi không còn hiện trên trang chủ); mục 13 "cần Chủ tiệm duyệt" đã được duyệt qua chỉ thị. Phần nghiệp vụ, trạng thái, truy cập, motion giữ nguyên.

> **Đính chính 21/10/2026 (Chủ tiệm; hợp đồng: DESIGN.md 18.4 và 18.5.4).** Màu: nền trang **#F5F5F7**, mọi bề mặt (thẻ, form, menu, dropdown, hộp thoại, ngăn kéo, popup, header) **#FFFFFF**, burgundy **#782B37**; thay thế #FAF7F3 và #FFFFF0 ở bất kỳ chỗ nào còn ghi. Chữ: **Newsreader** cho tiêu đề (trang, mục, thẻ, hộp thoại), **Noto Serif** cho mọi chữ còn lại (giao diện khách ngay bây giờ; POS và admin chuyển ở giai đoạn riêng, chưa làm). Header: thanh trắng dính duy nhất, chữ LUCY SPA chính giữa, Dịch vụ + Mỹ phẩm bên trái, EN | VI + Đặt lịch + tài khoản + giỏ bên phải; phía trên là **dải thông báo** màu burgundy chữ trắng do Chủ tiệm quản lý trong admin Website (tab "Dải thông báo"), không dính, ẩn hoàn toàn khi tắt hoặc không có thông báo hợp lệ. Mục màu, font và header trong brief này chỉ còn là lịch sử.

> **Cập nhật 22/10/2026 (Chủ tiệm duyệt phương án v2; hợp đồng: DESIGN.md 18.0).** Phương án v2 (Inter là font duy nhất, nền #F5F5F7, bề mặt #FFFFFF, burgundy #782B37, nút và chip dạng viên thuốc, header chỉ có chữ LUCY SPA căn giữa, hai thẻ hero bằng nhau đổi ảnh bằng chip, không tự chạy) là **chuẩn thị giác hiện hành của giao diện khách hàng**. Trong tài liệu này, mọi điều khoản về font serif (Newsreader, Noto Serif), nút bo 4/8 px, bán kính 12, màu ink/muted/viền ấm, hai carousel hero tự chạy và "ảnh mẫu là thiết kế đích" **bị v2 thay thế ở phần v2 thể hiện**; ảnh mẫu chỉ còn là tham chiếu **nội dung và chức năng** cho phần v2 chưa thay thế. Dữ liệu minh họa của v2 không phải dữ liệu thật. **UI UX Pro Max là skill thiết kế chính của toàn hệ thống** (các skill còn lại hỗ trợ). Bản v2 đã duyệt và nguồn: `docs/redesign/proposal-inter/v2/`.

## Áp dụng brief và skill

SMOOTHNESS_QA.md là tiêu chí nghiệm thu liền mạch toàn site: chuyển trang/tác vụ không nháy/giật hoặc mất trạng thái. Đọc cùng MOTION_SPEC.md; đẹp ở PNG không thay kết quả kiểm tra trình duyệt thực.

Yêu cầu mới: áp dụng skill xuyên suốt cả 44 trang/trạng thái theo CLAUDE_TASK.md và SKILL_COVERAGE.md; không chỉ trang chủ. MOTION_SPEC.md là nguồn quy chuẩn chuyển động toàn site: nội dung/ảnh, header, thông báo, dialog và campaign popup. PNG là ảnh tĩnh; không dùng việc ảnh không vẽ chuyển động làm lý do bỏ đặc tả. Motion chỉ bổ sung cách hiển thị, không cấp quyền thêm backend hoặc đổi nghiệp vụ.

CLAUDE_TASK.md là đầu mối giao việc. Dùng ui-ux-pro-max và frontend-design:frontend-design cho phân tích/triển khai; react-best-practices khi sửa React; web-design-guidelines để rà UI; webapp-testing để kiểm tra trình duyệt. Đọc skill thực tế trước khi dùng. Skill không thay brief hoặc tự cấp quyền thêm tính năng/chọn phong cách khác. Chỉ dùng thêm design-system/ui-styling/brand khi cần xử lý phần tương ứng.

assets/ chứa hairwash, facial, nails, massage, cream, serum, skincare (PNG). Ảnh AI minh họa; massage là bàn tay, ảnh mỹ phẩm không thương hiệu. Dùng ảnh catalog đúng sản phẩm cho SKU. Ghi rõ phần thiếu vì7ảnh không bao phủ mọi hình trong88mockup.

Bản này đi kèm 44 cặp ảnh desktop/mobile. Đọc IMPLEMENTATION_NOTES.md để xử lý các sai khác trong ảnh. Booking đã đối chiếu gồm 4 bước: Dịch vụ → Khách → Kỹ thuật viên & thời gian → Xác nhận.

## 1. Mục tiêu và thẩm quyền

Website đồng thời phục vụ hai hoạt động: làm dịch vụ tại tiệm và bán mỹ phẩm. Khách nhận ra cả hai ngay trong màn hình đầu. Thiết kế tinh tế, ấm áp, gọn, thân thiện với tiệm nhỏ; không hứa hẹn cơ sở sang trọng hay trải nghiệm chưa có.

Giữ backend, hợp đồng API, dữ liệu, phân quyền, tiền VND, chính sách tích điểm, đặt lịch và thanh toán hiện có. Đổi cấu trúc hiển thị không tự cho phép đổi nghiệp vụ. Admin/POS nằm ngoài bộ này; thay đổi shared component phải kiểm tra tác động lan sang các khu vực đó.

Đây là phương án đề xuất, chưa ghi đè DESIGN.md. Khi triển khai, đọc CLAUDE.md, DESIGN.md và phần bàn giao liên quan; những điều khoản mới chỉ được cập nhật sau khi chủ tiệm chốt. Các quyết định mới nhất đã ghi trong repository thắng quy tắc lịch sử bị superseded. Light-only giữ nguyên; không làm lại dark mode.

## 2. Định hướng thị giác đề xuất

- Đỏ rượu thương hiệu: giữ #782b37. Nút chính chữ trắng; kiểm tra tương phản từng trạng thái.
- Nền trắng ấm đề xuất #FAF7F3; bề mặt trắng #FFFFFF; chữ đậm ấm #292421; chữ phụ #6C625C; đường ngăn nhẹ #E5DED7. Đây là giá trị đề xuất, cần đưa qua nguồn token duy nhất, không rải hex trong CSS trang.
- Nền ấm thay cho one-surface #f5f5f7 là thay đổi cần chủ tiệm duyệt. Nếu giữ nền cũ, bố cục mới vẫn triển khai được.
- Font: Be Vietnam Pro cho nội dung, form, giá, tài khoản. Có thể thêm một font serif hỗ trợ đầy đủ tiếng Việt cho tiêu đề marketing sau khi duyệt font và kiểm tra font thực tế. Mockup serif chỉ là định hướng; không sao chép nét chữ từ bitmap.
- Mỗi trang một h1. Tiêu đề marketing desktop 40–48, mobile 28–32; tiêu đề nội dung 24–28; body 16–17; metadata 12–14. Tài khoản dùng tiêu đề sans 28–32 desktop, 24–28 mobile.
- Đề xuất radius ảnh/thẻ 12, field 8, nút pill vừa phải. Radius 12 khác hệ hiện tại 8/18/pill: cần duyệt, nếu chưa duyệt dùng 18. Không shadow nặng, gradient trang trí, vàng kim, sóng hay khung hoa.
- Container desktop tối đa 1200; gutter 16/24/32; khoảng cách dùng thang 4 hiện có. Giữa tiêu đề trang và nội dung 24–32; section marketing 48–64 desktop và 32–40 mobile. Không giữ khoảng trống 150–250 chỉ để tạo cảm giác sang.
- Không điều chỉnh mật độ hệ thống admin theo mockup marketing. Tất cả token và component vẫn tái sử dụng packages/ui.

## 3. Điều hướng toàn site

Desktop: logo hiện có; Trang chủ / Dịch vụ / Mỹ phẩm; VI/EN; giỏ hàng, chuông, tài khoản; nút Đặt lịch kích thước vừa. Vị trí logo và công cụ nhất quán. Không đổi logo L hiện tại chỉ vì mockup viết LUCY SPA.

Sau đăng nhập: giữ truy cập đến lịch hẹn, hóa đơn, đơn online, điểm, hồ sơ, thông báo. Đề xuất gom liên kết vào tài khoản thay vì lặp cả ở header và navigation tài khoản; chuyển chỗ phải vẫn dễ tìm. Chuông mở thông báo gần nhất và Xem tất cả. Giỏ hàng có accessible count khi có dữ liệu thật.

Mobile: logo, tài khoản và giỏ ở top bar gọn; giữ bottom navigation hiện có, đối chiếu trước khi thay shell. Nhãn Trang chủ / Dịch vụ / Mỹ phẩm / Đặt lịch. Các lối vào tài khoản và thông báo phải có. Không để bottom bar, sticky CTA và nút liên hệ chồng lên nhau; tính safe-area và phần padding cuối.

## 4. Trang chủ: cân bằng 50–50

### Thứ tự

1. Header.
2. Intro ngắn: “Chăm sóc tại tiệm. Nâng niu mỗi ngày.”; câu phụ: “Dịch vụ thư giãn và mỹ phẩm chăm sóc tại nhà.” Đây là copy đề xuất.
3. Cặp hero ngang bằng: Dịch vụ tại Lucy Spa và Mỹ phẩm dành cho bạn. Hai ảnh cùng tỷ lệ, cùng chiều cao, chữ và CTA cùng độ nhấn. Không có banner riêng thiên về dịch vụ ở phía trên.
4. Khám phá dịch vụ: bốn nhóm gội đầu / da mặt / nail / massage, mô tả và giá từ dữ liệu thật. Không tự sắp xếp theo giá thấp nhất; chủ tiệm chọn dịch vụ đại diện.
5. Mỹ phẩm tuyển chọn: bốn sản phẩm desktop, hai cột mobile; lựa chọn từ dữ liệu được cấu hình, không tự gọi “bán chạy” khi không có căn cứ.
6. Thương hiệu: logo được phép sử dụng, cùng chiều cao thị giác; liên kết lọc thương hiệu. Đề xuất hàng tĩnh để tránh nhiều vùng chuyển động cùng lúc; nếu giữ marquee hiện có thì áp dụng pause/reduced motion và không thêm khu vực auto khác.
7. Ưu đãi: chỉ khi có dữ liệu hợp lệ, cho hai mảng cơ hội hiển thị ngang nhau. Không bịa giảm giá, đánh giá, số khách, chứng nhận hay hiệu quả điều trị.
8. Giới thiệu ngắn và địa chỉ/giờ mở cửa/liên hệ, footer.

Tổng mức nhấn và diện tích nội dung hai mảng tương đương; không cần mọi section đều chia cột 50%. Mobile xếp dọc hai hero, mỗi ảnh khoảng 4:3 hoặc 16:10, phần chữ ngắn. Hai lối vào phải xuất hiện sớm, tránh hero đầu chiếm trọn màn hình khiến mỹ phẩm bị đẩy quá xa.

### Hai slideshow

Đã được chủ tiệm yêu cầu có hai vùng luân phiên: dịch vụ (gội đầu, nail, massage body, mặt nạ...) và mỹ phẩm (kem dưỡng, serum, tinh dầu... khi thực sự có bán).

- Chỉ ảnh và tên slide đổi; heading nhóm, câu giới thiệu chung và CTA danh mục đứng yên. Nhãn nằm trong ảnh, cùng vị trí và đủ tương phản. Nếu SKU có tên dài thì caption ngắn đã duyệt, accessible name vẫn đủ.
- Dịch vụ mặc định 6 giây/slide, mỹ phẩm 7 giây/slide với lần đầu trễ hơn 3 giây; không tự đồng bộ để hai vùng chuyển liên tục cùng lúc. Đây là timing đề xuất, có thể giảm số vùng tự chạy trên mobile nếu kiểm thử cho thấy phân tán.
- Crossfade 700ms, opacity-only theo MOTION_SPEC.md; không scale liên tục, không parallax. Dùng motion token và wrapper hiện có. Không cần thêm thư viện carousel nếu kit đã đáp ứng.
- Mỗi nhóm có Previous/Next, dot và Pause/Play riêng, accessible labels tiếng Việt/Anh. Pause/Play nhìn thấy được, vùng bấm ít nhất 44x44 dù icon nhỏ.
- Hover/focus/touch dừng vùng liên quan. Sau thao tác next/dot, giữ dừng cho đến khi bấm Play. Người dùng bấm Pause phải được giữ ý định; rời hover không tự bật lại manual pause.
- Dừng khi tab ẩn, hero ra ngoài viewport; không reset vị trí khi quay lại. Reduced motion hoặc công tắc hiệu ứng tắt: không autoplay/crossfade, vẫn dùng điều khiển thủ công.
- Không tự chuyển focus, không live announce slide tự chạy. Ảnh/slide không hoạt động không có liên kết focusable hay click-through.
- Click ảnh đi đúng dịch vụ/sản phẩm của slide đang hiển thị; CTA cố định đi danh mục. Không nested links. Thay slide không làm liên kết và nhãn lệch nhau.
- 1 ảnh: không autoplay, không dots/arrows thừa. 0 ảnh: render phiên bản chữ gọn, không một ô trống lớn. Không trộn các SKU không có thật.
- Ảnh đầu mỗi khối tải ưu tiên có cân nhắc LCP; preload slide kế cận sau đó, không tải tất cả ảnh full-size. Width/height và khung cố định để tránh layout shift; alt phù hợp.

## 5. Danh sách và chi tiết dịch vụ

Danh sách: heading gọn, một câu phụ, tìm kiếm, bốn nhóm. Dùng section theo nhóm hoặc filter hiện có, giữ query và hành vi tìm kiếm. Nội dung đầu tiên nằm gần toolbar.

Nếu thiếu ảnh: dùng menu dịch vụ hai cột desktop/một cột mobile, tên + mô tả ngắn + thời gian + giá + hành động. Không ép hàng chục ô ảnh giữ chỗ. Một số ảnh nhóm tốt có thể đặt ở đầu nhóm. Nếu dùng thẻ có ảnh, ảnh phải có nguồn hợp lệ, cùng tỷ lệ và thật sự liên quan.

Giá cố định, khoảng giá và đơn vị /ngón giữ đúng hợp đồng dữ liệu. Tên dịch vụ không cắt mất; dài được xuống dòng. Booking giữ service preselection hiện có.

Chi tiết: tiêu đề, mô tả, thời gian, giá và CTA đặt lịch ở vùng đầu; ảnh cận quy trình chỉ khi có. Các mục gồm những gì / bước thực hiện / lưu ý / FAQ chỉ render từ nội dung đã có và đã duyệt. Không tạo claims chăm sóc da hoặc quy trình giả để lấp chỗ. Gợi ý cùng nhóm, CTA cuối. Mobile có CTA gọn nhưng không chồng bottom nav.

## 6. Danh sách và chi tiết mỹ phẩm

Danh sách: tiêu đề ngắn; khi lọc thương hiệu, tiêu đề/nhãn ngữ cảnh thể hiện thương hiệu đã chọn. Search + sort, sidebar filter desktop; filter drawer mobile. Không thêm filter loại da/nhu cầu/tồn kho nếu backend chưa hỗ trợ; giữ brand/category/search/sort hiện có trước.

Grid: 4 cột desktop khi đủ chiều rộng, 3 tablet, 2 mobile; sidebar làm hẹp vùng thì dùng 3 thay vì cố ép 4. Ảnh 1:1, object-contain, không bóp méo/cắt bao bì, cùng vùng padding. Không làm trắng ảnh bằng cách xóa watermark trái phép.

Thẻ: thương hiệu nhỏ (nếu dữ liệu có) → tên → giá → availability. Badge tối đa những nhãn có dữ liệu thật; ưu tiên một nhãn rõ nhất, không tự bỏ thông tin giảm giá cần thiết. Giá chính nổi nhất, giá cũ nhỏ. Đề xuất giảm ưu tiên “Mới”, gom thông tin pre-order. Dùng full-name accessible path cho touch/keyboard, không chỉ title tooltip. Việc thay năm hàng cố định/tên hai dòng trong DESIGN.md 17.4 phải duyệt.

Pagination giữ 20/page theo contract. Không tự thay bằng infinite scroll. Filter/query có thể chia sẻ URL như hiện có, reset trang phù hợp.

Chi tiết: gallery trái, tên + brand + tóm tắt + giá + availability + quantity + mua bên phải. Khách chưa đăng nhập giữ hành vi login và return URL. Không tự làm guest checkout. Giữ giá VND, discount, pre-order và điều kiện hàng thật. Mô tả/ingredient/usage/đối tượng bằng accordion theo dữ liệu; liên hệ mua tại tiệm thu gọn. SKU hết hàng/không ảnh/không giá cũ/đã giảm/đặt trước phải có layout riêng hợp lý.

## 7. Khu vực thành viên

Desktop đề xuất sidebar trái: Tổng quan, Lịch hẹn, Hóa đơn, Điểm thưởng và ưu đãi, Đơn hàng online, Thông báo, Hồ sơ. Content phải bắt đầu gần heading, không khoảng trống lớn. Mobile sidebar thành menu mục tài khoản có nhãn rõ và trạng thái current; không tạo hai hàng tab ngang dài.

Tổng quan: lời chào ngắn; lịch hẹn sắp tới; hai ví Spa/Beauty; hóa đơn gần nhất; thông báo. Không hiển thị dữ liệu cá nhân thật trong mockup. Empty states nhỏ gọn và có lối đi hữu ích.

Lịch hẹn: sắp tới và lịch sử; service, thời gian, trạng thái; chi tiết/đổi/hủy chỉ khi backend cho phép. Không thay quyền hủy hay chính sách đến trễ. Danh sách desktop, card mobile, không bỏ thông tin quan trọng.

Hóa đơn: mã/ngày/tổng/còn phải trả/trạng thái; chi tiết và PDF/in giữ chức năng hiện có. Không lẫn hóa đơn tại quầy với đơn hàng online.

Điểm: giữ hai ví độc lập Lucy Spa và Lucy Beauty; số dư, hạng, progress đến hạng tiếp theo, ưu đãi; bảng hạng; lịch sử; combo đang có, lịch sử sử dụng gồm buổi cho người thân; giới thiệu; quà. Có thể chia thành tab phụ hoặc accordion dễ tìm để giảm chiều dài. Không gộp ví, tự thay mức tích/đổi, số điểm, ngưỡng hạng, ưu đãi hay luật combo. Mọi giá trị lấy từ hệ thống; số trong mockup không phải policy.

Đơn hàng online: trạng thái, mã/ngày, tổng, item summary và chi tiết theo dữ liệu thật. Empty state dẫn sang mỹ phẩm. Không tạo nút hủy/hoàn tiền/thanh toán lại nếu hợp đồng chưa có.

Thông báo: đề xuất feed dễ đọc, icon loại, tên thông báo, thời gian, read/unread; giữ filter, refresh, menu row và mark-all. Mark-as-read là mutation, không thực hiện trên tài khoản thật trong quá trình thiết kế. Popover chuông có max-height + scroll, Xem tất cả. Các hành động hiện có phải có đường truy cập.

Hồ sơ: nhóm thông tin cá nhân và email; giữ trường được phép sửa, xác minh/đổi email hiện có. Số điện thoại/ngày sinh nếu khóa thì vẫn khóa. Đề xuất chỉnh tên trên dialog/drawer đúng rule hiện có. Xóa tài khoản là khu vực riêng, ít nổi bật, giữ đầy đủ xác nhận và hậu quả; không bao giờ chạy thử trên tài khoản thật.

## 8. Đặt lịch, giỏ hàng và checkout — đề xuất chưa xác minh đầy đủ

Ảnh chỉ xác minh giỏ hàng trống, chưa có booking wizard hoặc checkout có dữ liệu. Claude phải kiểm kê từ code trước khi chốt bản thiết kế các màn hình này.

Đặt lịch: giữ đúng các bước, chọn dịch vụ, số khách, kỹ thuật viên nếu được hỗ trợ, ngày/giờ còn trống, tổng kết và xác nhận hiện có. Bản mockup chỉ minh họa hình thức; không mặc định các bước gợi ý là quy tắc. Không bịa slot trống; không thay timezone, branch scope, quy tắc giữ chỗ hoặc tạo booking thật để test giao diện.

Giỏ có hàng: item ảnh/tên/giá/số lượng/xóa và summary desktop; mobile xếp dọc. Giữ xử lý availability, thay giá, limits, coupon/points chỉ khi thực sự được hỗ trợ. Pre-order thông báo theo backend.

Checkout: địa chỉ, người nhận, lựa chọn được hỗ trợ, tổng và thanh toán theo code hiện tại. Không tự thêm COD hoặc thanh toán thẻ. Giữ PayOS/QR nếu đó là flow đang dùng; trạng thái pending/expired/success/failure và tránh submit trùng. Kiểm thử trên môi trường thử, không thanh toán thật.

Auth: login/register/forgot/reset/verification theo flow hiện có. Có thể nhóm và giảm cảm giác dài nhưng không tự bỏ trường bắt buộc. Copy phải giải thích đúng return flow: mua hàng thì không viết chỉ đặt lịch.

## 9. Trang phụ

Contact: địa chỉ/giờ/điện thoại/chỉ đường lên gần đầu; map có fallback link khi không tải; không coi tải chậm là lỗi vĩnh viễn. Footer gọn, đủ legal/policy links.

Policy/CMS: article column đọc được, TOC desktop, mục lục thu gọn mobile, giảm khoảng trống đầu. Giữ nguyên nội dung chính sách trừ chỉnh sửa được duyệt. Bản /en đang có policy tiếng Việt: ghi thành việc cần bản dịch duyệt, không tự phát hành bản dịch pháp lý.

404/error: tên lỗi dễ hiểu, quay lại/trang chủ/đặt lịch phù hợp; giữ error boundary/retry thật. Ticket token và màn hình xác nhận chỉ thiết kế sau khi đọc route và dữ liệu được phép hiển thị, không dùng token giả để khẳng định đã test.

## 10. Ảnh và nội dung

- Không cần ảnh toàn cảnh đẹp; ưu tiên cận thao tác có quyền sử dụng, sản phẩm hãng/nhà phân phối được phép, sản phẩm chụp thật.
- Ảnh stock/AI không đại diện cho không gian, nhân viên hay kết quả thật. Không gắn nhãn “Lucy Spa thực tế” lên ảnh minh họa. Hình chụp khách phải có sự đồng ý.
- Bộ slider dịch vụ 4 ảnh: gội đầu, nail, massage, chăm sóc da. Bộ mỹ phẩm 4 ảnh: nhóm hàng thực sự bán, có link đúng sản phẩm/danh mục. Thiếu ảnh thì dùng ít slide, không tự bịa nguồn.
- Không tận dụng thông tin cá nhân trong ảnh tài khoản vào file công khai hoặc ví dụ; dùng dữ liệu hư cấu đã gắn nhãn.
- Tiếng Việt tự nhiên, spa không dùng “khám”. Kiểm tra VI/EN, đặc biệt “Hari wash” và tên policy chưa dịch. Không cam kết kết quả chăm sóc da chưa có căn cứ.

## 11. Trạng thái và khả năng tiếp cận

Mỗi mẫu có loading, empty, error/retry, success, disabled, long text, nhiều item, no image; không để skeleton vô thời hạn khi request thất bại. Giữ focus rõ, label input, semantic heading, contrast AA, keyboard và touch; 44px targets. Giá nowrap nhưng các cột không ép tràn màn hình; tên dài có đường đọc đầy đủ.

Không màu sắc đơn độc để biểu thị trạng thái. Drawer/dialog focus trap, Escape/close, trả focus đúng. Không autoplay gây thông báo liên tục cho screen reader. Chụp/check ở 360, 768, 1440 và text 130%/200% theo gate áp dụng; light-only. Không tuyên bố pixel-perfect chỉ từ ảnh AI.

## 12. Triển khai và nghiệm thu

1. Inventory route/component/API từ code có chọn lọc; git status trước khi sửa; tôn trọng thay đổi đang có.
2. Liệt kê xung đột: nền, font, radius, bố cục, spacing, tên sản phẩm và motion so DESIGN.md. Chủ tiệm duyệt; sau đó cập nhật mục bị thay thế, tránh chồng hai spec.
3. Làm trang chủ và shared customer chrome trước; demo desktop/mobile; duyệt trước khi lan rộng.
4. Catalog services/products → detail → member → booking/shop flows → phụ.
5. Dùng packages/ui, một token source và density phù hợp. Không style override toàn site làm admin đổi ngoài phạm vi.
6. Kiểm tra targeted test/typecheck/lint, UX screenshots và DOM audit/ratchet theo quy tắc hiện hành của repo. Gate chỉ claim khi chạy thật, mở từng ảnh và ghi rõ. Thiếu server/data thì báo chưa kiểm được, không giả ảnh kết quả.
7. Chức năng không có ảnh vẫn phải đối chiếu code, không bỏ vì mockup thiếu. Không thêm tính năng backend để khớp ảnh.
8. Báo cáo ngắn mỗi Step; handoff thêm tối đa 5 dòng theo CLAUDE.md. Không commit/push/deploy khi chưa có yêu cầu riêng.

## 13. Các mục cần chủ tiệm duyệt từ bộ mẫu

- Nền trắng ấm thay nền xám hiện tại; serif chỉ cho marketing; radius 12 hoặc giữ 18.
- Cặp hero 50–50 và thứ tự nội dung, nhãn CTA, bố cục mobile.
- Sidebar thành viên và việc gom liên kết header.
- Đề xuất cách trình bày thẻ sản phẩm thay rule năm hàng hiện tại.
- Timing/pause của slider, hàng logo tĩnh thay marquee.

Chưa coi các mục này là approved chỉ vì bộ mẫu đã được tạo.
