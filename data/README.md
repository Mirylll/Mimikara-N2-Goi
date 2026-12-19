# Dữ liệu từ vựng Mimikara Oboeru N2

Thư mục này chứa **nguồn dữ liệu gốc** của website. Mỗi bài học là một file markdown riêng trong `data/units/`, và lộ trình 13 bài nằm ở `data/roadmap.md`.

## Cấu trúc

```text
data/
  units/
    bai-01.md     # Bài 01 — Danh từ A (100 từ)
    bai-02.md     # Bài 02 — Động từ A (120 từ)
    bai-03.md     # Bài 03 — Tính từ A (50 từ)
    bai-04.md     # Bài 04 — Danh từ B + Tổng hợp 1 (190 từ)
    bai-05.md     # Bài 05 — Katakana A (50 từ)
    …
    bai-13.md     # Bài 13 — Phó từ B + Liên thể từ (70 từ)
  roadmap.md      # Bảng lộ trình 13 bài + phạm vi + chuyên đề
```

## Định dạng một file bài

Mở đầu file là frontmatter:

```yaml
---
unit: "05"
nameVi: "Katakana A"
nameJa: "カタカナ A"
start: "461"
end: "510"
---
```

Tiếp theo là tiêu đề bài (giữ đúng mẫu để parser đọc được):

```markdown
## Danh Sách Từ Vựng Chi Tiết — Bài 05 (Unit 05): Katakana A (`カタカナ A`: `461` – `510`)
```

Mỗi từ vựng bắt đầu bằng:

```markdown
### 461. `かな` | `漢字` — Nghĩa ngắn

* **Số thứ tự:** 461
* **Hiragana:** かな
* **Kanji:** 漢字
* **Nghĩa:** Nghĩa tiếng Việt
* **Ví dụ theo nét nghĩa:**
  * **① Nét nghĩa thứ nhất:**
    * 「**漢字**を含む例文。」
      *(ふりがな)*
      → Bản dịch tiếng Việt.
* **Mở rộng:**
  * **類 (Đồng nghĩa):** ...
  * **対 (Trái nghĩa):** ...
  * **連 (Kết hợp):** ...
  * **関 (Liên quan):** ...
  * **合 (Từ ghép):** ...
```

Các nhóm mở rộng hỗ trợ: `類` (Đồng nghĩa), `対` (Trái nghĩa), `連` (Kết hợp), `関` (Liên quan), `合` (Từ ghép).

## Xuất dữ liệu cho website

Sau khi thêm/sửa file trong `data/units/`:

```bash
cd mockup
npm run export:data
npm run validate:data
npm run subset:fonts   # chỉ cần khi có ký tự tiếng Nhật mới
```

Script `mockup/scripts/export-unit.mjs` đọc tất cả `data/units/*.md` và sinh:

- `mockup/static/data/unit01.json` … — dữ liệu từng bài (web tải bằng fetch khi mở bài)
- `mockup/static/data/search-index.json` — chỉ mục tìm kiếm toàn cục (chỉ tải khi mở tìm kiếm)
- `mockup/src/lib/data/catalog.generated.ts` — lộ trình + danh sách bài đã có + phiên bản dữ liệu

Muốn thêm bài mới (ví dụ Bài 05): tạo `data/units/bai-05.md` theo đúng mẫu, chạy `npm run export:data`, commit và push — website tự nhận bài mới, không cần sửa code.
