# Bộ test case lỗi — Dấu Chân (QA ngày 2026-11-28)

Nguồn: đợt kiểm thử hộp đen bằng agent `qa-tester` (chỉ dùng trình duyệt, không đọc code) trên bản build production `http://localhost:4173`.

## Hướng dẫn cho agent sửa lỗi

- Đọc `CLAUDE.md` và `AGENTS.md` trước khi sửa.
- Mỗi case dưới đây là một test: **sửa xong phải chạy lại đúng các bước và đạt "Tiêu chí đạt"**. Các đoạn JS kiểm tra chạy được trong console trình duyệt (hoặc `javascript_tool` của trình duyệt tích hợp).
- Xem trước: `preview_start { name: "dev" }` (cổng 5173) khi sửa; kiểm tra cuối bằng `npm run build` rồi `preview_start { name: "preview" }` (cổng 4173).
- Mọi chữ hoặc nhãn truy cập mới phải có cả tiếng Việt và tiếng Anh (`src/content/language.tsx`). Giữ nguyên tên thương hiệu "Dấu Chân".
- Sau khi sửa: `npm run lint`, `npm run build`, xem trang ở desktop 1440×900 và mobile 375×812.
- Không commit/push khi người dùng chưa yêu cầu.
- Cuối cùng chạy bộ hồi quy ở mục R để chắc không làm hỏng chức năng đang chạy đúng.
- Có thể nhờ agent `qa-tester` chạy lại toàn bộ để xác nhận.

Mức ưu tiên: **P1** nên sửa trước, **P2** nên sửa, **P3** lặt vặt.

---

## P1 — Lỗi chính

### BUG-01 · Back của trình duyệt không khôi phục vị trí cuộn trang chủ

- **Môi trường:** desktop 1440×900 (kiểm tra thêm mobile).
- **Bước:**
  1. Mở `/`, cuộn xuống mục album tới thẻ Hạ Long (khoảng `scrollY ≈ 1778`). Ghi lại `scrollY`.
  2. Bấm thẻ để mở trang chuyến.
  3. Bấm nút Back của trình duyệt (hoặc `history.back()`).
- **Mong đợi:** trang chủ quay về đúng vị trí ở bước 1 (sai lệch ≤ 50px).
- **Thực tế:** luôn về `scrollY = 0` (đã chờ 9 giây). `sessionStorage.tripReturnScrollY` vẫn còn giá trị `"1778"` nhưng không được dùng. Link "Tất cả chuyến đi" trên trang chuyến thì khôi phục đúng, chỉ đường Back bị hỏng.
- **Tiêu chí đạt:**
  - Sau Back, `Math.abs(window.scrollY - <giá trị bước 1>) <= 50`.
  - Chạy được 3 lần liên tiếp, với ít nhất 2 thẻ khác nhau.
  - Forward rồi Back lại vẫn đúng.
  - Không ảnh hưởng BUG-R E4: link "Tất cả chuyến đi" vẫn về album.
  - Vào thẳng `/` (gõ URL) vẫn ở đầu trang.

### BUG-02 · Lightbox: bấm nền không đóng

- **Môi trường:** desktop 1440×900 và mobile 375×812; áp dụng cho slider khoảnh khắc ở trang chủ **và** ảnh trong trang chuyến (dùng chung lightbox).
- **Bước:**
  1. Ở `/#moments`, bấm ảnh dọc Sa Pa để mở lightbox.
  2. Bấm vùng tối bên trái hoặc phải ảnh, ví dụ toạ độ (60, 450).
- **Mong đợi:** lightbox đóng, như đặc tả "bấm nền để đóng".
- **Thực tế:** không đóng. Phần tử ảnh `img.photo-viewer-image` chiếm cả 1440×900 (`object-fit: contain`), nên mọi điểm bấm đều trúng ảnh chứ không trúng nền.
- **Kiểm tra:** khi lightbox mở, chạy `document.elementFromPoint(60, 450)`. Phần tử trả về không được là ảnh.
- **Tiêu chí đạt:**
  - Bấm vùng ngoài ảnh hiển thị thì đóng lightbox, cả với ảnh dọc lẫn ảnh ngang.
  - Bấm lên chính ảnh thì **không** đóng.
  - Nút ×, Esc, ←/→ vẫn hoạt động.
  - Sau khi đóng, `body` mở khoá cuộn.
  - Đạt ở cả slider trang chủ và lưới ảnh trang chuyến.

