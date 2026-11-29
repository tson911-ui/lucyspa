# Lucy Spa — tiêu chí nghiệm thu chuyển trang và thao tác mượt

<!-- contract-banner -->

> **Đính chính 21/10/2026 (Chủ tiệm; hợp đồng: DESIGN.md 18.4 và 18.5.4).** Màu: nền trang **#F5F5F7**, mọi bề mặt (thẻ, form, menu, dropdown, hộp thoại, ngăn kéo, popup, header) **#FFFFFF**, burgundy **#782B37**; thay thế #FAF7F3 và #FFFFF0 ở bất kỳ chỗ nào còn ghi. Chữ: **Newsreader** cho tiêu đề (trang, mục, thẻ, hộp thoại), **Noto Serif** cho mọi chữ còn lại (giao diện khách ngay bây giờ; POS và admin chuyển ở giai đoạn riêng, chưa làm). Header: thanh trắng dính duy nhất, chữ LUCY SPA chính giữa, Dịch vụ + Mỹ phẩm bên trái, EN | VI + Đặt lịch + tài khoản + giỏ bên phải; phía trên là **dải thông báo** màu burgundy chữ trắng do Chủ tiệm quản lý trong admin Website (tab "Dải thông báo"), không dính, ẩn hoàn toàn khi tắt hoặc không có thông báo hợp lệ. Dải thông báo không được làm nhảy trang: mọi thông báo chung một ô lưới nên chiều cao cố định; dải tắt thì không để lại khoảng trống.

