# Mimikara N2 Goi — giao diện SvelteKit

Website học từ vựng **Mimikara Oboeru N2** (giao diện tiếng Việt), xây bằng SvelteKit static và deploy lên GitHub Pages.

Hiện có **4 bài / 460 từ**:

| Bài | Nội dung | Số từ | Route |
| :--- | :--- | ---: | :--- |
| 01 | 名詞 A (Danh từ A) | 100 | `/` |
| 02 | 動詞 A (Động từ A) | 120 | `/bai/02/` |
| 03 | 形容詞 A (Tính từ A) | 50 | `/bai/03/` |
| 04 | 名詞 B + まとめ 1 | 190 | `/bai/04/` |

Các bài 05–13 hiện hiển thị “sắp có” trong lộ trình.

## Stack

- **SvelteKit 2 + Svelte 5 (runes) + TypeScript**
- **Tailwind CSS 4** (`@tailwindcss/vite`) + design token CSS tự định nghĩa
- **Bits UI** cho dialog tìm kiếm (focus trap, scroll lock)
- **MiniSearch** — tìm kiếm tiếng Việt không dấu, kanji, kana, nghĩa, ví dụ trên toàn bộ 4 bài
- **@lucide/svelte** — icon
- **Fontsource**: Be Vietnam Pro (UI), Lora (tiêu đề), Noto Serif JP (kanji), Noto Sans JP (kana / ví dụ)
- **@sveltejs/adapter-static** — prerender toàn bộ route thành HTML tĩnh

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

## Xuất dữ liệu

Dữ liệu gốc nằm ở `../data/Mimikara-N2-Goi.md`. Script `scripts/export-unit.mjs` parse markdown và sinh:

- `src/lib/data/unit01.json` … `unit04.json` — nội dung từng bài
- `src/lib/data/catalog.generated.ts` — lộ trình 13 bài, danh sách bài đã có, tổng số từ
- `src/lib/data/all-units.generated.ts` — registry cho tìm kiếm toàn cục (lazy-load khi mở dialog)

Chạy lại sau khi sửa markdown:

```bash
npm run export:data          # xuất tất cả bài đang có
node scripts/export-unit.mjs 02   # chỉ xuất Bài 02
```

## Cấu trúc chính

```text
mockup/
├─ scripts/export-unit.mjs        # markdown → JSON + registry
├─ src/
│  ├─ app.css                     # design tokens, light/dark, component layer
│  ├─ app.html                    # theme/scale khởi tạo trước khi paint
│  ├─ lib/
│  │  ├─ components/
│  │  │  ├─ AppHeader.svelte      # header, search, theme toggle
│  │  │  ├─ SidebarNav.svelte     # lộ trình 13 bài, link các bài đã có
│  │  │  ├─ UnitHero.svelte       # hero theo từng bài
│  │  │  ├─ UnitView.svelte       # thân trang dùng chung cho mọi bài
│  │  │  ├─ WordCard.svelte       # thẻ từ + sense + ví dụ + pill
│  │  │  └─ SearchDialog.svelte   # tìm kiếm toàn cục + điều hướng cross-unit
│  │  ├─ data/                    # JSON sinh tự động + meta 13 bài
│  │  ├─ state.svelte.ts          # theme, cỡ chữ, drawer, search, pending target
│  │  ├─ nav.ts                   # unitHref() tôn trọng base path
│  │  └─ types.ts, utils.ts
│  └─ routes/
│     ├─ +layout.svelte           # shell, sidebar/drawer, shortcut, progress
│     ├─ +layout.ts               # prerender + trailingSlash
│     ├─ +page.ts / +page.svelte  # Bài 01 tại /
│     └─ bai/[unit]/              # Bài 02–04, prerender từ AVAILABLE_UNITS
└─ vite.config.ts
```

## Tính năng

- **Đa bài**: `/` là Bài 01, các bài còn lại ở `/bai/XX/`; sidebar/drawer chỉ link tới bài đã có dữ liệu.
- **Tìm kiếm toàn cục**: MiniSearch trên 460 từ, `Ctrl/⌘ + K` hoặc `/`; chuẩn hóa tiếng Việt không dấu; kết quả có nhãn Bài 01–04; chọn kết quả ở bài khác sẽ chuyển trang, cuộn tới thẻ và nhấp sáng.
- **Đọc dễ**: tăng/giảm cỡ chữ 90%–125%, sáng/tối, lưu `localStorage`; thanh tiến độ đọc; nút lên đầu trang.
- **Nhảy nhanh** theo nhóm 10 từ; deep-link `#word-N` mở đúng từ khi tải trang.
- **Responsive** 320px → desktop, drawer mobile, tôn trọng `prefers-reduced-motion`, hỗ trợ bàn phím và ARIA.
- **Chất “sách Nhật”**: giấy ấm, chu sa `#C5422A`, chàm `#2B4A6B`, serif Kanji, hoa văn giấy nhẹ, thẻ từ đánh số kiểu sổ tay.

## Deploy

Workflow ở `../.github/workflows/deploy.yml`:

1. checkout + Node 22
2. `npm ci` trong `mockup/`
3. `npm run export:data` (đồng bộ JSON từ markdown)
4. `npm run build` với `BASE_PATH=/Mimikara-N2-Goi`
5. upload `mockup/build` và deploy bằng `actions/deploy-pages`

Cần đặt **Settings → Pages → Source = GitHub Actions** trong repo. Sau đó push `main` là site tự cập nhật.

## Kiểm tra nhanh

- `npm run build` prerender đủ `/`, `/bai/02/`, `/bai/03/`, `/bai/04/` và `404.html`.
- Đã kiểm tra 100 / 120 / 50 / 190 thẻ từ; tổng 460 từ, 1.722 ví dụ.
- Tìm kiếm không dấu (`binh thuong` → 平日, `cuoc doi` → 人生, `kho khan` → 苦労), kanji (`人生`), kana (`じんせい`), và điều hướng cross-unit + flash đúng thẻ.
- Đã kiểm tra sáng/tối, cỡ chữ, drawer, deep-link, responsive 320 / 390 / 520 / 1440, không tràn ngang, không lỗi console.
- Build với `BASE_PATH=/Mimikara-N2-Goi` cho asset và link tương đối đúng dưới base path.