### BUG-03 · Trang chủ bị tràn ngang trên mobile

- **Môi trường:** 375×812 (tràn 16px), 768×1024 (tràn 2px), 812×375 (tràn 2px).
- **Bước:**
  1. Mở `/` ở 375×812 (tải lại sau khi đổi kích thước), lúc bản đồ chưa nằm trong khung nhìn.
  2. Chạy `[document.documentElement.scrollWidth, innerWidth]`.
  3. Chạy `scrollTo(50, 0); scrollX`.
- **Mong đợi:** `scrollWidth <= innerWidth`, và `scrollX === 0` ở bước 3.
- **Thực tế:** `scrollWidth = 391`, `scrollX = 16`, cả trang lệch sang trái.
  - Nguyên nhân quan sát được: `figure.places-map` có `data-reveal="right"`, ở trạng thái chưa hiện có `transform: translateX(34px)`.
  - Hiệu ứng bị gỡ mỗi khi phần tử ra khỏi màn hình, nên lỗi xuất hiện gần như suốt thời gian xem.
- **Tiêu chí đạt:**
  - Ở 375, 768, 812×375 và 1440: `document.documentElement.scrollWidth <= innerWidth` ở mọi vị trí cuộn (đầu trang, giữa, `#places`, cuối trang).
  - Hiệu ứng xuất hiện vẫn chạy.
  - Kiểm tra thêm mọi phần tử `[data-reveal="right"]`, không chỉ bản đồ.

---

## P2 — Nên sửa

### BUG-04 · Tiêu đề tab trang chuyến không nhất quán

- **Bước:**
  1. Từ `/` bấm thẻ Sa Pa. Ghi lại `document.title`, được "Sa Pa — … | Dấu Chân".
  2. Tải lại trang (F5), hoặc mở thẳng `/trips/<id Sa Pa>`.
  3. Ở trang chuyến, đổi ngôn ngữ VI → EN → VI.
- **Mong đợi:** ở mọi cách vào, tab đều là tiêu đề của chuyến, đúng ngôn ngữ đang chọn.
- **Thực tế:** ở bước 2 và 3, tab chỉ còn "Dấu Chân | Album của chúng mình".
- **Tiêu chí đạt:**
  - `document.title` chứa tên chuyến trong cả 3 cách vào (điều hướng SPA, deep link, sau khi đổi ngôn ngữ), ở cả 5 chuyến.
  - Trang chủ, trang 404 và trang không tìm thấy chuyến vẫn có tiêu đề hợp lý.

### BUG-05 · Bản tiếng Anh còn sót tiếng Việt, tên thương hiệu bị dịch

- **Bước:** ở `/`, đổi sang EN.
- **Mong đợi:**
  - Tên thương hiệu "Dấu Chân" giữ nguyên.
  - Mọi chữ hiển thị và thuộc tính truy cập (`alt`, `title`, `aria-label`) đều là tiếng Anh.
- **Thực tế:**
  - `document.title` là "Footprints | Our travel album", tên thương hiệu bị dịch.
  - `alt` ảnh bìa thẻ album vẫn tiếng Việt: "Huế: 4 ngày 3 đêm ở Huế", "Sa Pa: Một ngày ở Sa Pa"…
  - `title` của marker bản đồ vẫn tiếng Việt: "Hạ Long, Quảng Ninh", "Huế, Huế"…
  - `aria-label` nút zoom bản đồ vẫn tiếng Việt: "Phóng to bản đồ" / "Thu nhỏ bản đồ".
- **Kiểm tra:** ở EN, chạy:
  ```js
  [...document.querySelectorAll('[alt],[title],[aria-label]')]
    .flatMap(e => ['alt','title','aria-label'].map(a => e.getAttribute(a)))
    .filter(v => v && /[ăâđêôơưàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]/i.test(v))
  ```
  Kết quả chỉ được chứa "Dấu Chân".
- **Tiêu chí đạt:**
  - Lệnh trên trả về mảng rỗng (trừ "Dấu Chân") ở trang chủ và cả 5 trang chuyến.
  - `document.title` ở EN vẫn chứa "Dấu Chân".
  - Ở VI, các nhãn vẫn là tiếng Việt.
  - Đổi qua lại VI và EN thì nhãn bản đồ cập nhật theo mà không cần tải lại trang.

### BUG-06 · Focus khi mở lightbox và khi phát vlog

