# Bảng duyệt câu chữ trang Dịch vụ (mô tả thẻ và câu của nhóm)

Tạo bởi `scripts/services-copy-table.mjs` từ catalog và hồ sơ cửa hàng của **scratch** (số liệu production chưa đối chiếu). Bố cục các vị trí này đã chốt theo demo; **câu chữ thì chưa**: mỗi dòng "Bản nháp" dưới đây còn **chờ duyệt**.

- Chỗ nào Chủ tiệm đã viết (mô tả dịch vụ trong trang quản trị; câu thẻ nhóm ở trang chủ) thì dùng đúng lời đó; bản nháp không hiện.
- Bản nháp chỉ hiện ở bản xem local (cờ `LUCY_SERVICES_FAQ_PREVIEW=1`, cùng cờ với các câu hỏi chưa có nguồn). Production không hiện bản nháp, không ghi vào catalog hay hồ sơ cửa hàng. Khi duyệt, Chủ tiệm nhập câu vào trang quản trị (hoặc nói câu cần đổi); không có gì tự ghi.
- Bản nháp chỉ gọi tên dịch vụ hoặc nhóm. Không có quy trình, sản phẩm, hiệu quả, cam kết hay giá nào mà nguồn không nói. Câu "Gội bằng cặp dầu gội và dầu xả cao cấp." là lời của Chủ tiệm (README bộ ảnh).
- Các câu trong demo (ví dụ "Làm sạch bụi bẩn, bã nhờn…") là minh họa thiết kế, không được dùng làm nội dung.

## Nhóm

| Nhóm            | Mã                | Vị trí                       | Lời hiện có của Chủ tiệm | Bản nháp                                                                                          | Trạng thái                                                 |
| --------------- | ----------------- | ---------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Gội đầu         | `GOI_DAU`         | Dòng trên ô nhóm ở "Tất cả"  | —                        | Các gói gội đầu tại Lucy Spa.                                                                     | **ĐỀ XUẤT, chờ Chủ tiệm duyệt.** Chỉ hiện ở bản xem local. |
| Gội đầu         | `GOI_DAU`         | Câu dưới tên nhóm ở "Tất cả" | —                        | Chọn gói gội đầu theo thời gian và nhu cầu của bạn.                                               | **ĐỀ XUẤT, chờ Chủ tiệm duyệt.** Chỉ hiện ở bản xem local. |
| Gội đầu         | `GOI_DAU`         | Câu cạnh ảnh đầu trang nhóm  | —                        | Các gói gội đầu tại Lucy Spa. Xem thời gian dự kiến và giá của từng gói rồi chọn gói phù hợp.     | **ĐỀ XUẤT, chờ Chủ tiệm duyệt.** Chỉ hiện ở bản xem local. |
| Chăm sóc da mặt | `CHAM_SOC_DA_MAT` | Dòng trên ô nhóm ở "Tất cả"  | —                        | Các dịch vụ chăm sóc da mặt.                                                                      | **ĐỀ XUẤT, chờ Chủ tiệm duyệt.** Chỉ hiện ở bản xem local. |
| Chăm sóc da mặt | `CHAM_SOC_DA_MAT` | Câu dưới tên nhóm ở "Tất cả" | —                        | Chọn dịch vụ chăm sóc da mặt theo thời gian và nhu cầu của bạn.                                   | **ĐỀ XUẤT, chờ Chủ tiệm duyệt.** Chỉ hiện ở bản xem local. |
| Chăm sóc da mặt | `CHAM_SOC_DA_MAT` | Câu cạnh ảnh đầu trang nhóm  | —                        | Các dịch vụ chăm sóc da mặt tại Lucy Spa. Xem thời gian dự kiến và giá của từng dịch vụ rồi chọn. | **ĐỀ XUẤT, chờ Chủ tiệm duyệt.** Chỉ hiện ở bản xem local. |
| Nail            | `NAIL`            | Dòng trên ô nhóm ở "Tất cả"  | —                        | Các dịch vụ làm móng.                                                                             | **ĐỀ XUẤT, chờ Chủ tiệm duyệt.** Chỉ hiện ở bản xem local. |
| Nail            | `NAIL`            | Câu dưới tên nhóm ở "Tất cả" | —                        | Chọn dịch vụ làm móng theo mẫu và nhu cầu của bạn.                                                | **ĐỀ XUẤT, chờ Chủ tiệm duyệt.** Chỉ hiện ở bản xem local. |
| Nail            | `NAIL`            | Câu cạnh ảnh đầu trang nhóm  | —                        | Các dịch vụ làm móng tại Lucy Spa. Xem thời gian dự kiến và giá của từng dịch vụ rồi chọn.        | **ĐỀ XUẤT, chờ Chủ tiệm duyệt.** Chỉ hiện ở bản xem local. |
| Massage         | `MASSAGE`         | Dòng trên ô nhóm ở "Tất cả"  | —                        | Các dịch vụ massage.                                                                              | **ĐỀ XUẤT, chờ Chủ tiệm duyệt.** Chỉ hiện ở bản xem local. |
| Massage         | `MASSAGE`         | Câu dưới tên nhóm ở "Tất cả" | —                        | Chọn dịch vụ massage theo thời gian và nhu cầu của bạn.                                           | **ĐỀ XUẤT, chờ Chủ tiệm duyệt.** Chỉ hiện ở bản xem local. |
| Massage         | `MASSAGE`         | Câu cạnh ảnh đầu trang nhóm  | —                        | Các dịch vụ massage tại Lucy Spa. Xem thời gian dự kiến và giá của từng dịch vụ rồi chọn.         | **ĐỀ XUẤT, chờ Chủ tiệm duyệt.** Chỉ hiện ở bản xem local. |

