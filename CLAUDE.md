# CLAUDE.md — Context dự án Dấu Chân

Quy tắc chung của repo (stack, lệnh, quy ước media, an toàn git) nằm trong AGENTS.md và được nạp kèm:

@AGENTS.md

File này bổ sung phần **hiểu sâu về cách code vận hành** để không phải đọc lại toàn bộ dự án mỗi phiên.

## Tóm tắt nhanh

- Album ảnh du lịch của một nhóm bạn, SPA tĩnh (không backend), deploy GitHub Pages: https://tranduc2612.github.io/footprint/ (repo đổi tên từ `footprint-app` thành `footprint` ngày 2026-11-29)
- Dữ liệu duy nhất: `src/content/archive.json`. Không có API, không có state toàn cục ngoài `LanguageProvider`.
- Hiện có 4 địa điểm (Ninh Bình, Sa Pa, Hạ Long, Huế), 5 chuyến đi, 101 ảnh (`stats.moments` = tổng số ảnh của các chuyến: Huế 33 + 25 + 18 + 14 + 11).
- Dependencies chính: React 19, react-router-dom 7, leaflet + react-leaflet 5, Vite 8, TypeScript 6, ESLint 10. Không có thư viện UI hay CSS framework; CSS viết tay.

## Luồng dữ liệu

```
archive.json ──► content/archive.ts ──► pages/* và components/*
                 (thêm BASE_URL vào mọi đường dẫn ảnh:
                  heroImage, visits[].cover, visits[].images, gallery[].src)
```

- `archive.ts` export `archive`, `visits`, `places`, `moments` (= `gallery`), `years` (năm giảm dần, lấy từ visits).
- Kiểu dữ liệu: `src/types/archive.ts` (`Visit`, `Moment`, `Place`, `ArchiveData`). Thêm field vào JSON thì cập nhật type ở đây.
- `main.tsx` đặt `BrowserRouter basename={import.meta.env.BASE_URL}`; `vite.config.ts` dùng base `/<tên repo>/` (lấy từ `GITHUB_REPOSITORY`) khi `GITHUB_ACTIONS === 'true'`, chạy local là `/`. Trước đây base viết cứng `/footprint-app/`, nên khi repo đổi tên trang bị trắng (JS/CSS 404).

## Schema `archive.json`

| Khóa | Ghi chú |
| --- | --- |
| `stats` | `places`, `trips`, `moments` — **nhập tay**, không tự tính. Phải sửa khi thêm/bớt chuyến hoặc ảnh. |
| `heroImage` | Ảnh lớn ở hero trang chủ (`/media/home-pic/...`). |
| `places[]` | `name`, `region`, `visits` (số lần ghé, nhập tay), `latitude`, `longitude`. `name` là khóa nối với `visits[].place`. |
| `visits[]` | `id` (`<slug>-YYYY-MM-DD`), `place`, `region`, `title`, `date` (chuỗi tiếng Việt, vd `21 tháng 3, 2026`), `endDate` (tùy chọn, `YYYY-MM-DD`, ngày cuối của hành trình nhiều ngày), `stayDays` (tùy chọn, số ngày thực sự ở địa điểm, khi ngắn hơn hành trình vì có ngày di chuyển; ưu tiên hơn số ngày tính từ ngày tháng), `previousIds` (tùy chọn, các id cũ; link `/trips/<id cũ>` tự chuyển sang id mới bằng `<Navigate replace>`), `year` (số, dùng cho bộ lọc), `vlogs` (mảng vlog YouTube, xem mục Vlog; trường `videos` cũ đã bỏ, số video tự đếm từ `vlogs.length`), `cover`, `coverPosition` (tùy chọn, giá trị CSS `object-position` như `center 85%`; dùng khi ảnh bìa dọc bị cắt mất người trên banner ngang của trang chuyến và trên thẻ album), `images[]`, `note`. |
| `gallery[]` | Slider "Khoảnh khắc": `src` (`/media/memorable/...`), `alt` (tiếng Việt), `place`, `date` dạng `THÁNG MM, YYYY`. |

## Đa ngôn ngữ (`src/content/language.tsx`)

