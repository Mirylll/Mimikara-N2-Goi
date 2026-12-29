# Mimikara N2 Goi — 耳から覚える 語彙トレーニング N2

Website tra cứu / học từ vựng JLPT N2 theo bộ sách **耳から覚える 日本語能力試験 語彙トレーニング N2** (Mimikara Oboeru Goi N2), giao diện tiếng Việt.

🌐 **Xem trực tuyến:** https://mirylll.github.io/Mimikara-N2-Goi/

## Tiến độ dữ liệu

| Bài | Nội dung | Số từ | Trạng thái |
| :--- | :--- | :--- | :--- |
| Bài 01 | 名詞 A (Danh từ A) | 100 / 100 | ✅ Đã soạn đủ (mã 1–100) |
| Bài 02 | 動詞 A (Động từ A) | 120 / 120 | ✅ Đã soạn đủ (mã 101–220) |
| Bài 03 | 形容詞 A (Tính từ A) | 50 / 50 | ✅ Đã soạn đủ (mã 221–270) |
| Bài 04 | 名詞 B + まとめ 1 (Danh từ B + Động từ ghép) | 190 / 190 | ✅ Đã soạn đủ (mã 271–460) |
| Bài 05 | カタカナ A (Katakana A) | 50 / 50 | ✅ Đã soạn đủ (mã 461–510) |
| Bài 06 | 副詞 A + 接続詞 (Phó từ A + Liên từ) | 70 / 70 | ✅ Đã soạn đủ (mã 511–580) |
| Bài 07 | 名詞 C + まとめ 2 (Danh từ C + Tổng hợp 2) | 100 / 100 | ✅ Đã soạn đủ (mã 581–680) |
| Bài 08 | 動詞 B (Động từ B) | 110 / 110 | ✅ Đã soạn đủ (mã 681–790) |
| Bài 09 | カタカナ B (Katakana B) | 50 / 50 | ✅ Đã soạn đủ (mã 791–840) |
| Bài 10 | 形容詞 B (Tính từ B) | 50 / 50 | ✅ Đã soạn đủ (mã 841–890) |
| Bài 11 | 名詞 D (Danh từ D) | 100 / 100 | ✅ Đã soạn đủ (mã 891–990) |
| Bài 12 | 動詞 C (Động từ C) | 100 / 100 | ✅ Đã soạn đủ (mã 991–1090) |
| Bài 13 | 副詞 B + 連体詞 (Phó từ B + Liên thể từ) | 70 / 70 | ✅ Đã soạn đủ (mã 1091–1160) |

> **Tổng: 13 bài / 1.160 từ.** Các từ được biên soạn bám theo danh mục từ vựng và cấu trúc bài học của sách; câu ví dụ, phiên âm, nghĩa tiếng Việt và phần mở rộng được viết minh hoạ theo từng từ để phục vụ học tập.

## Cấu trúc

| Đường dẫn | Mô tả |
| :--- | :--- |
| `data/units/bai-01.md` … `bai-13.md` | **Nguồn dữ liệu gốc** — mỗi bài một file markdown |
| `data/roadmap.md` | Bảng lộ trình 13 bài, phạm vi mã số và chuyên đề |
| `data/README.md` | Hướng dẫn định dạng một file bài |
| `mockup/` | Website SvelteKit — nguồn chính của giao diện |
| `mockup/static/data/unitXX.json` | Dữ liệu từng bài (sinh tự động, web tải khi mở bài) |
| `mockup/static/data/search-index.json` | Chỉ mục tìm kiếm gọn (sinh tự động, tải khi hover/focus/mở tìm kiếm) |
| `mockup/src/lib/data/catalog.generated.ts` | Metadata nhỏ: lộ trình, bài đã có, phiên bản dữ liệu |
| `.github/workflows/deploy.yml` | Export + validate + build `mockup/` và deploy GitHub Pages |

## Cập nhật dữ liệu

1. Soạn/sửa **một bài** trong `data/units/bai-XX.md` theo đúng định dạng trong `data/README.md`:

   - Frontmatter: `unit`, `nameVi`, `nameJa`, `start`, `end`
   - Tiêu đề bài: `## Danh Sách Từ Vựng Chi Tiết — Bài 02 (Unit 02): ...`
   - Mỗi từ: ``### 101. `かな` | `漢字` — Nghĩa ngắn``
   - Các trường: `**Số thứ tự:**`, `**Hiragana:**`, `**Kanji:**`, `**Nghĩa:**`, `**Ví dụ theo nét nghĩa:**`, `**Mở rộng:**`
   - Mỗi nét nghĩa có câu Nhật, phiên âm `*(...)*`, bản dịch `→ ...`
   - Mở rộng: `類 (Đồng nghĩa)`, `対 (Trái nghĩa)`, `連 (Kết hợp)`, `関 (Liên quan)`, `合 (Từ ghép)`

