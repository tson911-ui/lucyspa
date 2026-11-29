# Lucy Spa — quy chuẩn motion và animation toàn website

<!-- contract-banner -->

> **Đính chính 21/10/2026 (Chủ tiệm; hợp đồng: DESIGN.md 18.4 và 18.5.4).** Màu: nền trang **#F5F5F7**, mọi bề mặt (thẻ, form, menu, dropdown, hộp thoại, ngăn kéo, popup, header) **#FFFFFF**, burgundy **#782B37**; thay thế #FAF7F3 và #FFFFF0 ở bất kỳ chỗ nào còn ghi. Chữ: **Newsreader** cho tiêu đề (trang, mục, thẻ, hộp thoại), **Noto Serif** cho mọi chữ còn lại (giao diện khách ngay bây giờ; POS và admin chuyển ở giai đoạn riêng, chưa làm). Header: thanh trắng dính duy nhất, chữ LUCY SPA chính giữa, Dịch vụ + Mỹ phẩm bên trái, EN | VI + Đặt lịch + tài khoản + giỏ bên phải; phía trên là **dải thông báo** màu burgundy chữ trắng do Chủ tiệm quản lý trong admin Website (tab "Dải thông báo"), không dính, ẩn hoàn toàn khi tắt hoặc không có thông báo hợp lệ. Mục 3 (Header): header là phần dính duy nhất, cao cố định; dải thông báo phía trên cuộn đi cùng trang, chỉ nội dung dải đổi (fade nhẹ, tạm dừng khi rê chuột/focus/tab ẩn, tĩnh khi giảm chuyển động).