- Object `copy.vi` / `copy.en` chứa toàn bộ chuỗi UI; type `Translation` suy ra từ `copy.vi`, nên **thêm key ở `vi` là bắt buộc thêm ở `en`** (TS sẽ báo lỗi nếu thiếu).
- Một số key là hàm (vd `visitsCount(n)`, `openTrip(title)`; tiêu đề chuyến đã chứa tên nơi nên không truyền thêm `place`).
- `localStorage` key: `footprints-language`; mặc định `vi`. Provider set `<html lang>`, **không** set `document.title` (effect của Provider chạy sau effect của trang con nên sẽ ghi đè). Mỗi trang tự đặt tiêu đề tab: trang chủ `t.documentTitle`, trang chuyến `<nơi> — <tiêu đề> | Dấu Chân`, 404 và không tìm thấy chuyến `<tiêu đề lỗi> | Dấu Chân`.
- Tên thương hiệu `brandName = 'Dấu Chân'` không dịch, kể cả trong `documentTitle`/`homeLink` bản EN. Nhãn nút đổi ngôn ngữ viết bằng ngôn ngữ đang dùng ("Chuyển sang tiếng Anh" / "Switch to Vietnamese") để bản EN không còn chữ tiếng Việt trong `aria-label`.
- Tiếng Anh **không lấy từ JSON** mà được sinh ra:
  - `localizedPlace` / `localizedRegion`: map tên bỏ dấu (`placeNames`, `regionNames`). Địa điểm mới có dấu → thêm vào map.
  - `localizedPlaceWithRegion(place, region, language)`: "Sa Pa, Lào Cai", nhưng chỉ "Huế" khi tên nơi trùng tên tỉnh. Dùng cho thẻ album và `title` marker; hàng địa điểm bỏ trống cột tỉnh trong trường hợp này.
  - `localizedTripTitle(place, language, days, stayDays)`: có `stayDays` > 1 → `N ngày ở <place>` / `N days in <place>` (không ghi số đêm); không có thì một ngày → `Một ngày ở <place>` / `A day in <place>`, nhiều ngày → `N ngày N-1 đêm ở <place>` / `N days in <place>`. Số ngày lấy từ `tripDayCount(id, endDate)` (ngày đầu ở đuôi id, ngày cuối ở `endDate`). Hàm này bỏ qua `visit.title` trong JSON; `visit.title` chỉ dùng cho alt của ảnh bìa trên thẻ album, nên vẫn phải sửa cho khớp.
  - `formattedTripDate(id, language, fallback, endDate)`: VI dùng `visit.date`; EN dùng `Intl.DateTimeFormat.formatRange`, ra dạng "November 6 – 9, 2026".
  - Ghi chú chuyến ở EN: `t.photoFromTrip(place, date)` thay cho `visit.note`.
  - `formattedTripDate`: EN parse ngày từ hậu tố của `visit.id`; VI dùng `visit.date`.
  - `formattedMonthYear`: EN parse `MM, YYYY` từ `gallery[].date`.
  - `localizedMomentAlt`: **map cứng** alt tiếng Việt → key EN (`groupByHuongRiver`, `groupByLake`, `groupInMist`, `groupByBay`, `groupBigHeart`). Thêm ảnh vào `gallery` thì thêm key mới vào `copy` và vào map này, nếu không EN sẽ hiển thị alt tiếng Việt.
- File có `/* eslint-disable react-refresh/only-export-components */` vì export cả component lẫn hàm.

## Trang và component

### `App.tsx`
- `RouteScrollManager`: tự quản lý scroll (tắt `history.scrollRestoration`).
  - Vào `/trips/*` → cuộn lên đầu.
  - Lưu `scrollY` của từng mục lịch sử theo `location.key` (khi `scroll`, khi bấm link ở pha capture, khi `popstate`; lưu vào `sessionStorage['routeScrollPositions']`). Giá trị cần khôi phục được đọc trong `useLayoutEffect`, trước khi trang mới phát sự kiện scroll ghi đè.
  - Back/Forward (`POP`) về trang chủ → khôi phục đúng vị trí cũ bằng `restoreScrollPosition`: cuộn ngay, nếu trang còn thấp (ảnh đang giải mã) thì cuộn lại mỗi khi `body` cao lên, tối đa 2 giây hoặc tới khi người dùng tự cuộn.
  - Link "Tất cả chuyến đi" (`PUSH`) → khôi phục từ `sessionStorage['tripReturnScrollY']` (do `AlbumCard` lưu khi bấm), hoặc cuộn tới hash / `location.state.scrollToHash`.
  - Vào thẳng `/` (lần tải đầu) luôn ở đầu trang hoặc tại hash.