## Mô tả thẻ (theo mã dịch vụ)

| Nhóm            | Mã                             | Dịch vụ                          | Mô tả hiện có của Chủ tiệm | Bản nháp                                | Trạng thái                                                 |
| --------------- | ------------------------------ | -------------------------------- | -------------------------- | --------------------------------------- | ---------------------------------------------------------- |
| Gội đầu         | `GOI_THUONG`                   | Gội thường                       | —                          | Gói gội đầu cơ bản.                     | **ĐỀ XUẤT, chờ Chủ tiệm duyệt.** Chỉ hiện ở bản xem local. |
| Gội đầu         | `GOI_CAO_CAP`                  | Gội cặp (dầu cao cấp)            | —                          | Gội bằng cặp dầu gội và dầu xả cao cấp. | **ĐỀ XUẤT, chờ Chủ tiệm duyệt.** Chỉ hiện ở bản xem local. |
| Gội đầu         | `GOI_DUONG_SINH`               | Gội dưỡng sinh                   | —                          | Gói gội đầu dưỡng sinh.                 | **ĐỀ XUẤT, chờ Chủ tiệm duyệt.** Chỉ hiện ở bản xem local. |
| Chăm sóc da mặt | `RUA_MAT_SACH_SAU`             | Rửa mặt sạch sâu                 | —                          | Rửa mặt sạch sâu cho da mặt.            | **ĐỀ XUẤT, chờ Chủ tiệm duyệt.** Chỉ hiện ở bản xem local. |
| Chăm sóc da mặt | `TAY_TE_BAO_CHET`              | Tẩy tế bào chết                  | —                          | Tẩy tế bào chết cho da mặt.             | **ĐỀ XUẤT, chờ Chủ tiệm duyệt.** Chỉ hiện ở bản xem local. |
| Chăm sóc da mặt | `MAT_NA_DUONG_CHAT`            | Mặt nạ dưỡng chất                | —                          | Đắp mặt nạ dưỡng chất cho da mặt.       | **ĐỀ XUẤT, chờ Chủ tiệm duyệt.** Chỉ hiện ở bản xem local. |
| Chăm sóc da mặt | `MASSAGE_MAT_THU_GIAN`         | Massage mặt thư giãn             | —                          | Massage thư giãn cho vùng mặt.          | **ĐỀ XUẤT, chờ Chủ tiệm duyệt.** Chỉ hiện ở bản xem local. |
| Chăm sóc da mặt | `CHAM_DA_CO_BAN`               | Chăm da cơ bản (full)            | —                          | Gói chăm sóc da cơ bản.                 | **ĐỀ XUẤT, chờ Chủ tiệm duyệt.** Chỉ hiện ở bản xem local. |
| Chăm sóc da mặt | `LAY_NHAN_MUN`                 | Lấy nhân mụn                     | —                          | Dịch vụ lấy nhân mụn.                   | **ĐỀ XUẤT, chờ Chủ tiệm duyệt.** Chỉ hiện ở bản xem local. |
| Nail            | `DINH_DA_CHARM`                | Đính đá/charm                    | —                          | Đính đá hoặc charm lên móng.            | **ĐỀ XUẤT, chờ Chủ tiệm duyệt.** Chỉ hiện ở bản xem local. |
| Nail            | `LOANG_XA_CU`                  | Loang/xà cừ                      | —                          | Hiệu ứng loang hoặc xà cừ trên móng.    | **ĐỀ XUẤT, chờ Chủ tiệm duyệt.** Chỉ hiện ở bản xem local. |
| Nail            | `STICKER_NAIL`                 | Sticker                          | —                          | Dán sticker trang trí lên móng.         | **ĐỀ XUẤT, chờ Chủ tiệm duyệt.** Chỉ hiện ở bản xem local. |
| Nail            | `TRANG_GUONG_OMBRE_MAT_MEO`    | Tráng gương / ombre / mắt mèo    | —                          | Tráng gương, ombre hoặc mắt mèo.        | **ĐỀ XUẤT, chờ Chủ tiệm duyệt.** Chỉ hiện ở bản xem local. |
| Nail            | `FRENCH_DAU_MONG`              | French đầu móng                  | —                          | Kiểu French ở đầu móng.                 | **ĐỀ XUẤT, chờ Chủ tiệm duyệt.** Chỉ hiện ở bản xem local. |
| Nail            | `PHA_GEL`                      | Phá gel                          | —                          | Tháo lớp gel khỏi móng.                 | **ĐỀ XUẤT, chờ Chủ tiệm duyệt.** Chỉ hiện ở bản xem local. |
| Nail            | `CAT_DA_SUA_FORM_MONG`         | Cắt da / sửa form móng           | —                          | Cắt da và sửa form móng.                | **ĐỀ XUẤT, chờ Chủ tiệm duyệt.** Chỉ hiện ở bản xem local. |
| Nail            | `PHA_MONG_UP`                  | Phá móng úp                      | —                          | Tháo móng úp.                           | **ĐỀ XUẤT, chờ Chủ tiệm duyệt.** Chỉ hiện ở bản xem local. |
| Nail            | `CUNG_MONG_TAO_CAU`            | Cứng móng tạo cầu                | —                          | Làm cứng móng và tạo cầu móng.          | **ĐỀ XUẤT, chờ Chủ tiệm duyệt.** Chỉ hiện ở bản xem local. |
| Nail            | `COMBO_CAT_DA_SON_GEL`         | Cắt da + sơn gel/thạch           | —                          | Gói cắt da và sơn gel.                  | **ĐỀ XUẤT, chờ Chủ tiệm duyệt.** Chỉ hiện ở bản xem local. |
| Nail            | `COMBO_CAT_DA_UP_MONG_SON_GEL` | Cắt da + úp móng + sơn gel/thạch | —                          | Gói cắt da, úp móng và sơn gel.         | **ĐỀ XUẤT, chờ Chủ tiệm duyệt.** Chỉ hiện ở bản xem local. |
| Massage         | `MASSAGE_CHAN_30`              | Massage chân 30 phút             | —                          | Massage chân trong 30 phút.             | **ĐỀ XUẤT, chờ Chủ tiệm duyệt.** Chỉ hiện ở bản xem local. |
| Massage         | `MASSAGE_CHAN_60`              | Massage chân 60 phút             | —                          | Massage chân trong 60 phút.             | **ĐỀ XUẤT, chờ Chủ tiệm duyệt.** Chỉ hiện ở bản xem local. |
| Massage         | `MASSAGE_CO_VAI_GAY`           | Massage cổ vai gáy               | —                          | Massage vùng cổ, vai và gáy.            | **ĐỀ XUẤT, chờ Chủ tiệm duyệt.** Chỉ hiện ở bản xem local. |

## Chưa có

- **Gội dưỡng sinh rút gọn:** chưa có dòng trong catalog, nên chưa có thẻ và chưa có câu (xem `docs/SERVICES_RUT_GON_PROPOSAL.md`).
- Dòng giới thiệu và câu tiêu đề phần câu hỏi của demo ("Những điều bạn có thể quan tâm.") là bản nháp trong mã (`apps/web/src/components/public/services-faq.tsx`), chỉ hiện ở bản xem local; chờ Chủ tiệm duyệt như các câu trên.