> **Cập nhật 22/10/2026 (Chủ tiệm duyệt phương án v2; hợp đồng: DESIGN.md 18.0).** Phương án v2 (Inter là font duy nhất, nền #F5F5F7, bề mặt #FFFFFF, burgundy #782B37, nút và chip dạng viên thuốc, header chỉ có chữ LUCY SPA căn giữa, hai thẻ hero bằng nhau đổi ảnh bằng chip, không tự chạy) là **chuẩn thị giác hiện hành của giao diện khách hàng**. Trong tài liệu này, mọi điều khoản về font serif (Newsreader, Noto Serif), nút bo 4/8 px, bán kính 12, màu ink/muted/viền ấm, hai carousel hero tự chạy và "ảnh mẫu là thiết kế đích" **bị v2 thay thế ở phần v2 thể hiện**; ảnh mẫu chỉ còn là tham chiếu **nội dung và chức năng** cho phần v2 chưa thay thế. Dữ liệu minh họa của v2 không phải dữ liệu thật. **UI UX Pro Max là skill thiết kế chính của toàn hệ thống** (các skill còn lại hỗ trợ). Bản v2 đã duyệt và nguồn: `docs/redesign/proposal-inter/v2/`.

> **Mở rộng 21/10/2026 (Chủ tiệm; DESIGN.md 18.5.5).** Tương tác và chuyển động là định hướng TOÀN HỆ THỐNG: khu khách hàng làm ngay trong phạm vi đang giao (component dùng chung, không chờ duyệt từng hiệu ứng nhỏ; giới hạn và quy trình ở 18.5.5); POS và quản trị áp dụng ở giai đoạn riêng của chúng, ưu tiên tốc độ và độ rõ thao tác, hiệu ứng ngắn, không áp dụng máy móc hiệu ứng marketing, không dùng chuyển động làm bằng chứng thao tác đã thành công.

> **Cập nhật 26/10/2026 (Chủ tiệm; hệ chuyển động của giao diện khách, Step 1 đến 5; hợp đồng: DESIGN.md 18.5.1 "Motion system"; bản đồ và bằng chứng: `docs/REDESIGN_MOTION_SYSTEM_REPORT.md`).** Trong phạm vi đó mục 1 ("GSAP không phải yêu cầu và không tự thêm vào") bị thay thế: GSAP được dùng, chỉ qua wrapper `useMotion` (kèm `createPresence`, `warmMotion`), cho chuyển động cần đảo chiều hoặc phối hợp (menu, ô chọn, tấm dưới, hộp thoại, nhóm thẻ vào vùng nhìn, bước đặt lịch); CSS vẫn dùng cho trạng thái hover/focus và cho phần mở đầu trang. Quy tắc "không stagger" của tài khoản/bảng/chính sách giữ nguyên; stagger 40 ms (tối đa 4 bước) chỉ cho nhóm thẻ và các khối mở đầu trang. Phần mở đầu trang **chỉ dịch lên 8 px, không fade** (fade làm chậm LCP đúng bằng thời gian của nó). Dòng carousel của mục 2 (700 ms, 6/7 giây, chấm và Pause/Play) đã bị thay bằng 800 ms, nhịp 5 giây và không có chấm/nút ở đợt 26/10 (DESIGN.md 18.5.1 "Ninth order"). Mục 5 (popup) và mục 3 (dropdown): mở 180 ms, đóng ngắn hơn, đảo chiều tiếp từ trạng thái hiện tại. POS và admin không đổi.

Đây là yêu cầu bàn giao được bổ sung theo chỉ đạo chủ tiệm. Áp dụng cùng CLAUDE_TASK.md, DESIGN_BRIEF.md và IMPLEMENTATION_NOTES.md trên toàn bộ 44 trang/trạng thái, cả desktop/mobile. PNG là ảnh tĩnh; tài liệu này mô tả hành vi chuyển động, không chứng minh đã triển khai.

## 1. Nguyên tắc và công cụ

Phong cách boutique spa: mềm, nhẹ, có khoảng nghỉ. Marketing có chuyển động tinh tế; form, tài khoản, lịch hẹn, hóa đơn và checkout ưu tiên thao tác nhanh. Không mặc định gắn animation xuất hiện vào mọi dòng dữ liệu.

Dùng CSS cho hover, màu, focus và trạng thái đơn giản. Dùng Motion cho React hoặc wrapper motion hiện có để thực hiện chuyển nội dung, menu, dialog và các hiệu ứng cần phối hợp. Kiểm tra dependency/version và skill trước khi chọn API. Nếu hệ thống đã có giải pháp đáp ứng, tái dùng; không nạp hai engine cho cùng control. GSAP không phải yêu cầu và không tự thêm vào. Không đổi router/framework để phục vụ hiệu ứng.

Tạo token/preset dùng chung, không viết duration/easing ngẫu nhiên theo từng trang. Easing giảm tốc êm, không bounce/elastic. Ưu tiên opacity/transform; accordion thay chiều cao phải giới hạn vùng và kiểm tra layout. Không animate blur nặng, chiều cao toàn trang hoặc làm nội dung nhảy.

## 2. Nội dung và hình ảnh

| Thành phần                    | Quy định                                                                                                                                                                     |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tiêu đề, giới thiệu marketing | Opacity0→1, y8–12px→0, 350–450ms. Chạy một lần khi vào viewport, không lặp mỗi lần cuộn qua. Chữ là text thật, không tách bay từng ký tự.                                    |
| Nhóm thẻ marketing            | Hiện nhẹ300–400ms, stagger40–60ms, tổng trễ tối đa200ms. Chỉ nhóm nhỏ đang thấy, không chạy lần lượt toàn catalog dài.                                                       |
| Hai carousel trang chủ        | Crossfade opacity700ms. Dịch vụ6giây/slide, mỹ phẩm7giây/slide, lần đầu mỹ phẩm trễ thêm3giây. Hoạt động độc lập. Heading/CTA cố định; ảnh, caption và liên kết đổi đồng bộ. |
| Ảnh thẻ hover desktop         | Scale1→1.02 trong250–350ms bên trong khung cố định. Không phóng cả card, không ảnh hưởng hit area. Mobile không phụ thuộc hover.                                             |
| Gallery sản phẩm              | Thumbnail đổi ảnh chính bằng fade150–200ms; kích thước khung giữ ổn định. Xem lớn bằng dialog khi chức năng được hỗ trợ; không tự tạo gallery từ ảnh AI sai SKU.             |
| Kết quả filter/tab            | Active indicator/màu150–200ms, dữ liệu mới fade120–180ms. Kết quả đổi ngay theo state, không giữ nhóm cũ để chờ animation. Số lượng, empty/loading/error phải đồng bộ.       |
| Accordion                     | Mở/đóng200–250ms; icon xoay nhẹ cùng thời điểm. Field và lỗi bên trong vẫn đọc/điều hướng được.                                                                              |
| Booking/form                  | Chuyển nội dung bước150–200ms, dịch tối đa6px nếu cần. Giữ dữ liệu, cập nhật focus/heading; không chuyển bước trước validation/API thật.                                     |
| Tài khoản/bảng/chính sách     | Thao tác150–180ms khi cần, nội dung ban đầu hiển thị trực tiếp. Không stagger từng hóa đơn, dòng điểm, đoạn chính sách.                                                      |
| Nút/link                      | Màu150–180ms; mũi tên dịch tối đa3px. Focus rõ, thao tác được ngay, không đợi hiệu ứng kết thúc.                                                                             |

Không parallax mạnh, scroll hijacking, cursor tùy biến, chữ marquee, ảnh xoay3D, ảnh zoom liên tục hoặc chuyển route bằng màn hình che toàn trang. Không thêm loader trang trí trước nội dung.

Carousel: mỗi vùng có trước/sau, dots và Pause/Play, nhãn VI/EN. Dừng khi hover/focus/touch; sau thao tác next/dot giữ dừng tới khi Play. Manual pause không bị hover-out ghi đè. Tab ẩn hoặc vùng ra ngoài viewport thì ngừng timer; trở lại không reset slide hoặc chạy bù hàng loạt. Không tự đổi focus, không đọc liên tục live region. Slide ẩn không nhận click/focus. Một ảnh không autoplay, không ảnh thì fallback nội dung gọn.

## 3. Header

- Sticky ổn định: logo, navigation và các công cụ vẫn dễ tìm khi cuộn. Không tự ẩn/hiện theo mỗi lần đổi chiều cuộn.
- Đầu trang nền kem đủ đọc; khi rời đầu trang thêm viền hoặc shadow rất nhẹ, transition180–220ms. Không đổi chiều cao làm nội dung nhảy. **Thay bằng lệnh Chủ tiệm 29/10/2026 (DESIGN.md 18.5.1 "Eleventh order"):** header ở đầu trang là nền phẳng `#F5F5F7` (hòa với trang); khi nội dung cuộn dưới header đang dính thì chuyển sang kính trắng `#FFFFFF` bán trong suốt có blur, viền mảnh và chiều sâu rất nhẹ; chuyển bằng GSAP qua `runMotion` (chỉ opacity của hai lớp bề mặt), `--ls-dur-header-surface` = 300 ms (khoảng 250–350 ms của Chủ tiệm; 300 là đề xuất, chưa phải số đã duyệt), đảo chiều liên tục từ giá trị hiện tại; reduced motion / công tắc hiệu ứng: không tween, trạng thái vẫn đúng; sau đổi trang, Back/Forward, tải lại thì áp dụng ngay không tween.
- **Thay "Không đổi chiều cao" bằng lệnh Chủ tiệm 30/10/2026 (tin nhắn thứ ba trong ngày; DESIGN.md 18.5.1 "Third pasted message of the day"):** header **to hơn ở đầu trang và thu nhỏ khi trang cuộn dưới nó** (80 → 64 px từ 768 px, 64 → 52 px dưới đó; chữ LUCY 38/34/29 → 34/30/26 px). **Đây là một lệch khỏi "GSAP qua wrapper", nói rõ:** wrapper chỉ cho tween `transform`/`opacity` (DESIGN.md 11.1) nên không đổi được chiều cao; việc đổi cỡ là **một CSS transition** của `height`, `margin-block-end` và `font-size` của wordmark trên token `--ls-dur-header-surface` (300 ms, về 0 khi reduced motion / công tắc hiệu ứng), `margin-block-end` trả lại đúng phần chiều cao nhường đi nên **tài liệu, nội dung và `scrollTop` không đổi**; lớp kính vẫn là GSAP. Trạng thái là `data-scrolled` có độ trễ 3 px (cuộn từng pixel qua ngưỡng chỉ đổi một lần mỗi chiều); không transition khi chưa có `data-surface='js'` (tải lại, Back, Forward, đổi trang vẽ đúng cỡ từ khung đầu); cuộn trong 1,5 s đầu sau khi tải thì đổi ngay không tween (nói rõ). Menu tài khoản bám mép dưới header (khe 0) ở cả hai cỡ và **trong lúc header đổi cỡ** (popover tiếp tục bám neo đến khi đứng yên 24 khung).
- Link active có màu/gạch chân burgundy; indicator chuyển150–200ms, không thay vị trí menu.
- Logo đứng yên; chuông và badge số đứng yên, cập nhật giá trị không rung liên tục.
- Dropdown tài khoản/thông báo: fade và y4–6px trong180ms. Mở bằng click/bàn phím; focus/aria phù hợp loại control.
- Mobile: menu mở220–260ms, nút đóng44px dễ thấy. Điều khiển focus và scroll nền theo loại panel. Chạm link đóng menu; Escape đóng và trả focus.
- Giữ safe area, không che anchor heading hoặc CTA. Không đổi header công khai tối giản của ticket chỉ để đồng nhất trang marketing.

## 4. Thông báo

| Loại                    | Hành vi                                                                                                                                                                             |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Toast thao tác thường   | Fade+y6–8px, vào180–220ms, ra120–150ms. Có nút đóng44px. Không cướp focus; dùng live region phù hợp mức độ.                                                                         |
| Lưu thành công/thêm giỏ | Chỉ báo sau kết quả thật; tự ẩn sau5giây nếu không có hành động bắt buộc. Tạm dừng timeout khi hover/focus và khi tab ẩn; người dùng vẫn kiểm tra được trạng thái tại nơi thao tác. |
| Lỗi hoặc cần hành động  | Giữ tới khi đóng/xử lý; lỗi nhập đặt cạnh field, không chỉ dựa toast. Không rung cả form.                                                                                           |
| Trạng thái thanh toán   | Chỉ báo thành công khi backend/provider xác nhận. Trang đơn giữ thông tin bền vững; không biến toast thành bằng chứng giao dịch.                                                    |
| Dropdown chuông         | Fade180ms, dịch tối đa6px; có vùng cuộn, trạng thái đọc/chưa đọc và mở trang đầy đủ.                                                                                                |
| Danh sách chưa đọc      | Chấm burgundy tĩnh, nền nhẹ; khi đọc nền đổi150ms. Không pulse hàng loạt.                                                                                                           |

Tối đa3toast nhìn thấy, gộp thông báo trùng hợp lý. Desktop góc phải; mobile dưới header hoặc vị trí không che nút điều hướng/CTA/bàn phím. Không tự phát âm thanh. Trạng thái thành công/lỗi có icon và text, không chỉ dựa màu.

## 5. Popup thao tác

Desktop: nền overlay đen mờ khoảng30%, không blur nặng; hộp trắng ấm, viền mảnh, radius theo token đã chốt, CTA burgundy.

- Xem nhanh: fade+y8px vào220ms; đóng140ms.
- Sửa hồ sơ/đổi email: fade180–220ms; field và bố cục ổn định khi nhập.
- Xác nhận hủy/xóa: fade150–180ms, không bounce; Quay lại rõ và không dùng animation giảm cảm giác nghiêm trọng.
- Mobile: popup ngắn có thể dùng bottom sheet240ms. Form dài dùng dialog toàn màn hình hoặc màn hình tương ứng đã có; không tự đổi route/nghiệp vụ.
- Có accessible name, Escape, focus trap khi modal, trả focus về trigger, khóa cuộn nền và nút đóng dễ thấy.
- Form có thay đổi chưa lưu không đóng do chạm ngoài; xác nhận nguy hiểm không đóng do chạm ngoài. Escape đi qua cùng logic bảo vệ dữ liệu, không bypass cảnh báo.
- Không popup chồng popup. Lỗi của form hiển thị trong cùng form. Dialog dài có vùng cuộn và padding bàn phím/safe area.
- Không tự thêm xem nhanh hoặc tác vụ chưa có chỉ để chạy animation; khi chưa có backend, ghi là đề xuất chưa triển khai.

## 6. Popup khuyến mãi và sự kiện

Thiết kế như thiệp mời boutique: nền kem/burgundy, ảnh đúng dịch vụ/sản phẩm, chữ và CTA dựng bằng code. Một ưu đãi chính, ngày bắt đầu/kết thúc và điều kiện rõ. Desktop rộng640–720px nếu đủ không gian; mobile ảnh ngang phía trên, chữ dưới, vừa viewport, nội dung cuộn được, nút đóng luôn thấy.

Motion: overlay fade, thiệp opacity+y8px trong280ms; đóng140ms. Không confetti, chuông, nhấp nháy hoặc countdown giả.

Điều kiện hiển thị:

- Chỉ trên trang khám phá phù hợp: trang chủ, danh mục hoặc chi tiết. Tuyệt đối không mở trên auth, tài khoản, booking, cart, checkout, thanh toán, ticket, lỗi; không chen khi có modal khác hoặc người dùng đang nhập.
- Có campaign đang hiệu lực và dữ liệu/asset thật đã duyệt; thiếu hoặc hết hạn thì không hiện. Không hardcode ưu đãi/giảm giá AI.
- Chờ ít nhất12giây VÀ khách đã cuộn tối thiểu25% trang; không tự kéo focus khi người dùng đang thao tác. Nếu không có thời điểm an toàn thì bỏ lượt hiển thị tự động.
- Mỗi phiên hiển thị tự động tối đa một chương trình/một lần; đóng rồi không tự bật lại trong phiên.
- Có Không hiện lại hôm nay: lưu theo campaign ID/phiên bản và ngày địa phương; không dùng dữ liệu cá nhân, không gắn analytics mới chỉ cho popup.
- Campaign vẫn truy cập lại qua banner/link riêng phù hợp; không cần đợi popup.
- CTA tới đúng chương trình/dịch vụ/sản phẩm, đóng được, không giả giữ chỗ hoặc xác nhận mua.

Đây là đặc tả UI/hành vi cho tính năng campaign nếu hệ thống hỗ trợ. Nếu thiếu campaign model/banner/admin hoặc dữ liệu cần thiết, báo rõ phần thiếu; không tự thêm endpoint/schema/hệ thống quản lý marketing. Motion và thời điểm hiển thị không phải quyền đổi chính sách ưu đãi.

## 7. Giảm chuyển động và hiệu năng

Tôn trọng prefers-reduced-motion trên mọi trang: tắt autoplay, dịch chuyển, scale và stagger; nội dung hiện trực tiếp hoặc fade ngắn≤100ms khi thật sự cần. Nếu hệ thống có công tắc tắt hiệu ứng thì tôn trọng cả nó. Sửa thiết lập trong phiên phải được áp dụng, không chỉ đọc một lần khi tải.

Nội dung vẫn đọc được khi script lỗi hoặc motion không khởi tạo; không để opacity0 vô thời hạn. Không trì hoãn hiển thị ảnh/heading chính vì reveal. Không animate giao dịch, dữ liệu nhạy cảm hoặc thao tác hàng loạt gây mất dấu trạng thái.

## 8. Kiểm tra bắt buộc trên từng trang

SMOOTHNESS_QA.md quy định bắt buộc tính liền mạch khi chuyển trang/tác vụ và tải dữ liệu. Không fade toàn trang xuống trắng hoặc chờ exit trước nội dung mới; không chạy animation như lớp che lỗi. Mượt gồm layout, font, ảnh, state, scroll/focus và phản hồi thao tác, không chỉ easing. Tái dùng shell/header/footer và kiểm tra cold/warm navigation, mạng chậm, Back/Forward, popup và bàn phím mobile.

Dùng skill ở từng giai đoạn theo SKILL_COVERAGE.md. Với mỗi mã trang: kiểm tra motion áp dụng và không áp dụng, desktop/mobile, reduced-motion, bàn phím/focus, overlay/scroll, layout shift và cleanup timer khi rời trang. Header/shared dialog tái dùng vẫn cần kiểm tra tích hợp trên route đó.

PNG và screenshot chỉ xác nhận hình tĩnh. Bằng chứng motion cần kiểm tra tương tác thực, có thể dùng video/traces nếu công cụ hỗ trợ. Nếu môi trường không chạy được, ghi Chưa kiểm, không đánh dấu hoàn thành. Không thêm hiệu ứng chỉ để lấp ô checklist.

## Nguồn kỹ thuật để đối chiếu khi triển khai

- https://www.w3.org/WAI/tutorials/carousels/animations/
- https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/
- https://motion.dev/docs/react-motion-config

Thông số trong tài liệu là lựa chọn thiết kế cho Lucy Spa; tra API theo phiên bản dependency thực tế. Không xem các con số này là yêu cầu mặc định của thư viện.

**Twelfth order (Owner, 2026-10-29): the phone's menu panel.** Below 1024 px the hamburger opens a panel from the left edge through the one GSAP presence (`menuPresence`): the scrim fades and the panel slides from `-offsetWidth` over `--ls-dur-slow`, leaving in 0.7 of that; a press in the middle of either goes on from where it stands; reduced motion and the effects switch show and hide it at once. Nothing else moves: the bottom tab bar and its transition names are gone.

**Thirteenth order (Owner, 2026-10-30): the sign-in / register card.** One paused GSAP timeline through the wrapper (`auth-switch-motion.ts`, `--ls-dur-auth-switch` 720 ms, `power3.inOut`; a proposal): progress 0 is sign-in, 1 is registration; `play()` and `reverse()` continue from the playhead, so a press, Back or Forward in the middle reverses the motion from where it is. Transform and opacity only (the panel's `xPercent`; two curved backgrounds that change places by opacity; the forms' `x` 28 px to the left and opacity; the panel words fade, change at 40 % and fade in; the words change in either direction). Reduced motion, data saver and the effects switch show the other mode at once. The context is persistent (`persist: true`): the router's `ls:route` does not revert it. The card's height follows its form by a Web Animation outside the timeline.

**Thirteenth order, fourth message (Owner, 2026-10-30): the card's height.** The card's height and the lists under the phone's sign-in card follow the mode by Web Animations (not GSAP, which moves transform and opacity only) of the same length and curve; a press in the middle takes the time the timeline has left (`remaining(target)`) and leaves with a soft out curve, starts from the height read before the running animation is cancelled, and the panel is out of the flow so its lower edge is the card's. The duration token is read as a CSS time (`.72s`), never with `parseFloat`.

**Thirteenth order, fifth message (Owner, 2026-10-30): the referrer section.** "Có người giới thiệu?" opens and closes by its height (a Web Animation of `--ls-dur-state`, outside the GSAP timeline, which moves transform and opacity only): opening animates 0 to its own height and opacity, closing animates back and then hides the panel; the chevron turns by the same token; nothing animates under reduced motion or with the effects switch off. In the normal switch the card keeps one height, so only the panel moves.

- **Cập nhật 30/10/2026 (lệnh thứ tư trong ngày; DESIGN.md 18.5.1 "Fourth pasted message of the day"):** chuyển chế độ đăng nhập / đăng ký vẫn là **một timeline GSAP đảo chiều được** qua wrapper (panel trượt, hai form đổi chỗ), nhưng nút kích hoạt là **link chữ dưới nút gửi của form** (không còn nút trong panel); dòng link thuộc form của nó nên đi cùng form (mờ và trượt cùng), chỉ chữ panel đổi ở giữa chuyển động; khi thẻ đứng yên, focus về link của form mới. **Quên mật khẩu, nhập mã, đặt mật khẩu mới không có chuyển động panel**: bước mới nổi 8 px bằng keyframe mở trang (không mờ, không có khi giảm chuyển động) và tiêu đề của bước nhận focus. Quầng màu (box-shadow) và viền ô đổi theo trạng thái trên `--ls-dur-state` (280 ms), không phải chuyển động bố cục.

## Sixth pasted message (2026-10-30): accordion and the home's account section

Accordion row: state colour and edge over `--ls-dur-state` (280 ms, `--ls-ease-state`), the panel grows by `grid-template-rows` over `--ls-dur-base` (unchanged), the plus turns into a cross by `transform` (unchanged); nothing new moves, reduced motion keeps the colour answer only. The card's height animation on sign-in no longer drives a second block (the benefits list is gone), so nothing under the card runs with it.

## Seventh pasted message (2026-10-30): accordion frame and the auth page

The accordion item's border and fill answer over `--ls-dur-state` (280 ms); the plus loses its upright stroke by `transform: scaleY` and `opacity` over the same timing (reversible; none under reduced motion); the answer's height animation is unchanged and clips only in `.ls-accordion-fit`. On a phone the auth card's top follows its height during the mode switch (the card is centred down); the move is smooth, under reduced motion the switch is unchanged.

## Eighth pasted message (2026-10-31): the auth card without the site chrome

LUCY is part of the panel, so it rides the panel's `xPercent` (transform only) and is outside the words' opacity tween (`.ls-sw-copy`); the words of both modes share one cell, so nothing steps when they change at the middle of the motion; the panel paints above the forms by `z-index`. The header, announcement and footer are not drawn on the auth routes and mount again when the card is left; the header's own surface fade (300 ms) is the same as when it persisted. A page scrolled down is returned to its top when the code step replaces the registration.

- 2026-11-02: the home's and the services page's "Đặt lịch" button rises with the words above it (the opening rise, `--ls-enter-index`, once, no fade; none under reduced motion); the header no longer has a booking button, so nothing there moves for it; the stand-alone booking page keeps the step slide, the sheet and the picker's FLIP as before and still opens no popup (the rule above).
