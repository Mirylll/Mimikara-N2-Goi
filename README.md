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
| Bài 05 – 13 | Các bài còn lại | 0 / 700 | ⏳ Sắp có |

> **Tổng hiện có: 460 / 1.160 từ.** Các từ được biên soạn bám theo danh mục từ vựng và cấu trúc bài học của sách; câu ví dụ, phiên âm, nghĩa tiếng Việt và phần mở rộng được viết minh hoạ theo từng từ để phục vụ học tập.

## Cấu trúc

| Đường dẫn | Mô tả |
| :--- | :--- |
| `mockup/` | Website SvelteKit hiện tại — nguồn chính của giao diện mới |
| `mockup/src/lib/data/unit01.json` … `unit04.json` | Dữ liệu từng bài, sinh tự động từ markdown |
| `data/Mimikara-N2-Goi.md` | Dữ liệu từ vựng gốc (markdown) |
| `.github/workflows/deploy.yml` | Build `mockup/` và deploy GitHub Pages |
| `index.html` + `scripts/build.mjs` | Bản một-file cũ, giữ làm dự phòng trong lúc chuyển Pages sang Actions |

## Cập nhật dữ liệu

1. Soạn thêm bài / từ vựng trong `data/Mimikara-N2-Goi.md` theo đúng định dạng hiện có:

   - Tiêu đề bài: `## Danh Sách Từ Vựng Chi Tiết — Bài 02 (Unit 02): Động từ A (\`動詞 A\`: \`101\` – \`220\`)`
   - Tiêu đề từ: ``### 101. `かな` | `漢字` — Nghĩa ngắn``
   - Các trường: `**Số thứ tự:**`, `**Hiragana:**`, `**Kanji:**`, `**Nghĩa:**`, `**Ví dụ theo nét nghĩa:**`, `**Mở rộng:**`
   - Mỗi nét nghĩa: `  * **① Mô tả:**` → bên dưới là câu ví dụ `「...」` (có thể bôi đậm từ khoá bằng `**...**`), dòng phiên âm `*(...)*`, dòng dịch `→ ...`
   - Mở rộng: `  * **類 (Đồng nghĩa):** ...`, `対 (Trái nghĩa)`, `連 (Kết hợp)`, `関 (Liên quan)`, `合 (Từ ghép)`

2. Xuất lại JSON cho website:

   ```bash
   cd mockup
   npm run export:data
   ```

3. Commit & push `main` — GitHub Actions build và deploy lại website.

> Nếu vẫn dùng bản một-file cũ, chạy `node scripts/build.mjs` để sinh lại `index.html`.

## Tính năng

- **Bốn bài đã có** (Bài 01–04) với route riêng: `/`, `/bai/02/`, `/bai/03/`, `/bai/04/`; các bài 05–13 hiện mờ “sắp có” trong lộ trình.
- Mỗi từ vựng là một thẻ: số thứ tự, Kanji, Hiragana, nghĩa, từng nét nghĩa kèm ví dụ (Nhật – phiên âm – Việt), mở rộng (類 / 対 / 連 / 関 / 合).
- **Tìm kiếm toàn cục** trên cả 4 bài (460 từ), không phân biệt dấu tiếng Việt (gõ `nguoi` vẫn ra `người`), tìm theo Kanji / Hiragana / nghĩa / ví dụ; kết quả ghi rõ Bài 01–04 và tự chuyển trang, cuộn tới đúng từ.
- **Điều hướng nhanh**: sidebar lộ trình desktop, drawer mobile, nhảy theo nhóm 10 từ, thanh tiến độ đọc.
- **Tiện ích đọc**: tăng/giảm cỡ chữ (90%–125%), Dark / Light mode — lưu lựa chọn trong trình duyệt.
- Responsive từ 320px, hỗ trợ bàn phím (`Ctrl/⌘ + K`, `/`), ARIA và `prefers-reduced-motion`.

## Deploy GitHub Pages

Workflow `.github/workflows/deploy.yml` build SvelteKit trong `mockup/` với base path `/Mimikara-N2-Goi` rồi deploy artifact lên Pages.

Trong **Settings → Pages → Build and deployment**, đặt **Source = GitHub Actions** (thay cho “Deploy from a branch”). Sau đó mỗi lần push `main`, workflow tự build và deploy. Có thể chạy tay bằng **Actions → Deploy to GitHub Pages → Run workflow**.

Chi tiết chạy local / build / kiểm tra: xem [`mockup/README.md`](mockup/README.md).