- `NotFoundPage` cho route `*`.

### `pages/HomePage.tsx` (file lớn nhất, ~360 dòng)
Các section theo thứ tự, mỗi section có id dùng cho điều hướng: `#top` (hero) → overview strip (stats) → `#album` (bộ lọc địa điểm/năm + lưới `AlbumCard`, toolbar có id `album-toolbar`) → `#places` (`PlacesMap` + danh sách địa điểm) → `#moments` (slider gallery).
- State: `activePlace`, `activeYear` (`'all'` hoặc giá trị), `selectedMoment` (lightbox), `menuOpen`, `activeSection` (side dock), `activeMoment`, kéo chuột slider.
- Bấm marker trên bản đồ hoặc hàng địa điểm → set `activePlace` rồi cuộn tới `album-toolbar`.
- Hiệu ứng xuất hiện: phần tử có `data-reveal` (`left`/`right`/rỗng) nhận class `is-visible` qua IntersectionObserver; tôn trọng `prefers-reduced-motion`; class `motion-ready` trên `<html>`.
- `activeSection` tính lại mỗi khung hình khi cuộn (`scroll` qua rAF, `scrollend`, `resize`): section đang chứa mốc 37% chiều cao viewport. Không dùng IntersectionObserver với dải 32–42%: callback chỉ chạy khi section vào/ra dải, có thể trước khi chạm mốc 37%, nên bấm "Album" trên dock vẫn sáng ô "Đầu trang" (sửa 2026-11-29).
- Slider moments: cuộn ngang native (scroll-snap) + kéo bằng chuột (pointer events, ngưỡng 6px, chặn click sau khi kéo) + nút trước/sau + chấm phân trang.
- Nhãn menu "Places/Địa điểm" đang viết inline trong JSX thay vì nằm trong `copy`.

### `pages/TripDetailPage.tsx`
- Tìm visit theo `:tripId`; không có → trang "không tìm thấy" riêng.
- Lưới ảnh theo pattern lặp mỗi 5 ảnh: `wide, half, third, third, third` (phần dư 1–4 ảnh có pattern riêng trong `getTripPhotoLayout`) → class `trip-photo-<layout>`.
- Banner (`.trip-cover`): khi ảnh bìa là ảnh dọc (phát hiện qua `onLoad`, so `naturalHeight > naturalWidth`), figure nhận class `is-portrait`. Ảnh hiện trọn (`object-fit: contain`), cao `clamp(420px, 78vh, 760px)`, có thêm một bản sao làm mờ (`.trip-cover-backdrop`) lấp hai bên. Ở ≤700px banner đổi sang tỉ lệ 3:4. Lý do: banner ngang rộng ~3:1 cắt mất mặt người và phóng to ảnh 1536px quá độ phân giải gốc, khiến ảnh mờ. Khi `is-portrait`, `coverPosition` bị bỏ qua trên banner nhưng vẫn áp dụng cho thẻ album.
- Link "Tất cả chuyến đi" gửi `state={ fromTrip: true, scrollToHash: '#album' }`.

### Vlog YouTube (thêm 2026-11-28)

