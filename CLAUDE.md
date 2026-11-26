# CLAUDE.md — Context dự án Dấu Chân

Quy tắc chung của repo (stack, lệnh, quy ước media, an toàn git) nằm trong AGENTS.md và được nạp kèm:

@AGENTS.md

File này bổ sung phần **hiểu sâu về cách code vận hành** để không phải đọc lại toàn bộ dự án mỗi phiên.

## Tóm tắt nhanh

- Album ảnh du lịch của một nhóm bạn, SPA tĩnh (không backend), deploy GitHub Pages: https://tranduc2612.github.io/footprint-app/
- Dữ liệu duy nhất: `src/content/archive.json`. Không có API, không có state toàn cục ngoài `LanguageProvider`.
- Hiện có 4 địa điểm (Ninh Bình, Sa Pa, Hạ Long, Huế), 5 chuyến đi, 100 ảnh (`stats.moments` = tổng số ảnh của các chuyến: Huế 32 + 25 + 18 + 14 + 11).
- Dependencies chính: React 19, react-router-dom 7, leaflet + react-leaflet 5, Vite 8, TypeScript 6, ESLint 10. Không có thư viện UI hay CSS framework; CSS viết tay.

## Luồng dữ liệu

```
archive.json ──► content/archive.ts ──► pages/* và components/*
                 (thêm BASE_URL vào mọi đường dẫn ảnh:
                  heroImage, visits[].cover, visits[].images, gallery[].src)
```

- `archive.ts` export `archive`, `visits`, `places`, `moments` (= `gallery`), `years` (năm giảm dần, lấy từ visits).
- Kiểu dữ liệu: `src/types/archive.ts` (`Visit`, `Moment`, `Place`, `ArchiveData`). Thêm field vào JSON thì cập nhật type ở đây.
- `main.tsx` đặt `BrowserRouter basename={import.meta.env.BASE_URL}`; `vite.config.ts` chỉ dùng base `/footprint-app/` khi `GITHUB_ACTIONS === 'true'`, chạy local là `/`.

## Schema `archive.json`

| Khóa | Ghi chú |
| --- | --- |
| `stats` | `places`, `trips`, `moments` — **nhập tay**, không tự tính. Phải sửa khi thêm/bớt chuyến hoặc ảnh. |
| `heroImage` | Ảnh lớn ở hero trang chủ (`/media/home-pic/...`). |
| `places[]` | `name`, `region`, `visits` (số lần ghé, nhập tay), `latitude`, `longitude`. `name` là khóa nối với `visits[].place`. |
| `visits[]` | `id` (`<slug>-YYYY-MM-DD`), `place`, `region`, `title`, `date` (chuỗi tiếng Việt, vd `21 tháng 3, 2026`), `year` (số, dùng cho bộ lọc), `videos` (số), `cover`, `coverPosition` (tùy chọn, giá trị CSS `object-position` như `center 85%`; dùng khi ảnh bìa dọc bị cắt mất người trên banner ngang của trang chuyến và trên thẻ album), `images[]`, `note`. |
| `gallery[]` | Slider "Khoảnh khắc": `src` (`/media/memorable/...`), `alt` (tiếng Việt), `place`, `date` dạng `THÁNG MM, YYYY`. |

## Đa ngôn ngữ (`src/content/language.tsx`)

- Object `copy.vi` / `copy.en` chứa toàn bộ chuỗi UI; type `Translation` suy ra từ `copy.vi`, nên **thêm key ở `vi` là bắt buộc thêm ở `en`** (TS sẽ báo lỗi nếu thiếu).
- Một số key là hàm (vd `visitsCount(n)`, `openTrip(title, place)`).
- `localStorage` key: `footprints-language`; mặc định `vi`. Provider cũng set `<html lang>` và `document.title`.
- Tiếng Anh **không lấy từ JSON** mà được sinh ra:
  - `localizedPlace` / `localizedRegion`: map tên bỏ dấu (`placeNames`, `regionNames`). Địa điểm mới có dấu → thêm vào map.
  - `localizedTripTitle`: luôn là `A day in <place>` / `Một ngày ở <place>` (bỏ qua `visit.title` trong JSON).
  - Ghi chú chuyến ở EN: `t.photoFromTrip(place, date)` thay cho `visit.note`.
  - `formattedTripDate`: EN parse ngày từ hậu tố của `visit.id`; VI dùng `visit.date`.
  - `formattedMonthYear`: EN parse `MM, YYYY` từ `gallery[].date`.
  - `localizedMomentAlt`: **map cứng** alt tiếng Việt → key EN (`groupByLake`, `groupInMist`, `groupByBay`, `groupHeart`). Thêm ảnh vào `gallery` thì thêm key mới vào `copy` và vào map này, nếu không EN sẽ hiển thị alt tiếng Việt.