> **Cập nhật 22/10/2026 (Chủ tiệm duyệt phương án v2; hợp đồng: DESIGN.md 18.0).** Phương án v2 (Inter là font duy nhất, nền #F5F5F7, bề mặt #FFFFFF, burgundy #782B37, nút và chip dạng viên thuốc, header chỉ có chữ LUCY SPA căn giữa, hai thẻ hero bằng nhau đổi ảnh bằng chip, không tự chạy) là **chuẩn thị giác hiện hành của giao diện khách hàng**. Trong tài liệu này, mọi điều khoản về font serif (Newsreader, Noto Serif), nút bo 4/8 px, bán kính 12, màu ink/muted/viền ấm, hai carousel hero tự chạy và "ảnh mẫu là thiết kế đích" **bị v2 thay thế ở phần v2 thể hiện**; ảnh mẫu chỉ còn là tham chiếu **nội dung và chức năng** cho phần v2 chưa thay thế. Dữ liệu minh họa của v2 không phải dữ liệu thật. **UI UX Pro Max là skill thiết kế chính của toàn hệ thống** (các skill còn lại hỗ trợ). Bản v2 đã duyệt và nguồn: `docs/redesign/proposal-inter/v2/`.

## Yêu cầu của chủ tiệm

Áp dụng bắt buộc toàn bộ website khách hàng, đủ 44 trang/trạng thái, desktop/mobile: chuyển trang, đổi tác vụ, tải dữ liệu và animation phải liền mạch, không nháy trắng, nhảy bố cục, nháy font, mất trạng thái hoặc giật lặp lại có thể tái hiện.

Đây là tiêu chí phải thực hiện và kiểm chứng, không phải cam kết ứng dụng hiện tại đã đạt. Không thể xác nhận mọi thiết bị/mạng từ ảnh thiết kế hoặc một lần xem trang chủ. Ghi thiết bị, trình duyệt, build, điều kiện mạng và giới hạn thực đo.

## 1. Chuyển trang

- Tái dùng layout/header/footer ổn định; không remount hoặc đổi key cả cây giao diện chỉ để phát animation. Header, giỏ, thông báo và trạng thái đăng nhập không chớp về mặc định rồi xuất hiện lại.
- Điều hướng nội bộ dùng router hiện có; không reload toàn document do dùng sai navigation. Link ngoài, download và hành vi chủ đích khác giữ đúng ngữ nghĩa.
- Không fade toàn trang xuống opacity0 trước khi biết nội dung mới sẵn sàng. Không chèn khoảng trắng giữa exit/enter, màn hình che trang, delay cố định hoặc loading giả để trông sang.
- Ưu tiên nền/layout bền vững và hiển thị nội dung khi sẵn sàng. Transition nội dung nhỏ,150–200ms nếu cần; trang cũ không được gắn tiêu đề/filter của trang mới khi dữ liệu chưa khớp.
- Dữ liệu chậm: giữ shell và đặt skeleton đúng kích thước vùng sắp hiện, không xóa toàn bộ shell. Chỉ giữ dữ liệu cũ khi đúng ngữ cảnh và được chỉ rõ đang cập nhật; không rò dữ liệu tài khoản trước.
- Prefetch/cache theo router hiện có, dung lượng và quyền truy cập; không prefetch mọi SKU hoặc dữ liệu riêng. Không cache thông tin nhạy cảm sai phạm vi hoặc hiển thị dữ liệu người dùng cũ.
- Back/Forward khôi phục scroll, filter, sort và pagination phù hợp. Vào trang mới đưa scroll/focus tới vị trí hợp lý theo router; không luôn kéo đầu trang khi chỉ cập nhật filter.
- Khi đổi route liên tục, kết quả request cũ không được ghi đè route mới. Xử lý race/abort đúng flow; cleanup timer, observer và listener. Không lỗi hydration, mismatch hoặc render lại vô hạn.
- Không cần animation route toàn màn hình. Nếu dùng View Transitions phải có fallback đúng, kiểm tra trình duyệt/version và tương thích router; không tự thêm GSAP/engine thứ hai.

## 2. Chuyển tác vụ và dữ liệu

- UI nhận thao tác ngay; mục tiêu phản hồi nhìn thấy trong100ms trên cấu hình test, kể cả công việc mạng chưa xong. Đây là ngân sách thiết kế, không phải cam kết request hoàn tất100ms.
- Nút có pending/disabled theo nghiệp vụ để tránh gửi trùng. Không khóa cả trang cho một tác vụ cục bộ. Lỗi cho phép phục hồi, giữ dữ liệu form.
- Đổi tab/filter: active state, count, kết quả và empty/loading/error phải đồng bộ. Không chớp toàn bộ danh sách mỗi lần gõ. Giữ focus/caret, hủy hoặc bỏ qua phản hồi tìm kiếm cũ.
- Sort/filter/pagination không làm header hay toolbar dịch vị trí; reserve vùng trạng thái thích hợp. Không dùng stagger dài cho danh sách vừa lọc.
- Booking: giữ field/khách/dịch vụ đã chọn giữa các bước, không reset vì component remount. Chỉ sang bước sau khi validation hợp lệ; không chuyển màn hình thành công trước xác nhận thật.
- Giỏ/đơn/thanh toán: pending rõ, tổng tiền đồng bộ theo dữ liệu thật, không cập nhật lạc quan trạng thái đã thanh toán.
- Không dùng optimistic update cho nghiệp vụ không thể rollback hoặc cần xác nhận server. Trạng thái lỗi không làm biến mất dữ liệu người dùng vừa nhập.

## 3. Chống nháy và layout shift

- Ảnh/banner/gallery/carousel có width/height hoặc aspect-ratio cố định phù hợp breakpoint; skeleton cùng khung, chuyển ảnh không đổi chiều cao.
- Chuẩn bị ảnh kế tiếp trước khi crossfade; nếu tải lỗi thì giữ ảnh hợp lệ hoặc fallback, không fade vào ô trắng. Chỉ một ảnh LCP phù hợp được ưu tiên, không preload cả catalog.
- Font được tải theo pipeline dự án; fallback có metric hợp lý, không ẩn toàn bộ chữ để chờ font. Kiểm tra tiếng Việt, xuống dòng và kích thước CTA khi font chuyển.
- Theme/nền light nhất quán từ render đầu; không chớp nền trắng/xám khác màu trước khi token tải xong. Header không chớp login/logout do state chưa hydrate.
- Mở/đóng modal không làm nội dung ngang dịch vì scrollbar biến mất; khóa/khôi phục cuộn đúng vị trí, không bật trang về đầu. Menu/accordion không đẩy các vùng không liên quan một cách bất ngờ.
- Mobile: kiểm tra thanh địa chỉ động, safe area, màn hình xoay và bàn phím; field/CTA không nhảy hoặc bị che. Tránh chiều cao viewport cố định gây giật.
- Toast, badge và validation có vị trí/không gian hợp lý; không đẩy lại toàn bộ header/form khi text thay đổi.

## 4. Animation và hiệu năng

Tuân thủ MOTION_SPEC.md. Mượt không đồng nghĩa mọi nơi phải animate; ưu tiên hiển thị trực tiếp khi animation không giúp hiểu tác vụ.

Không hiệu ứng chặn tương tác, animation layout toàn trang, blur/parallax nặng hoặc timer chạy nền không cần thiết. Ưu tiên transform/opacity; không rải will-change vĩnh viễn toàn bộ card. Không dựng hai bản form tương tác chồng nhau cho exit/enter. Respect reduced-motion, tab ẩn và vùng ngoài viewport.

Dùng profiler/trace khi có giật, tìm nguyên nhân render, script, decode ảnh, layout/paint, request hoặc hydration rồi sửa nguyên nhân. Không che bằng tăng duration hay thêm spinner. Không tuyên bố60fps hoặc không drop frame nếu chưa đo; ghi tốc độ màn hình/thiết bị và trace thực khi kết luận.

## 5. Ma trận kiểm tra bắt buộc

Dùng webapp-testing và các công cụ thực có; áp dụng các skill còn lại theo SKILL_COVERAGE.md.

- Build gần production theo cách dự án hỗ trợ; không dùng riêng trải nghiệm dev/HMR làm kết luận hiệu năng phát hành.
- Viewport360/390/768/1280/1440; trình duyệt desktop và ít nhất một thiết bị mobile thực nếu có. Thiếu thiết bị thì ghi chưa kiểm, không mô phỏng thành kết quả thật.
- Cold load và lần truy cập lại; điều hướng nội bộ; Back/Forward; refresh/deep link; tab ẩn rồi quay lại.
- Mạng thường và mạng chậm có ghi profile; CPU throttling nếu công cụ hỗ trợ. Request lỗi, timeout, ảnh lỗi và mất mạng phải có trạng thái ổn định.
- Chuyển nhanh giữa route/tab/filter; next/previous carousel; mở/đóng popup liên tiếp; mở dropdown chuông/tài khoản; cuộn trong khi ảnh đang tải.
- Nhập liệu, validation, submit pending/lỗi, đổi bước booking, thêm/sửa giỏ. Chỉ dùng môi trường test cho tác vụ có ghi dữ liệu.
- Bật/tắt reduced-motion; điều hướng bàn phím/focus; menu/dialog và scrollbar; scroll restoration.

Mỗi route/state được rà trong bảng44trang. Mỗi tác vụ/shared component quan trọng có kiểm tra đại diện và kiểm tra tích hợp tại các nơi dùng; thay shared component phải chạy lại luồng bị ảnh hưởng.

## 6. Bằng chứng và điều kiện đạt

Ghi tối thiểu: route/state, chuyển từ đâu tới đâu, thao tác, viewport, build, cache/mạng/CPU, kết quả, phát hiện và đường dẫn log/video/trace nếu có. Screenshot đơn lẻ không chứng minh không nháy/giật.

Các dấu hiệu không đạt: khung trắng giữa route, flash font/theme/auth, header/footer chớp, ảnh đổi làm nhảy trang, dialog làm lệch ngang, phản hồi cũ ghi đè filter mới, mất scroll/form, click bị chặn bởi exit animation, giật có thể tái hiện hoặc lỗi console liên quan.

Lỗi thấy được phải sửa và kiểm tra lại đúng tình huống trước khi đánh dấu đạt. Nếu browser/data/tool bị chặn, ghi Chưa kiểm; không thay bằng ảnh AI, đọc code hoặc lời khẳng định. Báo đúng giới hạn thay vì hứa hoàn hảo trên mọi thiết bị. Không bỏ skill ở trang trong để chạy nhanh.
