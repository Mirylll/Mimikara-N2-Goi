# Mimikara N2 Goi — giao diện SvelteKit

Website học từ vựng **Mimikara Oboeru N2** (giao diện tiếng Việt), xây bằng SvelteKit static và deploy lên GitHub Pages.

**13 bài / 1.160 từ**, mỗi bài một route riêng:

| Bài | Nội dung | Số từ | Route |
| :--- | :--- | ---: | :--- |
| 01 | 名詞 A (Danh từ A) | 100 | `/` |
| 02 | 動詞 A (Động từ A) | 120 | `/bai/02/` |
| 03 | 形容詞 A (Tính từ A) | 50 | `/bai/03/` |
| 04 | 名詞 B + まとめ 1 | 190 | `/bai/04/` |
| 05 | カタカナ A (Katakana A) | 50 | `/bai/05/` |
| 06 | 副詞 A + 接続詞 | 70 | `/bai/06/` |
| 07 | 名詞 C + まとめ 2 | 100 | `/bai/07/` |
| 08 | 動詞 B (Động từ B) | 110 | `/bai/08/` |
| 09 | カタカナ B (Katakana B) | 50 | `/bai/09/` |
| 10 | 形容詞 B (Tính từ B) | 50 | `/bai/10/` |
| 11 | 名詞 D (Danh từ D) | 100 | `/bai/11/` |
| 12 | 動詞 C (Động từ C) | 100 | `/bai/12/` |
| 13 | 副詞 B + 連体詞 | 70 | `/bai/13/` |

## Stack

- **SvelteKit 2 + Svelte 5 (runes) + TypeScript**
- **Tailwind CSS 4** (`@tailwindcss/vite`) + design token CSS tự định nghĩa
- **Bits UI** cho dialog tìm kiếm (focus trap, scroll lock)
- **MiniSearch** — tìm kiếm tiếng Việt không dấu, kanji, kana, nghĩa, ví dụ trên toàn bộ 1.160 từ
- **@lucide/svelte** — icon
- **Fontsource**: Be Vietnam Pro (UI), Lora (tiêu đề), Noto Serif JP (kanji), Noto Sans JP (kana / ví dụ) — font JP đã subset theo đúng ký tự có trong dữ liệu (~1,1 MB thay vì ~3,8 MB)
- **@sveltejs/adapter-static** — prerender shell của mọi route thành HTML tĩnh

## Chạy local

```bash
cd mockup
npm install
npm run dev
```

Mở `http://localhost:5173`.

Build và xem thử bản static:

```bash
npm run build
npm run preview
```

Build đúng base path của GitHub Pages:

```powershell
$env:BASE_PATH='/Mimikara-N2-Goi'; npm run build
```

(bash: `BASE_PATH=/Mimikara-N2-Goi npm run build`). Không đặt `BASE_PATH` thì site chạy ở gốc `/`, phù hợp khi preview local.

## Dữ liệu: mỗi bài một file markdown

Nguồn gốc nằm ở `../data/units/bai-01.md` … `bai-13.md` (định dạng: `../data/README.md`, lộ trình: `../data/roadmap.md`). Website **không nhúng nội dung từ vựng vào HTML**; mỗi trang chỉ là khung giao diện + skeleton, sau đó tải đúng file JSON của bài đang mở.

Script `scripts/export-unit.mjs` quét `data/units/*.md` và sinh:

- `static/data/unitXX.json` — nội dung một bài, web gọi khi mở `/bai/XX/`
- `static/data/search-index.json` — chỉ mục MiniSearch 1.160 từ dạng mảng gọn (bỏ dữ liệu lặp, ~1,05 MB raw / ~357 KB gzip), prefetch khi hover/focus nút tìm và tải khi mở dialog
- `src/lib/data/catalog.generated.ts` — metadata nhỏ: lộ trình 13 bài, bài đã có, tổng số từ, `DATA_VERSION` chống cache

`scripts/validate-data.mjs` kiểm tra frontmatter khớp lộ trình, đủ số từ, số thứ tự liên tục, mỗi từ có kana/kanji/nghĩa/nét nghĩa/ví dụ/mở rộng, không có placeholder.

