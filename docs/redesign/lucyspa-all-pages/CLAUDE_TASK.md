# Lucy Spa — yêu cầu triển khai giao diện từ bộ thiết kế

<!-- contract-banner -->

> **Trạng thái 20/10/2026 (chỉ thị `CHI_THI_THIET_KE_THEO_TOAN_BO_ANH_MAU.md`).** Hợp đồng thiết kế hiện hành duy nhất là **DESIGN.md mục 18**; file này chỉ điều khiển quy trình triển khai. Bị thay thế: mục "Bám sát ảnh mẫu" #8 (khung 1024/480 px → viewport 1440/390 trong DESIGN.md 18.3), "Phạm vi tạm thời" cuối file (Step 1 đã được làm lại theo chỉ thị mới), và mọi chỗ coi giao diện cũ là cấu trúc phải giữ (xem DESIGN.md 18.2, 18.9).

> **Đính chính 21/10/2026 (Chủ tiệm; hợp đồng: DESIGN.md 18.4 và 18.5.4).** Màu: nền trang **#F5F5F7**, mọi bề mặt (thẻ, form, menu, dropdown, hộp thoại, ngăn kéo, popup, header) **#FFFFFF**, burgundy **#782B37**; thay thế #FAF7F3 và #FFFFF0 ở bất kỳ chỗ nào còn ghi. Chữ: **Newsreader** cho tiêu đề (trang, mục, thẻ, hộp thoại), **Noto Serif** cho mọi chữ còn lại (giao diện khách ngay bây giờ; POS và admin chuyển ở giai đoạn riêng, chưa làm). Header: thanh trắng dính duy nhất, chữ LUCY SPA chính giữa, Dịch vụ + Mỹ phẩm bên trái, EN | VI + Đặt lịch + tài khoản + giỏ bên phải; phía trên là **dải thông báo** màu burgundy chữ trắng do Chủ tiệm quản lý trong admin Website (tab "Dải thông báo"), không dính, ẩn hoàn toàn khi tắt hoặc không có thông báo hợp lệ.