- Dữ liệu: `visits[].vlogs = [{ "url": "<link YouTube>", "title"?: "tên tiếng Việt", "titleEn"?: "English title" }]`. Nhận mọi dạng link: `youtu.be/ID`, `watch?v=ID&...`, `shorts/ID`, `embed/ID`, `live/ID`, hoặc chỉ ID 11 ký tự (`src/content/youtube.ts` → `parseYouTubeId`).
- `archive.ts` tách `youtubeId` từ link; link sai bị bỏ qua và in cảnh báo ra console ở chế độ dev. Kiểu: `VlogSource` (JSON) → `Vlog` (có `youtubeId`); `ArchiveSource`/`VisitSource` là kiểu của JSON thô.
- Thiếu `title`: tự đặt "Vlog <nơi>" hoặc "Vlog <nơi> · Tập N" khi có nhiều tập. EN thiếu `titleEn` thì dùng `title` tiếng Việt.
- `components/TripVlogs.tsx`, đặt giữa banner và lưới ảnh trong `TripDetailPage` (có `key={visit.id}` để reset khi đổi chuyến). Không có vlog thì không render gì.
  - Người dùng chọn: một trình phát lớn 16:9 + danh sách tập (chỉ khi ≥2 video).
  - Bố cục sau đợt design critique ngày 2026-11-28 (người dùng duyệt cả 5 đề xuất):
    - Trên >900px (`.vlog-layout.has-episodes`): trình phát và danh sách tập nằm cạnh nhau, tỉ lệ 2fr : 1fr. Danh sách được đặt `position: absolute` trong `.vlog-side` để cao bằng cột trình phát và tự cuộn khi có nhiều tập. Trên ≤900px hai phần xếp chồng.
    - Mỗi tập là một hàng gồm số tập lớn "01", ảnh nhỏ 120px (104px trên điện thoại) và tên tối đa 3 dòng. Tập đang phát có nền trắng, đổ bóng và số màu `--dock`.
    - Dưới tiêu đề chuyến có nút `.hero-link.trip-vlog-link` "▶ Xem N thước phim" (`t.watchVlogs`), chỉ hiện khi có vlog. Đây là `<button>` gọi `scrollIntoView` tới `#trip-vlogs`, không dùng link `#`, vì đổi hash sẽ khiến `RouteScrollManager` cuộn về đầu trang. `.trip-vlogs` có `scroll-margin-top` 96px (84px trên điện thoại) để chừa chỗ cho thanh trên cùng cố định.
    - Link "Xem trên YouTube" là nút viền tròn, cao 44px.
    - Đo trên 1440×900: khối vlog cao từ khoảng 990px xuống 516px; phần ảnh cách đầu trang từ 2,49 xuống 2,06 màn hình.
  - Kiểu "bấm mới tải": ban đầu chỉ hiện ảnh thu nhỏ `i.ytimg.com` (thử `maxresdefault`, nếu YouTube trả ảnh giữ chỗ 120px hoặc lỗi thì dùng `hqdefault`) và nút ▶. Bấm mới chèn iframe `youtube-nocookie.com/embed/ID?autoplay=1&rel=0&playsinline=1`. Bấm một tập trong danh sách thì phát luôn tập đó.
  - Có link "Xem trên YouTube ↗".
- Thẻ album trang chủ hiện pill trắng `.cover-video` "▶ N video" cạnh số ảnh khi chuyến có vlog. Selector phải là `.cover-media .cover-video` để thắng rule `.cover-media > span { font-size: 15px }`. ô "Trong album" ở trang chuyến dùng `t.mediaCount(ảnh, vlogs.length)`.
- Huế có 3 vlog thật (thêm 2026-11-28, kênh "VivuVlog", đều cho phép nhúng): `aPJtfcPbrcA`, `xndViwHBeA8`, `39LjJt7zAlk`. Tên lấy từ YouTube oEmbed; tên EN do mình dịch. Lưu link dạng `https://youtu.be/ID`, bỏ tham số `?si=` (mã theo dõi lượt chia sẻ). Bốn chuyến còn lại chưa có vlog.
- Lấy tên video: `curl "https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=ID&format=json"`.

### Components
- `AlbumCard`: thẻ chuyến đi; class `album-card-${index % 3}` tạo nhịp layout; lưu scrollY trước khi mở chuyến. Mỗi thẻ chỉ có một điểm dừng Tab (link tiêu đề); link ảnh bìa có `tabIndex={-1}` và `aria-hidden`. Alt ảnh bìa dùng tên nơi và tiêu đề đã dịch.
- `PlacesMap`: Leaflet + tile OpenStreetMap; marker `divIcon` đánh số `01`, `02`…; tooltip luôn hiện; tự `fitBounds` (maxZoom 8) và `invalidateSize` khi container đổi kích thước; tắt zoom bằng con lăn; bỏ qua tọa độ không hợp lệ.
  - Có hai nhãn cố định, không bấm được: "Quần đảo Hoàng Sa (Việt Nam)" (16.5, 112) và "Quần đảo Trường Sa (Việt Nam)" (10, 114.3). Chữ lấy từ `t.paracelIslands` và `t.spratlyIslands`, class CSS `.places-map-archipelago`. Thêm ngày 2026-11-28, vì tile OSM vẽ đường lãnh hải quanh hai quần đảo theo bên đang kiểm soát và không ghi tên. Không bỏ hai nhãn này.