Chạy lại sau khi sửa markdown:

```bash
npm run export:data          # xuất tất cả bài đang có
node scripts/export-unit.mjs 05   # chỉ xuất Bài 05
npm run validate:data        # kiểm tra dữ liệu + search index
```

### Subset font tiếng Nhật

Font gốc `@fontsource/noto-*-jp` chứa cả bộ glyph tiếng Nhật (~1,1–1,6 MB mỗi file). Website dùng bản subset nằm trong `src/lib/assets/fonts/` (chỉ gồm các ký tự có trong `data/units/*.md`, `data/roadmap.md` và `src/`), khai báo bằng `@font-face` trong `src/app.css`.

Khi thêm từ vựng/giao diện có **kanji mới**, chạy lại:

```bash
pip install fonttools brotli   # chỉ cần một lần
npm run subset:fonts
```

Font subset được commit vào repo nên CI/GitHub Actions không cần Python.

## Cấu trúc chính

```text
mockup/
├─ scripts/
│  ├─ export-unit.mjs             # markdown → static/data + catalog
│  ├─ validate-data.mjs           # kiểm tra dữ liệu xuất
│  └─ subset-fonts.py             # sinh font JP subset theo ký tự dữ liệu
├─ static/data/
│  ├─ unit01.json … unit13.json   # dữ liệu từng bài (sinh tự động)
│  └─ search-index.json           # chỉ mục tìm kiếm (sinh tự động)
├─ src/
│  ├─ app.css                     # design tokens, light/dark, component layer
│  ├─ app.html                    # theme/scale khởi tạo trước khi paint
│  ├─ lib/
│  │  ├─ assets/fonts/            # Noto Sans/Serif JP đã subset (woff2)
│  │  ├─ components/
│  │  │  ├─ AppHeader.svelte      # header, search, theme toggle
│  │  │  ├─ SidebarNav.svelte     # lộ trình 13 bài
│  │  │  ├─ UnitPage.svelte       # fetch dữ liệu bài + skeleton/error
│  │  │  ├─ UnitHero.svelte       # hero theo từng bài
│  │  │  ├─ UnitView.svelte       # thân trang dùng chung cho mọi bài
│  │  │  ├─ WordCard.svelte       # thẻ từ + sense + ví dụ + pill + furigana
│  │  │  ├─ FuriganaInline.svelte # render ruby từ token furigana
│  │  │  ├─ FlashcardDialog.svelte # flashcard toàn màn hình + tiến độ theo bài
│  │  │  └─ SearchDialog.svelte   # tìm kiếm toàn cục + điều hướng cross-unit
│  │  ├─ data/
│  │  │  ├─ load.ts               # loadUnit() cache promise + prefetch dữ liệu bài
│  │  │  ├─ search.ts             # loadSearchIndex() dùng chung cho prefetch/dialog
│  │  │  └─ catalog.generated.ts  # metadata nhỏ + DATA_VERSION
│  │  ├─ furigana.ts              # căn phiên âm lên cụm kanji (có memoize/fallback)
│  │  ├─ lazy.svelte.ts           # helper tải component lazy
│  │  ├─ scroll-lock.ts           # khoá cuộn body có bộ đếm
│  │  ├─ state.svelte.ts          # theme, cỡ chữ, drawer, search, tiến độ flashcard
│  │  ├─ nav.ts                   # unitHref() tôn trọng base path
│  │  └─ types.ts, utils.ts
│  └─ routes/
│     ├─ +layout.svelte           # shell, sidebar/drawer, shortcut, progress
│     ├─ +layout.ts               # prerender + trailingSlash
│     ├─ +page.svelte             # Bài 01 tại /
│     └─ bai/[unit]/              # Bài 02–13, prerender từ AVAILABLE_UNITS
└─ vite.config.ts
```

## Tính năng