> **Cập nhật 22/10/2026 (Chủ tiệm duyệt phương án v2; hợp đồng: DESIGN.md 18.0).** Phương án v2 (Inter là font duy nhất, nền #F5F5F7, bề mặt #FFFFFF, burgundy #782B37, nút và chip dạng viên thuốc, header chỉ có chữ LUCY SPA căn giữa, hai thẻ hero bằng nhau đổi ảnh bằng chip, không tự chạy) là **chuẩn thị giác hiện hành của giao diện khách hàng**. Trong tài liệu này, mọi điều khoản về font serif (Newsreader, Noto Serif), nút bo 4/8 px, bán kính 12, màu ink/muted/viền ấm, hai carousel hero tự chạy và "ảnh mẫu là thiết kế đích" **bị v2 thay thế ở phần v2 thể hiện**; ảnh mẫu chỉ còn là tham chiếu **nội dung và chức năng** cho phần v2 chưa thay thế. Dữ liệu minh họa của v2 không phải dữ liệu thật. **UI UX Pro Max là skill thiết kế chính của toàn hệ thống** (các skill còn lại hỗ trợ). Bản v2 đã duyệt và nguồn: `docs/redesign/proposal-inter/v2/`.

## Mục tiêu và phạm vi

Triển khai toàn bộ website khách hàng theo 44 cặp PNG desktop/mobile. Dịch vụ tại tiệm và bán mỹ phẩm có trọng lượng ngang nhau, đặc biệt trang chủ. Phong cách boutique ấm áp, tinh tế, phù hợp một tiệm nhỏ.

Bộ bàn giao: desktop/44PNG, mobile/44PNG, assets/7PNG rời, manifest.json ánh xạ từng trang, DESIGN_BRIEF.md quy chuẩn, IMPLEMENTATION_NOTES.md đính chính, README.md và index.html tra ảnh. IMAGE_PROMPTS.json chỉ lưu prompt tạo mockup, không phải yêu cầu tạo thêm sản phẩm hay chính sách.

Đây là bộ thiết kế, không phải mã nguồn hoàn chỉnh. Dựng chữ, nút, form, bảng và bố cục bằng component thật; không dùng PNG nguyên trang làm giao diện.

## Đọc trước khi thực hiện

1. Đọc CLAUDE.md, DESIGN.md, LUCYSPA_HANDOFF.md và hướng dẫn hiện hành của repository.
2. Đọc file này, DESIGN_BRIEF.md, IMPLEMENTATION_NOTES.md.
3. Kiểm tra Git, route, component, API và dữ liệu hiện có; giữ nguyên thay đổi đang làm của người dùng.
4. Mở cả ảnh desktop và mobile của trang sắp thực hiện, không đoán từ tên file.
5. Lập bảng theo dõi 44 mã trong manifest: route thực, component, ảnh đã xem, triển khai, kiểm thử và phần thiếu.

Nghiệp vụ, phân quyền và nội dung đã duyệt trong repo là nguồn chuẩn. Brief và IMPLEMENTATION_NOTES sửa các chi tiết AI sai trong PNG. Skill hỗ trợ cách thực hiện, không tự thay thiết kế hoặc nghiệp vụ. Xử lý xung đột với DESIGN.md theo cơ chế phê duyệt thực sự áp dụng trong repo; không hỏi lại lựa chọn người dùng đã chốt rõ.

## Skill cần dùng theo từng giai đoạn

**BẮT BUỘC XUYÊN SUỐT CẢ 44 TRANG/TRẠNG THÁI, DESKTOP VÀ MOBILE.** Không có ngoại lệ cho trang trong, form, tài khoản, chính sách, trang lỗi hoặc công việc tiếp tục ở phiên sau. Không chỉ dùng skill ở trang chủ rồi code các trang khác tùy ý. Thực hiện cổng kiểm tra và ghi bằng chứng theo SKILL_COVERAGE.md cho từng mã trang.

Mỗi trang đi qua đủ: phân tích bằng ui-ux-pro-max; dựng giao diện bằng frontend-design:frontend-design; áp dụng react-best-practices cho React liên quan; rà bằng web-design-guidelines; kiểm thử bằng webapp-testing. Với trang chỉ tái dùng component, vẫn rà và test tích hợp route theo skill; chỉ mục không áp dụng mới được ghi N/A kèm lý do. Không đánh dấu cả bộ đã dùng chỉ từ một lần chạy.

Đọc MOTION_SPEC.md và áp dụng header, nội dung, hình ảnh, carousel, thông báo và popup đúng ngữ cảnh trên từng trang. Tiếp tục sau compaction/phiên mới phải đọc lại bảng tiến độ và yêu cầu áp dụng, không bỏ skill hoặc tự đổi hệ motion. Hướng dẫn đã đọc còn trong ngữ cảnh có thể tái dùng; khi mất ngữ cảnh hoặc skill đổi phiên bản thì mở lại.

Đọc SKILL.md thực tế trước lần áp dụng đầu tiên và nêu ngắn gọn skill đang dùng. Skill project nằm ở .claude/skills/; skill plugin dùng phiên bản được Claude Code cài và liệt kê trong /skills. Không coi tên trong tài liệu này là bằng chứng đã đọc hoặc đã chạy.

| Giai đoạn                     | Skill                           | Yêu cầu áp dụng                                                                                          |
| ----------------------------- | ------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Phân tích và triển khai UI/UX | ui-ux-pro-max                   | Rà typography, mật độ, responsive và khả năng sử dụng theo hướng đã chốt; không tự chọn phong cách khác. |
| Dựng giao diện                | frontend-design:frontend-design | Dựng component và hoàn thiện chi tiết theo từng cặp ảnh; không thay bằng landing page chung chung.       |
| Sửa React                     | react-best-practices            | Áp dụng phần phù hợp stack/version thực tế; không refactor ngoài phạm vi.                                |
| Rà UI                         | web-design-guidelines           | Kiểm tra label, heading, bàn phím, focus, tương phản, bố cục và trạng thái.                              |
| Kiểm thử trình duyệt          | webapp-testing                  | Kiểm tra luồng hiện có, desktop/mobile và chụp kết quả thật; báo rõ khi môi trường không chạy được.      |

Nếu thiếu skill bắt buộc, báo đúng tên và chặn giai đoạn phụ thuộc; không âm thầm code không có skill thay thế yêu cầu của chủ tiệm. Vẫn được kiểm kê tài liệu/tài nguyên và làm phần độc lập có đủ skill. Không đánh dấu trang đạt khi thiếu skill hoặc thiếu QA. Không tự cài plugin hoặc đổi cài đặt tài khoản.

design-system và ui-styling bắt buộc cho phần thay token/component tương ứng, rồi áp dụng lại quy tắc đã xác định xuyên suốt các trang dùng chúng; brand khi đối chiếu nhận diện. Không cần nạp skill không liên quan. Đọc react-view-transitions khi thực sự dùng kỹ thuật đó; không tự thêm route transition hoặc tạo ưu đãi vì có banner-design. Bộ skill cốt lõi ở trên vẫn bắt buộc cho mọi trang.

## Ảnh thiết kế và tài nguyên

Ảnh mockup thể hiện bố cục và hướng thị giác, không phải dữ liệu kinh doanh hoặc văn bản pháp lý. Chuẩn hóa cùng một hệ component, header/footer và typography dù ảnh tạo độc lập có sai khác.

7 file PNG rời trong assets/:

- hairwash.png: gội đầu.
- facial.png: chăm sóc da mặt.
- nails.png: nail.
- massage.png: massage bàn tay; không mô tả thành massage body.
- cream.png: nhóm kem dưỡng không thương hiệu.
- serum.png: nhóm serum không thương hiệu.
- skincare.png: still life nhóm mỹ phẩm không thương hiệu.

Đây là ảnh AI minh họa, không phải cơ sở, khách hàng, nhân viên thật hoặc SKU đang bán. Ảnh sản phẩm cụ thể và thông tin phải lấy đúng catalog. Không gắn tên thương hiệu lên bao bì AI.

7 ảnh không bao phủ mọi ảnh trong 88 mockup. Nếu thiếu hình: tìm asset hợp lệ có sẵn trong repo/catalog; ghi rõ phần thiếu, dùng fallback hiện có phù hợp ở bản phát triển. Không tự nhận đã tái hiện đủ, giả hình nội thất sang trọng hoặc tự tạo ảnh mới khi chưa được yêu cầu.

Giữ bản gốc, tối ưu bản dùng web bằng pipeline hiện có; có kích thước, alt, responsive crop và loading phù hợp. Không nhúng PNG khổng lồ bằng base64.

## Yêu cầu phải giữ

- Trang chủ: 50–50 dịch vụ/mỹ phẩm desktop, xếp dọc cân bằng mobile. Hai carousel độc lập; ảnh/chú thích đổi, tiêu đề khối và CTA cố định; trước/sau, chấm chọn, tạm dừng, reduced-motion.
- Dịch vụ/mỹ phẩm: giữ tìm kiếm, filter, sort, pagination, giá, biến thể, tình trạng hàng và thao tác thật.
- Tài khoản: 7 nhóm Tổng quan, Lịch hẹn, Hóa đơn, Điểm thưởng và ưu đãi, Đơn hàng online, Thông báo, Hồ sơ.
- Booking: 4 bước Dịch vụ → Khách → Kỹ thuật viên & thời gian → Xác nhận; giữ mapping dịch vụ/khách, field, validation và điều kiện thao tác.
- Hai ví điểm Lucy Spa/Lucy Beauty độc lập; giữ cách tích/đổi, hạng, combo, giới thiệu và quà tặng hiện có.
- Giỏ hàng/checkout/PayOS: giữ trạng thái thật, điều kiện hàng đặt trước/nhận hàng, chính sách và cách tính tiền.
- Giữ backend, API, phân quyền, dữ liệu, VND, VI/EN. Không đổi schema hoặc thêm endpoint để khớp chi tiết AI.
- Giữ dialog/loading/empty/error/success/disabled và thao tác hiện có dù PNG không vẽ hết.
- Admin/POS ngoài phạm vi; kiểm tra tác động khi đổi shared component.
- Không thêm wishlist, đánh giá, newsletter, social login, phương thức thanh toán hoặc cam kết chỉ vì xuất hiện trong ảnh.

## Thứ tự triển khai

1. Kiểm kê, xác định tài nguyên thiếu và xử lý xung đột thiết kế.
2. Token/component dùng chung, header/footer, trang chủ desktop/mobile.
3. Dịch vụ, mỹ phẩm và trang chi tiết.
4. Auth, 4 bước booking và trạng thái kết quả.
5. Giỏ hàng, checkout, trạng thái thanh toán, phiếu nhận hàng.
6. Tài khoản, lịch hẹn, hóa đơn, điểm, đơn hàng, thông báo, hồ sơ và màn hình chi tiết/xóa.
7. Liên hệ, chính sách, điều khoản, 404, lỗi.
8. Đối chiếu đủ 44 mã; hoàn thiện trạng thái và i18n còn thiếu.

Làm từng nhóm có kiểm tra trước khi mở rộng. Không dừng ở kế hoạch hoặc trang chủ rồi báo xong toàn bộ. Khi cần quyết định ảnh hưởng phần phụ thuộc, tiếp tục phần độc lập đã được phép trong lúc chờ.

## Kiểm tra và bàn giao

**BẮT BUỘC LIỀN MẠCH KHI CHUYỂN TRANG/TÁC VỤ:** đọc và thực hiện SMOOTHNESS_QA.md trên toàn bộ44trang/trạng thái. Không nháy trắng/font/theme/auth, không giật header/footer, nhảy bố cục, mất scroll/form hoặc hiển thị request cũ. Animation không được che lỗi tải hoặc chặn thao tác. Giữ shell ổn định, xử lý loading đúng vùng và kiểm tra bằng tương tác/video/trace thực. Chỉ đánh dấu đạt sau khi sửa và kiểm tra lại; đọc code hoặc screenshot tĩnh không đủ.

Chỉ kết luận hoàn thành toàn bộ khi đủ 44 mã trong SKILL_COVERAGE.md có bằng chứng skill, kiểm tra desktop/mobile và motion/reduced-motion. Chỉ có trang chủ hoặc shared component đạt không khiến trang khác tự đạt. Không bỏ qua trạng thái trong cùng route. Khi có lỗi, sửa và chạy lại kiểm tra liên quan trước khi cập nhật kết quả.

Kiểm tra bộ lọc dịch vụ bằng kết quả thực: Tất cả hiện mọi nhóm; Gội đầu chỉ hiện gội đầu; các nhóm khác tương tự. Kết hợp tìm kiếm với nhóm đang chọn, kiểm tra số kết quả và trạng thái rỗng. Active tab phải khớp nội dung trên cả desktop/mobile. Xem đính chính trang02 trong IMPLEMENTATION_NOTES.md.

- Chạy kiểm tra phù hợp/bắt buộc của repo; không ghi pass khi chưa chạy.
- Browser QA tối thiểu360/390/768/1280/1440px. Kiểm tra tràn ngang, ảnh lỗi, tên/giá dài, form lỗi, menu, bàn phím, focus, touch target, sticky CTA, reduced-motion.
- Đối chiếu screenshot thật với đúng PNG; ghi sai khác có chủ đích. Không dùng ảnh AI làm bằng chứng app đã chạy.
- Dùng môi trường/tài khoản test phù hợp. Không tạo giao dịch hoặc đổi dữ liệu thật chỉ để chụp ảnh.
- Nếu browser/backend/test không chạy được, ghi nguyên nhân và phạm vi chưa kiểm, không coi là đạt.
- Báo file/component thay đổi, bảng hoàn thành44 mã, kiểm tra thực chạy, screenshot nếu có, tài nguyên và phần còn thiếu; tuân thủ quy tắc handoff của repo.
- Không commit/push/deploy khi chưa có yêu cầu riêng.

## Bám sát ảnh mẫu — yêu cầu cập nhật của Chủ tiệm (20/10/2026)

Yêu cầu của Chủ tiệm (20/10/2026), áp dụng cho TOÀN BỘ 44 trang/trạng thái, desktop và mobile, cả phần đã code lẫn phần sắp làm:

1. **Bám sát ảnh mẫu, không chỉ lấy cảm hứng rồi tự thiết kế lại.** Ảnh trong `docs/redesign/lucyspa-all-pages/{desktop,mobile}/` là mục tiêu thị giác: bố cục, tỷ lệ, font chữ, cỡ chữ, màu sắc, khoảng cách, hình dạng nút, ảnh, icon, header, footer, thẻ, form, menu và mọi thành phần ảnh thể hiện.
2. **Phần đã code phải rà lại.** Sửa mọi khác biệt chưa được Chủ tiệm duyệt rõ ràng. Đề xuất khác ảnh trong báo cáo cũ không tự là "đã duyệt"; yêu cầu này thay thế việc chấp nhận chung chung giao diện hiện tại (kể cả câu "giữ font, hình dạng nút, bố cục và copy hiện tại" ở DESIGN.md 18.5).
3. **Token và component dùng chung chuẩn hóa theo ảnh** để các trang nhất quán; mỗi lần đổi phải kiểm các nơi dùng khác (admin/POS không bị ảnh hưởng).
4. **Không dùng PNG nguyên trang làm giao diện**: dựng bằng component thật và tài nguyên rời.
5. **Giữ dữ liệu thật, chức năng, validation, phân quyền, accessibility, nghiệp vụ đã duyệt.** Không bịa nội dung, không xóa tính năng để giống ảnh. Khi ảnh mâu thuẫn nghiệp vụ hoặc đính chính đã duyệt thì giữ nghiệp vụ và báo rõ khác biệt; không dùng ngoại lệ này để tự đổi phong cách hay bố cục.
6. **Thành phần/trạng thái không có ảnh**: tra tài liệu, dùng hệ thiết kế rút từ ảnh và component liên quan. Quyết định ảnh hưởng đáng kể tới giao diện hoặc hành vi thì trình phương án cụ thể để Chủ tiệm quyết, không tự chọn.
7. **Mỗi trang**: trước khi code đọc tài liệu, xác định skill, đọc SKILL.md và tài liệu con cần thiết, thông báo skill và mục đích; tra `manifest.json`, mở trực tiếp đúng ảnh desktop/mobile và tài nguyên liên quan. Trong khi làm đối chiếu tài liệu, skill, ảnh; ghi lý do nếu bỏ một bước. Trước khi báo xong chạy giao diện và tương tác thật, mở screenshot desktop/mobile đối chiếu ảnh mẫu, cập nhật SKILL_COVERAGE.md bằng bằng chứng thực.
8. **Mỗi trang hoàn thành phải có** ảnh so sánh mẫu/bản chạy ở **viewport đã chốt** (Chủ tiệm, quyết định A, 20/10/2026): desktop 1440 CSS px, điện thoại 390 CSS px, kiểm responsive thêm 360/430/768. Chiều rộng bitmap của PNG **không phải** viewport CSS; giả định cũ "khung 480 CSS px" không có nguồn và đã bị gỡ (DESIGN.md 18.3). So sánh: PNG được thu **đồng đều** (giữ tỉ lệ) về chiều rộng ảnh chụp, đặt cạnh nhau và chồng ảnh (hòa 50 %) theo từng vùng, không kéo méo, không đổi tỉ lệ riêng từng bên, không chọn vùng cho giống. Cỡ chữ và vùng bấm không suy ra bằng cách thu PNG: chữ nội dung 16 px, vùng bấm 44 px, nội dung tối đa 1200 px; mỗi khác biệt do quy tắc đó là một ngoại lệ ghi trong danh sách khác biệt còn lại kèm lý do. **Không đánh dấu đạt** khi còn khác rõ về bố cục, tỷ lệ, thành phần hoặc thiếu tài nguyên mà chưa được duyệt.
9. Báo riêng phần chưa làm, chưa kiểm hoặc bị chặn. Nạp skill hoặc test pass không đủ để báo xong. Không chạy lại máy móc mọi skill sau mỗi sửa nhỏ; rà lại khi thay đổi có liên quan. Tự thực hiện xuyên suốt, không chờ nhắc.

Phạm vi tạm thời do Chủ tiệm giao cùng ngày: dừng mở rộng Step 2; chỉnh nền tảng dùng chung và trang chủ theo ảnh; rà phần Step 2 đã code; báo cáo để duyệt trước khi tiếp tục; chưa commit/push/deploy.