- File có `/* eslint-disable react-refresh/only-export-components */` vì export cả component lẫn hàm.

## Trang và component

### `App.tsx`
- `RouteScrollManager`: tự quản lý scroll (tắt `history.scrollRestoration`).
  - Vào `/trips/*` → cuộn lên đầu.
  - Quay về trang chủ → khôi phục vị trí từ `sessionStorage['tripReturnScrollY']` (do `AlbumCard` lưu khi bấm), hoặc cuộn tới hash / `location.state.scrollToHash`.
- `NotFoundPage` cho route `*`.

### `pages/HomePage.tsx` (file lớn nhất, ~360 dòng)
Các section theo thứ tự, mỗi section có id dùng cho điều hướng: `#top` (hero) → overview strip (stats) → `#album` (bộ lọc địa điểm/năm + lưới `AlbumCard`, toolbar có id `album-toolbar`) → `#places` (`PlacesMap` + danh sách địa điểm) → `#moments` (slider gallery).
- State: `activePlace`, `activeYear` (`'all'` hoặc giá trị), `selectedMoment` (lightbox), `menuOpen`, `activeSection` (side dock), `activeMoment`, kéo chuột slider.
- Bấm marker trên bản đồ hoặc hàng địa điểm → set `activePlace` rồi cuộn tới `album-toolbar`.
- Hiệu ứng xuất hiện: phần tử có `data-reveal` (`left`/`right`/rỗng) nhận class `is-visible` qua IntersectionObserver; tôn trọng `prefers-reduced-motion`; class `motion-ready` trên `<html>`.
- `activeSection` theo dõi bằng IntersectionObserver, mốc 37% chiều cao viewport.
- Slider moments: cuộn ngang native (scroll-snap) + kéo bằng chuột (pointer events, ngưỡng 6px, chặn click sau khi kéo) + nút trước/sau + chấm phân trang.
- Nhãn menu "Places/Địa điểm" đang viết inline trong JSX thay vì nằm trong `copy`.

### `pages/TripDetailPage.tsx`
- Tìm visit theo `:tripId`; không có → trang "không tìm thấy" riêng.
- Lưới ảnh theo pattern lặp mỗi 5 ảnh: `wide, half, third, third, third` (phần dư 1–4 ảnh có pattern riêng trong `getTripPhotoLayout`) → class `trip-photo-<layout>`.
- Banner (`.trip-cover`): khi ảnh bìa là ảnh dọc (phát hiện qua `onLoad`, so `naturalHeight > naturalWidth`), figure nhận class `is-portrait`. Ảnh hiện trọn (`object-fit: contain`), cao `clamp(420px, 78vh, 760px)`, có thêm một bản sao làm mờ (`.trip-cover-backdrop`) lấp hai bên. Ở ≤700px banner đổi sang tỉ lệ 3:4. Lý do: banner ngang rộng ~3:1 cắt mất mặt người và phóng to ảnh 1536px quá độ phân giải gốc, khiến ảnh mờ. Khi `is-portrait`, `coverPosition` bị bỏ qua trên banner nhưng vẫn áp dụng cho thẻ album.
- Link "Tất cả chuyến đi" gửi `state={ fromTrip: true, scrollToHash: '#album' }`.