- **Đa bài**: `/` là Bài 01, các bài còn lại ở `/bai/XX/`; sidebar/drawer hiển thị cả 13 bài.
- **Tải dữ liệu theo bài**: HTML shell ~19 KB/trang, không chứa văn bản từ vựng; mở bài nào tải đúng `unitXX.json` bài đó. Skeleton hiển thị trong lúc tải, có trạng thái lỗi + thử lại.
- **Tìm kiếm toàn cục**: MiniSearch trên 1.160 từ, `Ctrl/⌘ + K` hoặc `/`; chỉ mục gọn được prefetch khi hover/focus và tải khi mở dialog; debounce ~70ms khi gõ (Enter vẫn mở ngay kết quả mới); chuẩn hóa tiếng Việt không dấu; kết quả có nhãn bài; chọn kết quả ở bài khác sẽ chuyển trang, cuộn tới thẻ và nhấp sáng.
- **Flashcard theo bài**: nút kế bên “Tra từ nhanh”; lật thẻ, tự đánh giá Đã nhớ/Chưa nhớ (thẻ chưa nhớ xếp lại cuối hàng đợi một lần), lọc Chưa thuộc, đổi chiều Nhật↔Việt, xáo trộn, đặt lại; lưu tiến độ theo bài (`mk-flash-XX`), hiển thị trên nút Flashcard + roadmap và đồng bộ giữa các tab; phím `Space`/`←`/`→`/`1`/`2`/`Esc`, focus trap, vuốt ngang trên mobile.
- **Furigana trên đầu kanji**: `furigana.ts` căn phiên âm lên từng cụm kanji (khớp ~98,6% câu ví dụ, giữ `**highlight**`); áp dụng cho tiêu đề từ, ví dụ, flashcard, kết quả tìm kiếm; câu lệch phiên âm tự fallback dòng kana.
- **Đọc dễ & mượt**: tăng/giảm cỡ chữ 90%–125%, sáng/tối, lưu `localStorage`; thanh tiến độ đọc dùng `scaleX`; thẻ ngoài viewport dùng `content-visibility: auto` với `contain-intrinsic-size` ước lượng theo nội dung và bề rộng danh sách (container query cho mobile); dữ liệu bài cache promise + prefetch khi hover/focus + tải trước bài kế tiếp lúc rảnh; preload font JP và JSON bài hiện tại trong HTML; `ResizeObserver` đo chiều cao trang theo rAF và trì hoãn lúc cuộn; noise gộp vào `.bg-canvas`; nút lên đầu trang.
- **Nhảy nhanh** theo nhóm 10 từ; deep-link `#word-N` mở đúng từ khi tải trang.
- **Responsive** 320px → desktop, drawer mobile, tôn trọng `prefers-reduced-motion`, hỗ trợ bàn phím và ARIA.
- **Chất “sách Nhật”**: giấy ấm, chu sa `#C5422A`, chàm `#2B4A6B`, serif Kanji, hoa văn giấy nhẹ, thẻ từ đánh số kiểu sổ tay.

## Deploy

Workflow ở `../.github/workflows/deploy.yml`:

1. checkout + Node 22
2. `npm ci` trong `mockup/`
3. `npm run export:data` (đồng bộ JSON từ markdown)
4. `npm run validate:data`
5. `npm run check` (svelte-check)
6. `npm run build` với `BASE_PATH=/Mimikara-N2-Goi`
7. upload `mockup/build` và deploy bằng `actions/deploy-pages`

Cần đặt **Settings → Pages → Source = GitHub Actions** trong repo. Sau đó push `main` là site tự cập nhật.

## Kiểm tra nhanh

- `npm run build` prerender đủ `/`, `/bai/02/` … `/bai/13/` và `404.html`.
- `npm run validate:data` xác nhận 13 bài / 1.160 từ, số thứ tự liên tục, đủ ví dụ và mở rộng.
- `npm run check` báo 0 lỗi / 0 cảnh báo (`svelte-check`).
- Tìm kiếm không dấu (`binh thuong` → 平日, `cuoc doi` → 人生, `kho khan` → 苦労), kanji (`人生`), kana (`じんせい`), và điều hướng cross-unit + flash đúng thẻ.
- Đã kiểm tra sáng/tối, cỡ chữ, drawer, deep-link, responsive 320 / 390 / 520 / 1440, không tràn ngang, không lỗi console.
- Build với `BASE_PATH=/Mimikara-N2-Goi` cho asset và link tương đối đúng dưới base path.