2. Xuất dữ liệu và kiểm tra:

   ```bash
   cd mockup
   npm run export:data
   npm run validate:data
   npm run check          # svelte-check: type + accessibility
   npm run subset:fonts   # chỉ cần khi dữ liệu/giao diện có ký tự tiếng Nhật mới
   ```

   `export:data` sinh lại `static/data/unitXX.json`, `search-index.json` và `catalog.generated.ts`. `validate:data` kiểm tra đủ số từ, số thứ tự liên tục, ví dụ/phiên âm/dịch và các trường bắt buộc. `check` chạy `svelte-check`. `subset:fonts` cắt lại font JP theo đúng ký tự có trong dữ liệu (xem `mockup/README.md`).

3. Commit & push `main` — GitHub Actions tự export, validate, build và deploy lại website.

## Tính năng

- **Đủ 13 bài** với route riêng: `/` là Bài 01, các bài còn lại ở `/bai/02/` … `/bai/13/`.
- **Dữ liệu tải theo bài**: HTML chỉ là khung giao diện + skeleton; khi mở bài mới tải đúng `unitXX.json`, không nhúng toàn bộ 1.160 từ vào index.
- **Tìm kiếm toàn cục**: MiniSearch trên 1.160 từ; chỉ mục gọn được prefetch khi hover/focus nút tìm và dùng chung promise khi mở dialog; debounce ~70ms khi gõ để không chạy lại tìm kiếm/ render ở từng phím; tìm tiếng Việt không dấu, kanji, kana, nghĩa, ví dụ; kết quả ghi rõ bài và tự chuyển trang, cuộn tới đúng từ.
- **Flashcard theo bài**: nút kế bên “Tra từ nhanh”; lật thẻ, tự đánh giá Đã nhớ/Chưa nhớ (thẻ chưa nhớ được xếp lại cuối hàng đợi), lọc Chưa thuộc, đổi chiều Nhật↔Việt, xáo trộn, đặt lại; lưu tiến độ theo bài trong `localStorage`, hiển thị trên nút Flashcard và lộ trình; hỗ trợ phím `Space`/`←`/`→`/`1`/`2`/`Esc`, focus trap và vuốt ngang trên mobile.
- **Furigana trên đầu kanji**: phiên âm hiển thị bằng `<ruby>` phía trên từng cụm kanji ở tiêu đề từ, câu ví dụ, flashcard và kết quả tìm kiếm; câu không căn khớp tự giữ dòng kana fallback.
- **Điều hướng nhanh**: sidebar lộ trình desktop, drawer mobile, nhảy theo nhóm 10 từ, thanh tiến độ đọc; dữ liệu bài được cache theo promise, preload JSON của bài hiện tại và font JP quan trọng trong HTML, prefetch khi hover/focus lộ trình hoặc kết quả tìm kiếm và tự tải trước bài kế tiếp lúc trang rảnh (bỏ qua khi bật tiết kiệm dữ liệu / mạng 2G).
- **Tiện ích đọc**: tăng/giảm cỡ chữ (90%–125%), Dark / Light mode — lưu lựa chọn trong trình duyệt.
- Responsive từ 320px, hỗ trợ bàn phím (`Ctrl/⌘ + K`, `/`), ARIA và `prefers-reduced-motion`.

## Deploy GitHub Pages

Workflow `.github/workflows/deploy.yml` chạy trong `mockup/`:

1. `npm ci`
2. `npm run export:data`
3. `npm run validate:data`
4. `npm run check`
5. `npm run build` với `BASE_PATH=/Mimikara-N2-Goi`
6. upload `mockup/build` và deploy bằng `actions/deploy-pages`

Trong **Settings → Pages → Build and deployment**, đặt **Source = GitHub Actions** (thay cho “Deploy from a branch”). Sau đó mỗi lần push `main`, workflow tự build và deploy. Có thể chạy tay bằng **Actions → Deploy to GitHub Pages → Run workflow**.

Chi tiết chạy local / build / kiểm tra: xem [`mockup/README.md`](mockup/README.md).