- `MomentLightbox`: dùng chung cho gallery trang chủ và ảnh chuyến; Esc/←/→, khóa scroll body, bấm nền để đóng. Ảnh chỉ to bằng phần hiển thị (`max-width`/`max-height`, không phủ cả màn hình) để bấm quanh ảnh trúng nền; bấm vào ảnh hoặc nút thì không đóng. Khi mở, focus vào nút ×, Tab bị giữ trong dialog; khi đóng, focus trả về phần tử đã mở.
- `TripVlogs`: bấm nút ▶ thì focus chuyển sang iframe (nút poster biến mất, nếu không focus rơi về `body`).
- Slider khoảnh khắc: khi bấm chấm/nút, `momentScrollTargetRef` chặn IntersectionObserver đổi số đếm trong lúc cuộn mượt; xóa khi `scrollend`, khi người dùng chạm/lăn/kéo, hoặc sau 900ms.
- Hiệu ứng xuất hiện (`data-reveal`) chạy trong `useLayoutEffect` và nhớ phần tử đã hiện trong `revealedElements` (WeakSet), vì React ghi đè `className` khi render lại và xóa mất `is-visible`. Không đổi `className` của phần tử có `data-reveal` theo state: hàng địa điểm đang chọn được tô bằng `[aria-pressed='true']`.
- `SiteFooter`: prop `detail` đổi link cuối trang giữa "về đầu trang" và "tất cả chuyến đi".
- Brand lặp lại ở 3 nơi (HomePage, TripDetailPage, NotFoundPage): wordmark `d.` + `Dấu Chân` + `t.brandSubtitle`.

## Style

- `src/index.css`: token màu trên `:root` (`--paper #edeef0`, `--ink #17191e`, `--muted`, `--line`, `--dock`, `--accent #354155`), font `--display: 'Be Vietnam Pro'`.
- `src/App.css` (~400 dòng, viết rất nén): breakpoint chính `900px`, `820px`, `700px`, `360px`, và landscape thấp `max-height: 540px`. Có khối `hover: hover` và `prefers-reduced-motion`.
- Chỉ có giao diện sáng, chưa có dark mode.
- `html` và `body` đều có `overflow-x: clip` để phần tử trượt vào từ bên phải (`data-reveal="right"`, `translateX(34px)`) không gây tràn ngang. Cần cả hai: giá trị của `html` được chuyển cho viewport (thành `hidden`, vẫn cuộn được bằng script), chỉ `body` mới thực sự cắt.
- Trên ≤700px mọi vùng bấm ≥40px: ô chọn bộ lọc, nút đổi ngôn ngữ, nút zoom bản đồ, link breadcrumb, link chân trang. Chấm slider là nút 40×40 trong suốt, chấm nhìn thấy vẽ bằng `::before`.
- Màn ngang thấp (`max-height: 540px`, landscape, ≥701px): dock dọc nằm dưới topbar 78px.

## Thư mục khác

- `skills/figma-ui-designer`, `skills/frontend-ui-builder`: skill dành cho agent Codex (`agents/openai.yaml`), không phải code của app.
- `src/assets/` (hero.png, react.svg, vite.svg): còn sót từ template Vite, hiện không được import.
- `public/favicon.svg`: icon trên tab trình duyệt (thay icon Vite ngày 2026-11-29), hình tròn màu `--ink` với chữ `d.` màu `--paper`, khớp `.wordmark-symbol`.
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
- GitHub Pages trả đúng `Content-Type: image/avif`; đã kiểm tra bằng bản build có base `/footprint-app/` (tên repo cũ).

## Checklist khi thêm một chuyến đi mới

1. Chuyển ảnh theo mục trên rồi thêm vào `public/media/<slug>-<năm>/`.
2. Thêm object vào `visits` (id kết thúc bằng `YYYY-MM-DD`, `year` là số, `cover` nằm trong `images`).
3. Thêm/cập nhật `places` (tọa độ, `visits` += 1).
4. Cập nhật `stats` (places, trips, moments = tổng ảnh).
5. Nếu tên địa điểm/vùng có dấu: thêm vào `placeNames` / `regionNames` trong `language.tsx`.
6. Nếu thêm ảnh vào `gallery`: copy ảnh vào `public/media/memorable/`, thêm alt EN vào `copy.en`, `copy.vi` và `localizedMomentAlt`.
7. Chạy `npm run lint` và `npm run build`; xem trang ở desktop và mobile.

## Trạng thái hiện tại (cập nhật 2026-11-26)