- **Bước A:**
  1. Dùng bàn phím (Tab) tới một ảnh slider, nhấn Enter để mở lightbox.
  2. Chạy `document.activeElement`.
- **Mong đợi A:**
  - Khi lightbox mở, focus nằm trong lightbox (ví dụ ở nút ×).
  - Tab không đi ra các phần tử phía sau (giữ focus trong dialog).
  - Đóng lightbox thì focus quay về ảnh vừa mở.
- **Thực tế A:** focus vẫn nằm ở nút slide phía sau dialog `aria-modal`.
- **Bước B:**
  1. Ở trang chuyến Huế, Tab tới nút ▶ của vlog, nhấn Enter.
  2. Chạy `document.activeElement`.
- **Mong đợi B:** focus nằm ở trình phát (iframe) hoặc ở một phần tử hợp lý trong khối vlog.
- **Thực tế B:** focus rơi về `BODY` vì nút poster biến mất.
- **Tiêu chí đạt:** `document.activeElement !== document.body` sau cả 2 thao tác, và hành vi A đúng như mong đợi.

### BUG-07 · Vùng bấm nhỏ hơn 40px trên mobile

- **Môi trường:** 375×812.
- **Phần tử chưa đạt (rộng×cao):**
  - Ô chọn bộ lọc album: 128×32.
  - Nút đổi ngôn ngữ EN: 43×34.
  - Chấm phân trang slider: 8×8.
  - Nút zoom bản đồ: 30×30.
  - Link breadcrumb "Album" ở trang chuyến: 37×16.
  - Các link ở chân trang: cao 14px.
- **Tiêu chí đạt:**
  - Mỗi phần tử trên có vùng bấm ít nhất 40×40px (đo bằng `getBoundingClientRect()`, hoặc dùng padding hay `::before` để mở rộng vùng bấm mà giữ nguyên hình thức).
  - Chấm slider có thể giữ chấm nhỏ nhưng vùng bấm phải đủ 40px.
  - Không gây tràn ngang (xem BUG-03).

### BUG-08 · Dock bị thanh trên cùng che ở màn ngang thấp

- **Môi trường:** 812×375.
- **Thực tế:** đỉnh dock ở 57px, nằm dưới topbar cao 78px (topbar có z-index 30, dock có z-index 12). Icon "Đầu trang" bị che khoảng 21px.
- **Tiêu chí đạt:** ở 812×375, `dock.getBoundingClientRect().top >= topbar.getBoundingClientRect().bottom` (hoặc dock chuyển sang vị trí khác không chồng lên topbar). Mọi icon dock thấy được và bấm được.

---

## P3 — Lặt vặt (sửa nếu tiện)

| Mã | Vấn đề | Mong đợi |
|---|---|---|
| BUG-09 | Tên lặp khi tên địa điểm trùng tên vùng: "Huế, Huế", "Ninh Bình, Ninh Bình" (hàng địa điểm, title marker). EN: "Open 4 days in Hue in Hue" (nhãn mở thẻ). | Không lặp khi `place === region`; nhãn EN không lặp "in Hue" khi tiêu đề đã có tên nơi. |
| BUG-10 | Tooltip bản đồ: điểm có 2 lần ghé ghi "2 chuyến đi", điểm có 1 lần ghé ghi "1 chuyến". | Cùng một cách viết cho mọi số (VI: "1 chuyến đi"/"2 chuyến đi"; EN: "1 trip"/"2 trips"). |
| BUG-11 | Lọc ra rỗng (Huế + 2025) thì bộ đếm hiện "00 chuyến đi". | Hiện "0 chuyến đi" hoặc ẩn bộ đếm khi rỗng; EN tương ứng. |
| BUG-12 | Mỗi thẻ album có 2 link trùng tên, Tab phải dừng 2 lần cho mỗi thẻ. | Mỗi thẻ chỉ có 1 điểm dừng Tab (link phụ thêm `tabIndex={-1}` + `aria-hidden`, hoặc gộp lại). |
| BUG-13 | Hàng địa điểm đang chọn chạy lại hiệu ứng xuất hiện sau khi bấm và cuộn về. | Không nhấp nháy hoặc ẩn lại khi người dùng quay về. |
| BUG-14 | Bấm chấm slider khi slider còn đang cuộn mượt có thể dừng sai ảnh; bộ đếm nhấp nháy 04→01→04. (Có thể do khung trình duyệt bị ẩn khi test, cần tái hiện lại ở khung đang hiện.) | Bấm chấm n thì luôn dừng ở ảnh n; bộ đếm không nhảy về giá trị trung gian sai. |