### Components
- `AlbumCard`: thẻ chuyến đi; class `album-card-${index % 3}` tạo nhịp layout; lưu scrollY trước khi mở chuyến.
- `PlacesMap`: Leaflet + tile OpenStreetMap; marker `divIcon` đánh số `01`, `02`…; tooltip luôn hiện; tự `fitBounds` (maxZoom 8) và `invalidateSize` khi container đổi kích thước; tắt zoom bằng con lăn; bỏ qua tọa độ không hợp lệ.
- `MomentLightbox`: dùng chung cho gallery trang chủ và ảnh chuyến; Esc/←/→, khóa scroll body, bấm nền để đóng.
- `SiteFooter`: prop `detail` đổi link cuối trang giữa "về đầu trang" và "tất cả chuyến đi".
- Brand lặp lại ở 3 nơi (HomePage, TripDetailPage, NotFoundPage): wordmark `d.` + `Dấu Chân` + `t.brandSubtitle`.

## Style

- `src/index.css`: token màu trên `:root` (`--paper #edeef0`, `--ink #17191e`, `--muted`, `--line`, `--dock`, `--accent #354155`), font `--display: 'Be Vietnam Pro'`.
- `src/App.css` (~400 dòng, viết rất nén): breakpoint chính `900px`, `820px`, `700px`, `360px`, và landscape thấp `max-height: 540px`. Có khối `hover: hover` và `prefers-reduced-motion`.
- Chỉ có giao diện sáng, chưa có dark mode.

## Thư mục khác

- `skills/figma-ui-designer`, `skills/frontend-ui-builder`: skill dành cho agent Codex (`agents/openai.yaml`), không phải code của app.
- `src/assets/` (hero.png, react.svg, vite.svg): còn sót từ template Vite, hiện không được import.
- `dist/` và `node_modules/` bị gitignore.

## Xử lý ảnh mới (quy ước từ 2026-11-26)

- Ảnh mới từ điện thoại (HEIC 24MP, có GPS) **không được đưa thẳng lên web**: Chrome/Firefox không hiển thị HEIC, và GPS sẽ lộ vị trí trên trang công khai.
- Chuẩn: **AVIF, cạnh dài 2048px, chất lượng 0.65, không metadata**. Đo trên 32 ảnh Huế: gốc 140 MB → JPEG q0.7 29 MB → AVIF q0.65 17 MB (tối đa ~830 KB/ảnh), mắt thường không phân biệt được ở kích thước thật.
- Dùng `scripts/convert-photo.swift` (ImageIO của macOS): xoay đúng chiều theo EXIF rồi ghi ra pixel, thu nhỏ, bỏ toàn bộ EXIF/GPS. **Không dùng `sips` để xuất AVIF**: nó làm mất hướng xoay (ảnh dọc hiện nằm ngang) và vẫn giữ GPS.
- **Kích thước phải chẵn.** Ảnh có cạnh lẻ (vd 1199×1600) vẫn được macOS ghi ra AVIF nhưng thiếu brand `miaf` (ftyp chỉ có `avif mif1`), và Chrome của người dùng không hiển thị (ô ảnh trống). Script đã tự cắt 1px ở cạnh lẻ. Kiểm tra nhanh: mọi file phải có `miaf` trong 40 byte đầu. Lưu ý: trình duyệt tích hợp của app vẫn hiển thị được các file lỗi này, nên không dùng nó làm bằng chứng là file ổn.
- AVIF do ImageIO ghi là ảnh lưới (grid) gồm các ô 512×512, có hộp `irot` góc 0. Chrome và Safari bản mới đọc được.
- Đặt tên file chữ thường, gạch nối: `IMG_5611 2.HEIC` → `img-5611-2.avif`. Xếp `images` theo thời gian chụp (đọc `DateTimeOriginal`).
- Ảnh gốc chuyển vào Thùng rác (`~/.Trash/<thư mục>-goc/`), không xóa vĩnh viễn.
- Từ 2026-11-26 **toàn bộ 105 ảnh trong `public/media/` là AVIF**, không còn JPEG. 73 ảnh JPEG cũ (1600–2560px) đã được chuyển với cùng thông số: tổng `public/media` giảm từ 65 MB xuống 38 MB, không ảnh nào nặng hơn bản cũ. 12 ảnh JPEG cũ có GPS và đã từng được deploy; bản AVIF đã bỏ GPS. JPEG gốc nằm trong `~/.Trash/dau-chan-jpeg-goc/`.
- Trình duyệt cần hỗ trợ AVIF (Chrome 85+, Firefox 93+, Safari 16.4+). Không có ảnh JPEG dự phòng.
- GitHub Pages trả đúng `Content-Type: image/avif`; đã kiểm tra bằng bản build có base `/footprint-app/`.