- `gallery` do **người dùng tự chọn** bằng cách thêm/xóa file trong `public/media/memorable/`. Từ 2026-11-28 có 5 ảnh, mỗi chuyến một ảnh, xếp từ mới đến cũ: Huế `img-5674.avif` (THÁNG 11, 2026; vẫn là ảnh trong slider dù bìa đã đổi), Ninh Bình 2026, Sa Pa, Hạ Long, Ninh Bình 2025 `2aobor4nhuabqns9pbwbsjslgyuuak9hccqu1vg0.avif` (trái tim lớn bên sông; thay ảnh trái tim cũ `2aobor4nhysrni…`). Khi người dùng nói "đã cập nhật folder memorable", đồng bộ `gallery` theo đúng các file trong thư mục: chuyển JPEG sang AVIF bằng script, viết alt VI/EN, bỏ mục có file đã bị xóa. Không tự ý thêm ảnh vào slider khi chưa hỏi.
- Commit HEAD `ff572a3` vẫn chứa 6 file `memorable/2aOboR4NH*.jpg` không dùng tới; working tree đã xóa chúng (5 file bị người dùng xóa, `…uaBQ….jpg` mình chuyển vào `~/.Trash/memorable-goc/` sau khi tạo bản AVIF).
- Chuyến Huế: hành trình **6–9/11/2026** (tính cả ngày di chuyển), nhưng chỉ **ở Huế 2 ngày**, nên tiêu đề là "2 ngày ở Huế" (`stayDays: 2`). Người dùng sửa lại ngày 2026-11-28, sau khi mình ghi "4 ngày 3 đêm". id hiện là `hue-2026-11-06`, có `endDate: "2026-11-09"` và `previousIds: ["hue-2026-11-07"]`, vì link cũ đã từng được deploy. Ảnh có ngày chụp 6–8/11 (`img-3259`, ảnh ngang cả nhóm bên cánh đồng điện gió, chụp chiều 6/11, thêm ngày 2026-11-29 và đứng đầu danh sách); 3 vlog tương ứng Ngày 1–3. Ảnh bìa/banner do người dùng chọn ngày 2026-11-29: `img-0299.avif` (ảnh ghép kiểu bìa báo "Đại Nội Huế", dọc 1446×2048). Banner dùng kiểu `is-portrait` (hiện trọn trang báo); `coverPosition: "center top"` để thẻ album giữ tiêu đề báo và ảnh nhóm. Trước đó đã thử `img-3259.avif` (ảnh ngang, cánh đồng điện gió, `center 75%`), và trước nữa là `img-5674.avif` (`center 85%`). `img-0299` là ảnh ghép kiểu bìa báo, không có ngày chụp, nên đặt cuối danh sách.
- Người dùng muốn ảnh bìa/banner **là ảnh ngang phủ kín chiều ngang** khi chuyến có ảnh ngang. Ngày 2026-11-26: Sa Pa ban đầu đổi sang `img-2167.avif` (selfie nhóm trong homestay) nhưng người dùng không thích; sau đó thử `img-1259.avif` (ảnh dọc) nhưng người dùng muốn ảnh đủ chiều ngang. Tiếp theo thử `img-2086.avif` (ảnh ngang phong cảnh, không người). Cuối cùng người dùng tự chọn `classicu-2025-12-05-171109-634.avif` (ảnh dọc, nhóm trong sương; banner kiểu `is-portrait`, không có `coverPosition`). Khi người dùng chỉ định ảnh bìa cụ thể thì dùng đúng ảnh đó. Hạ Long `img-8245.avif` (nhóm áo trắng trước vịnh; không dùng `img-8252` vì đã có trong slider), Ninh Bình 2026 vốn đã là ảnh ngang. Ninh Bình 2025 không có ảnh ngang nào nên vẫn dùng banner kiểu ảnh dọc. Huế có một ảnh ngang (`img-3259`) nhưng người dùng chọn ảnh bìa báo dọc `img-0299` làm bìa. Ninh Bình 2025 do người dùng chọn: `2aobor4nhry34cuqqwsbcvqzixxwx2tnvdd3y0x2.avif` (bốn người chụp xếp chồng), kèm `coverPosition: "center 75%"` để thẻ album không cắt mặt người dưới cùng.
- `.claude/launch.json` có cấu hình `dev` (Vite, cổng 5173) để xem trước trong app.