---

## Cần người dùng xác nhận (không tự sửa)

- Dải thống kê ghi "100 **kỷ niệm**", trong khi đặc tả cũ ghi "khoảnh khắc".
- Chuyến Huế đã đổi dữ liệu:
  - id: `hue-2026-11-06`
  - tiêu đề: "4 ngày 3 đêm ở Huế"
  - ngày: "06 – 09 tháng 11, 2026"
  - EN hiện "4 days in Hue", khác quy tắc cũ "A day in <nơi>"

  Có vẻ đây là thay đổi có chủ đích. Nếu đúng vậy thì cập nhật `CLAUDE.md` cho khớp thay vì sửa code.

---

## R — Bộ hồi quy (đang ĐẠT, phải giữ ĐẠT sau khi sửa)

Chạy lại sau khi sửa. Chi tiết đặc tả nằm trong `.claude/agents/qa-tester.md`.

- **A** Trang chủ:
  - Không lỗi console hay request lỗi.
  - Thứ tự section `#top` → thống kê → `#album` → `#places` → `#moments`.
  - Thống kê 4 / 5 / 100; 5 thẻ, tổng ảnh 100.
  - Mọi ảnh có `naturalWidth > 0`.
  - Hiệu ứng xuất hiện không để phần tử kẹt ẩn.
- **B** Bộ lọc:
  - Theo địa điểm: Ninh Bình 2, Sa Pa 1, Hạ Long 1, Huế 1.
  - Theo năm: 2026 có 2 chuyến, 2025 có 3.
  - Kết hợp hai bộ lọc và trạng thái rỗng đúng.
  - "Tất cả" khôi phục đủ 5 chuyến.
- **C** Bản đồ:
  - Tile tải được, 4 marker 01–04, tooltip luôn hiện.
  - Bấm marker hoặc hàng địa điểm thì bộ lọc đổi và trang cuộn tới toolbar (không bị topbar che).
  - Lăn chuột trên bản đồ không zoom.
- **D** Slider: nút trước/sau (disabled ở hai đầu), chấm phân trang, kéo chuột không mở nhầm lightbox; lightbox với ←/→ (có vòng lại), Esc, ×, khoá cuộn.
- **E** Điều hướng:
  - Menu mở/đóng (`aria-expanded`, Esc), link cuộn đúng section.
  - Dock đánh dấu đúng section (`aria-current`).
  - Link "Tất cả chuyến đi" về album đúng vị trí.
- **F** Trang chuyến (5 chuyến):
  - Vào trang thì ở đầu trang; "Trong album" khớp số ảnh: Huế 32 · 3 video, Ninh Bình 2026 có 25, Sa Pa 18, Hạ Long 14, Ninh Bình 2025 có 11.
  - Banner: ảnh dọc có `is-portrait` + nền mờ; ảnh ngang phủ kín.
  - Lưới ảnh không có ô trống.
  - Đổi chuyến không giữ iframe vlog cũ.
- **G** Vlog:
  - Chỉ Huế có vlog, thẻ Huế hiện "▶ 3 video".
  - Nút "▶ Xem 3 thước phim" không đổi URL và không bị topbar che.
  - Chưa bấm thì chưa có iframe; bấm thì có iframe `youtube-nocookie.com/embed/<id>?autoplay=1…`.
  - Danh sách 3 tập đổi video đúng.
  - Link YouTube có `target=_blank` và `rel`.
  - Bố cục 2 cột trên >900px, xếp chồng trên ≤900px.
- **H** Ngôn ngữ:
  - `<html lang>` và `localStorage['footprints-language']` đúng.
  - Giữ ngôn ngữ khi tải lại và khi sang trang chuyến.
  - Ngày, địa điểm, alt khoảnh khắc và tên vlog ở EN đúng.
  - Đổi về VI hoạt động.
- **I** Route:
  - `/abc` ra trang 404.
  - `/trips/khong-co` ra trang không tìm thấy chuyến.
  - Mở thẳng link của cả 5 chuyến được.
- **J** Truy cập:
  - Focus có outline rõ.
  - Mọi nút có tên ở cả 2 ngôn ngữ, mọi ảnh có `alt`.
  - Không có phần tử tương tác lồng nhau.
  - Trang chuyến, 404 và not-found không tràn ngang ở 375px.
