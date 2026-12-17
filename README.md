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
| `index.html` | Toàn bộ website (HTML + CSS + JS trong 1 file, không cần build để chạy) |
| `data/Mimikara-N2-Goi.md` | Dữ liệu từ vựng gốc (markdown) |
| `scripts/build.mjs` | Script sinh nội dung thẻ + sidebar vào `index.html` từ file dữ liệu |

## Cập nhật dữ liệu

1. Soạn thêm bài / từ vựng trong `data/Mimikara-N2-Goi.md` theo đúng định dạng hiện có:

   - Tiêu đề bài: `## Danh Sách Từ Vựng Chi Tiết — Bài 02 (Unit 02): Động từ A (\`動詞 A\`: \`101\` – \`220\`)`
   - Tiêu đề từ: ``### 101. `かな` | `漢字` — Nghĩa ngắn``
   - Các trường: `**Số thứ tự:**`, `**Hiragana:**`, `**Kanji:**`, `**Nghĩa:**`, `**Ví dụ theo nét nghĩa:**`, `**Mở rộng:**`
   - Mỗi nét nghĩa: `  * **① Mô tả:**` → bên dưới là câu ví dụ `「...」` (có thể bôi đậm từ khoá bằng `**...**`), dòng phiên âm `*(...)*`, dòng dịch `→ ...`
   - Mở rộng: `  * **類 (Đồng nghĩa):** ...`, `対 (Trái nghĩa)`, `連 (Kết hợp)`, `関 (Liên quan)`, `合 (Từ ghép)`

2. Chạy:

   ```bash
   node scripts/build.mjs
   ```

   (Hoặc trỏ tới file khác: `node scripts/build.mjs "D:\Github Nihongo\Mimikara-N2-Goi.md"`.)

3. Commit & push `index.html` — GitHub Pages tự động deploy.

## Tính năng

- Mỗi từ vựng là một thẻ: số thứ tự, Kanji, Hiragana, nghĩa, từng nét nghĩa kèm ví dụ (Nhật – phiên âm – Việt), mở rộng (類 / 対 / 連 / 関 / 合).
- Sidebar danh sách bài (các bài chưa có dữ liệu hiện mờ "sắp có").
- Tìm kiếm tức thì không phân biệt dấu tiếng Việt (gõ `nguoi` vẫn ra `người`), tìm theo Kanji / Hiragana / nghĩa / ví dụ.
- Dark / Light mode (lưu lựa chọn trong trình duyệt).
- Responsive: menu drawer + backdrop trên điện thoại, tối ưu cho màn 320px trở lên.