## Checklist khi thêm một chuyến đi mới

1. Chuyển ảnh theo mục trên rồi thêm vào `public/media/<slug>-<năm>/`.
2. Thêm object vào `visits` (id kết thúc bằng `YYYY-MM-DD`, `year` là số, `cover` nằm trong `images`).
3. Thêm/cập nhật `places` (tọa độ, `visits` += 1).
4. Cập nhật `stats` (places, trips, moments = tổng ảnh).
5. Nếu tên địa điểm/vùng có dấu: thêm vào `placeNames` / `regionNames` trong `language.tsx`.
6. Nếu thêm ảnh vào `gallery`: copy ảnh vào `public/media/memorable/`, thêm alt EN vào `copy.en`, `copy.vi` và `localizedMomentAlt`.
7. Chạy `npm run lint` và `npm run build`; xem trang ở desktop và mobile.

## Trạng thái hiện tại (cập nhật 2026-11-26)

- `gallery` có 4 ảnh và người dùng muốn giữ nguyên như vậy. `public/media/memorable/` chỉ chứa đúng 4 ảnh đó.
- Ngày 2026-11-26 người dùng đã từ chối thêm 6 ảnh `2aOboR4NH*.jpg` (bản sao từ `ninhbinh-2025-02/`) vào slider; các file đó đã bị xóa khỏi `memorable/`. Không tự ý thêm ảnh vào slider khi chưa hỏi.
- Chuyến Huế `hue-2026-11-07` (thêm 2026-11-26): chuyến 2 ngày 7–8/11/2026 nhưng schema chỉ có một ngày, nên `date` ghi ngày 7, còn `note` ghi đủ cả hai ngày. Ảnh bìa/banner do người dùng chọn: `img-5674.avif` (cả nhóm trên bãi cỏ bên sông Hương), kèm `coverPosition: "center 85%"` để thẻ album không cắt mất chân người. Banner hiện trọn ảnh dọc theo cơ chế `is-portrait`; người dùng muốn ảnh bìa hiện đủ và nét. `img-0299` là ảnh ghép kiểu bìa báo, không có ngày chụp, nên đặt cuối danh sách.
- Người dùng muốn ảnh bìa/banner **là ảnh ngang phủ kín chiều ngang** khi chuyến có ảnh ngang. Ngày 2026-11-26: Sa Pa ban đầu đổi sang `img-2167.avif` (selfie nhóm trong homestay) nhưng người dùng không thích; sau đó thử `img-1259.avif` (ảnh dọc) nhưng người dùng muốn ảnh đủ chiều ngang. Tiếp theo thử `img-2086.avif` (ảnh ngang phong cảnh, không người). Cuối cùng người dùng tự chọn `classicu-2025-12-05-171109-634.avif` (ảnh dọc, nhóm trong sương; banner kiểu `is-portrait`, không có `coverPosition`). Khi người dùng chỉ định ảnh bìa cụ thể thì dùng đúng ảnh đó. Hạ Long `img-8245.avif` (nhóm áo trắng trước vịnh; không dùng `img-8252` vì đã có trong slider), Ninh Bình 2026 vốn đã là ảnh ngang. Huế và Ninh Bình 2025 không có ảnh ngang nào nên vẫn dùng banner kiểu ảnh dọc. Ninh Bình 2025 do người dùng chọn: `2aobor4nhry34cuqqwsbcvqzixxwx2tnvdd3y0x2.avif` (bốn người chụp xếp chồng), kèm `coverPosition: "center 75%"` để thẻ album không cắt mặt người dưới cùng.
- `.claude/launch.json` có cấu hình `dev` (Vite, cổng 5173) để xem trước trong app.
